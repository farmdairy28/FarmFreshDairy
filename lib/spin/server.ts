import 'server-only';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ActiveReward, SpinResult, WHEEL, prizeById } from './prizes';

/**
 * Spin & Win, server side. Every spin is a row in `spin_entries` (see
 * supabase/migrations/20261230_spin_win_entries.sql); the prize is chosen here and stored there.
 * The browser only gets a signed, httpOnly cookie pointing at its row, so nothing changed in the
 * browser (inspect element, devtools, edited or copied cookies) can change or reuse a prize.
 *
 * One spin per device: a random device id kept on the device, plus a browser fingerprint combined
 * with the network, plus a daily limit per network. One reward per phone number: enforced by a
 * unique index when the reward is used on an order.
 *
 * Fails closed: without the secret, the database or the table, nobody can spin.
 */

export const SPIN_COOKIE = 'ffd_spin';
const TABLE = 'spin_entries';
const COLUMNS = 'id, prize_id, spins, created_at, redeemed_at';
const DAY_MS = 24 * 60 * 60 * 1000;
/** A won reward can be used for this long. */
export const REWARD_VALID_DAYS = 30;
/** New spins allowed per network (IP address) in 24 hours. Mobile networks share addresses, so not 1. */
export const NETWORK_DAILY_LIMIT = 5;
/** How long a fingerprint + network match counts as "this device already played". */
const FINGERPRINT_WINDOW_DAYS = 30;

export interface DeviceSignals {
  /** Random id created on the device and kept in its storage. */
  uid: string;
  /** SHA-256 (hex) of browser characteristics. */
  fp: string;
}

interface SpinEntry {
  id: string;
  prize_id: string;
  spins: number;
  created_at: string;
  redeemed_at: string | null;
}

/** Reward plus the row it belongs to; the row id never leaves the server. */
export interface ServerReward extends ActiveReward {
  entryId: string;
}

export type SpinStatus = 'off' | 'new' | 'retry' | 'done' | 'limited';
export type SpinOutcome = { success: true; result: SpinResult } | { success: false; error: string };
export type ClaimOutcome = 'ok' | 'phone_used' | 'already_used' | 'invalid_phone' | 'error';

// ---------------------------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------------------------

function getSecret(): string | null {
  const dedicated = process.env.SPIN_SECRET?.trim() || process.env.ADMIN_SESSION_SECRET?.trim();
  if (dedicated && dedicated.length >= 32) return dedicated;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceKey && !serviceKey.includes('your-supabase-service-role-key') && serviceKey.length >= 32) return serviceKey;
  return null;
}

/** Service-role client that never uses Next's fetch cache (every read must be live). */
function spinDb(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || url.includes('your-project-id') || !key || key.includes('your-supabase-service-role-key')) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}

/** Keyed hash, so the table never holds a raw fingerprint, IP address or phone number. */
function keyedHash(secret: string, kind: string, value: string): string {
  return createHmac('sha256', secret).update(`spin-${kind}:${value}`).digest('hex');
}

/** Rejects anything that is not the expected shape (the values come from the browser). */
export function parseDevice(input: unknown): DeviceSignals | null {
  if (!input || typeof input !== 'object') return null;
  const { uid, fp } = input as Record<string, unknown>;
  if (typeof uid !== 'string' || !/^[A-Za-z0-9-]{16,64}$/.test(uid)) return null;
  if (typeof fp !== 'string' || !/^[a-f0-9]{64}$/.test(fp)) return null;
  return { uid, fp };
}

/** Visitor's IP as set by the hosting proxy (Vercel overwrites these headers, browsers cannot). */
function clientIp(): string {
  const h = headers();
  return h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

// ---------------------------------------------------------------------------------------------
// Cookie: a signed pointer to the visitor's row
// ---------------------------------------------------------------------------------------------

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(secret: string, body: string): string {
  // "spin:" keeps these signatures distinct from the admin session cookie that may share the secret.
  return createHmac('sha256', secret).update(`spin:${body}`).digest('base64url');
}

function readCookieEntryId(secret: string): string | null {
  const raw = cookies().get(SPIN_COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split('.');
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(secret, body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const state = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (state?.v !== 2 || typeof state.e !== 'string' || !UUID_RE.test(state.e)) return null;
    return state.e;
  } catch {
    return null;
  }
}

function writeCookie(secret: string, entryId: string): void {
  const body = Buffer.from(JSON.stringify({ v: 2, e: entryId, iat: Math.floor(Date.now() / 1000) })).toString('base64url');
  cookies().set(SPIN_COOKIE, `${body}.${sign(secret, body)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: REWARD_VALID_DAYS * 24 * 60 * 60,
  });
}

// ---------------------------------------------------------------------------------------------
// Spinning
// ---------------------------------------------------------------------------------------------

/** Weighted random segment index (crypto-secure). Segments with weight 0 are never chosen. */
export function pickSegment(): number {
  const total = WHEEL.reduce((n, p) => n + Math.max(0, p.weight), 0);
  let roll = randomInt(total);
  for (let i = 0; i < WHEEL.length; i++) {
    roll -= Math.max(0, WHEEL[i].weight);
    if (roll < 0) return i;
  }
  return WHEEL.findIndex((p) => p.kind === 'none');
}

function resultFor(entry: Pick<SpinEntry, 'prize_id' | 'spins'>): SpinResult {
  const index = Math.max(0, WHEEL.findIndex((p) => p.id === entry.prize_id));
  const prize = WHEEL[index];
  return { index, prize, canSpinAgain: prize.kind === 'none' && entry.spins < 2 };
}

type Lookup =
  | { ok: true; entry: SpinEntry; via: 'cookie' | 'device' | 'fingerprint' }
  | { ok: true; entry: null; via: null }
  | { ok: false };

interface Ctx {
  secret: string;
  db: SupabaseClient;
  ip: string;
}

function context(): Ctx | null {
  const secret = getSecret();
  const db = secret ? spinDb() : null;
  if (!secret || !db) return null;
  return { secret, db, ip: clientIp() };
}

function hashes(ctx: Ctx, device: DeviceSignals) {
  return {
    uid: keyedHash(ctx.secret, 'uid', device.uid),
    fpIp: keyedHash(ctx.secret, 'fpip', `${device.fp}|${ctx.ip}`),
    ip: keyedHash(ctx.secret, 'ip', ctx.ip),
  };
}

function failed(error: { message?: string }): { ok: false } {
  console.warn('[Spin & Win] Database check failed (is the spin_entries table created?):', error?.message);
  return { ok: false };
}

/** Finds this visitor's earlier spin: by cookie, then device id, then fingerprint + network. */
async function lookup(ctx: Ctx, device: DeviceSignals | null): Promise<Lookup> {
  const fromCookie = readCookieEntryId(ctx.secret);
  if (fromCookie) {
    const { data, error } = await ctx.db.from(TABLE).select(COLUMNS).eq('id', fromCookie).limit(1);
    if (error) return failed(error);
    if (data?.[0]) return { ok: true, entry: data[0] as SpinEntry, via: 'cookie' };
  }
  if (!device) return { ok: true, entry: null, via: null };

  const h = hashes(ctx, device);
  const byDevice = await ctx.db.from(TABLE).select(COLUMNS).eq('device_uid_hash', h.uid).limit(1);
  if (byDevice.error) return failed(byDevice.error);
  if (byDevice.data?.[0]) return { ok: true, entry: byDevice.data[0] as SpinEntry, via: 'device' };

  const since = new Date(Date.now() - FINGERPRINT_WINDOW_DAYS * DAY_MS).toISOString();
  const byFingerprint = await ctx.db
    .from(TABLE)
    .select(COLUMNS)
    .eq('fp_ip_hash', h.fpIp)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1);
  if (byFingerprint.error) return failed(byFingerprint.error);
  if (byFingerprint.data?.[0]) return { ok: true, entry: byFingerprint.data[0] as SpinEntry, via: 'fingerprint' };

  return { ok: true, entry: null, via: null };
}

async function networkLimitReached(ctx: Ctx, ipHash: string): Promise<boolean | null> {
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { count, error } = await ctx.db
    .from(TABLE)
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', since);
  if (error) {
    failed(error);
    return null;
  }
  return (count || 0) >= NETWORK_DAILY_LIMIT;
}

/** Whether the welcome wheel should open for this visitor. */
export async function getSpinStatus(rawDevice: unknown): Promise<SpinStatus> {
  const ctx = context();
  const device = parseDevice(rawDevice);
  if (!ctx || !device) return 'off';
  const found = await lookup(ctx, device);
  if (!found.ok) return 'off';
  if (found.entry) {
    return found.via !== 'fingerprint' && resultFor(found.entry).canSpinAgain ? 'retry' : 'done';
  }
  const limited = await networkLimitReached(ctx, hashes(ctx, device).ip);
  if (limited === null) return 'off';
  return limited ? 'limited' : 'new';
}

const SPIN_UNAVAILABLE = 'Spin & Win is not available right now. Please try again later.';

/** Spins the wheel once for this device (twice if the first spin lands on "Try again"). */
export async function spinOnce(rawDevice: unknown): Promise<SpinOutcome> {
  const ctx = context();
  const device = parseDevice(rawDevice);
  if (!ctx || !device) return { success: false, error: SPIN_UNAVAILABLE };

  const found = await lookup(ctx, device);
  if (!found.ok) return { success: false, error: SPIN_UNAVAILABLE };

  if (found.entry) {
    if (found.via === 'fingerprint') {
      return { success: false, error: 'Spin & Win has already been played on this device.' };
    }
    const previous = resultFor(found.entry);
    writeCookie(ctx.secret, found.entry.id);
    if (!previous.canSpinAgain) return { success: true, result: previous };

    // The one extra spin after a first "Try again". Only succeeds while spins is still 1,
    // so two requests at once cannot both spin.
    const index = pickSegment();
    const { data, error } = await ctx.db
      .from(TABLE)
      .update({ prize_id: WHEEL[index].id, spins: 2, updated_at: new Date().toISOString() })
      .eq('id', found.entry.id)
      .eq('spins', 1)
      .select(COLUMNS);
    if (error) {
      failed(error);
      return { success: false, error: SPIN_UNAVAILABLE };
    }
    if (data?.[0]) return { success: true, result: resultFor(data[0] as SpinEntry) };
    const again = await lookup(ctx, device);
    return again.ok && again.entry ? { success: true, result: resultFor(again.entry) } : { success: false, error: SPIN_UNAVAILABLE };
  }

  const h = hashes(ctx, device);
  const limited = await networkLimitReached(ctx, h.ip);
  if (limited === null) return { success: false, error: SPIN_UNAVAILABLE };
  if (limited) return { success: false, error: 'Spin & Win has already been played on this network today.' };

  const index = pickSegment();
  const { data, error } = await ctx.db
    .from(TABLE)
    .insert({ device_uid_hash: h.uid, fp_ip_hash: h.fpIp, ip_hash: h.ip, prize_id: WHEEL[index].id, spins: 1 })
    .select(COLUMNS);
  if (error) {
    // Same device spinning twice at once: the unique index lets only one row in; return that one.
    if (error.code === '23505') {
      const again = await lookup(ctx, device);
      if (again.ok && again.entry && again.via !== 'fingerprint') {
        writeCookie(ctx.secret, again.entry.id);
        return { success: true, result: resultFor(again.entry) };
      }
    } else {
      failed(error);
    }
    return { success: false, error: SPIN_UNAVAILABLE };
  }
  const entry = data?.[0] as SpinEntry | undefined;
  if (!entry) return { success: false, error: SPIN_UNAVAILABLE };
  writeCookie(ctx.secret, entry.id);
  return { success: true, result: resultFor(entry) };
}

// ---------------------------------------------------------------------------------------------
// Rewards at checkout
// ---------------------------------------------------------------------------------------------

/** The unused reward this browser has won, or null. Read live from the database. */
export async function getActiveReward(): Promise<ServerReward | null> {
  const ctx = context();
  if (!ctx) return null;
  const entryId = readCookieEntryId(ctx.secret);
  if (!entryId) return null;
  const { data, error } = await ctx.db.from(TABLE).select(COLUMNS).eq('id', entryId).limit(1);
  if (error) {
    failed(error);
    return null;
  }
  const entry = data?.[0] as SpinEntry | undefined;
  if (!entry || entry.redeemed_at) return null;
  if (Date.now() - new Date(entry.created_at).getTime() > REWARD_VALID_DAYS * DAY_MS) return null;
  const prize = prizeById(entry.prize_id);
  if (!prize || prize.kind === 'none') return null;
  return { entryId: entry.id, id: prize.id, label: prize.label, orderText: prize.orderText, kind: prize.kind, amount: prize.amount };
}

/** Last 10 digits, so 0300-1234567, +92 300 1234567 and 03001234567 compare equal. */
export function normalizePhone(phone?: string | null): string {
  return (phone || '').replace(/\D/g, '').slice(-10);
}

/**
 * Uses the reward for an order, atomically: succeeds only if the reward is still unused and this
 * phone number has never received a reward (unique index), so a copied cookie or two orders at
 * once cannot use it twice.
 */
export async function claimReward(entryId: string, phone: string, orderNumber: string): Promise<ClaimOutcome> {
  const ctx = context();
  if (!ctx) return 'error';
  const digits = normalizePhone(phone);
  if (digits.length !== 10) return 'invalid_phone';
  const { data, error } = await ctx.db
    .from(TABLE)
    .update({
      redeemed_at: new Date().toISOString(),
      redeemed_phone_hash: keyedHash(ctx.secret, 'phone', digits),
      order_number: orderNumber,
    })
    .eq('id', entryId)
    .is('redeemed_at', null)
    .select('id');
  if (error) {
    if (error.code === '23505') return 'phone_used';
    console.warn('[Spin & Win] Could not use reward:', error.message);
    return 'error';
  }
  return data && data.length > 0 ? 'ok' : 'already_used';
}

/** Gives the reward back when the order it was claimed for could not be saved. */
export async function releaseReward(entryId: string, orderNumber: string): Promise<void> {
  const ctx = context();
  if (!ctx) return;
  const { error } = await ctx.db
    .from(TABLE)
    .update({ redeemed_at: null, redeemed_phone_hash: null, order_number: null })
    .eq('id', entryId)
    .eq('order_number', orderNumber);
  if (error) console.warn('[Spin & Win] Could not release reward:', error.message);
}
