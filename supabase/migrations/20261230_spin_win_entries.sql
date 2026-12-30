-- =============================================================================
-- Spin & Win: one spin per device, one reward per phone number
-- =============================================================================
-- Every spin is recorded here by the website's server. The browser only holds a
-- signed pointer (cookie) to its row, so nothing a visitor changes in the
-- browser (inspect element, devtools, edited cookies) can change a prize.
--
--   * device_uid_hash  random id kept on the device         -> one row per device
--   * fp_ip_hash       browser fingerprint + network        -> blocks re-spins after clearing data
--   * ip_hash          network, for a daily limit per network
--   * redeemed_*       set when the reward is used on an order; a phone number
--                      can receive only one reward (unique index below)
--
-- Only hashes are stored (HMAC with a server secret), never the raw fingerprint,
-- IP address or phone number.
--
-- RLS is on with no policies: the public "anon" key cannot read or write this
-- table; only the server (service role key) can.
--
-- Safe to run more than once. Run it in Supabase -> SQL Editor.
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.spin_entries (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  device_uid_hash     text        NOT NULL,
  fp_ip_hash          text        NOT NULL,
  ip_hash             text        NOT NULL,
  prize_id            text        NOT NULL,
  spins               smallint    NOT NULL DEFAULT 1 CHECK (spins BETWEEN 1 AND 2),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  redeemed_at         timestamptz,
  redeemed_phone_hash text,
  order_number        text
);

CREATE UNIQUE INDEX IF NOT EXISTS spin_entries_device_uid_uidx
  ON public.spin_entries (device_uid_hash);

CREATE UNIQUE INDEX IF NOT EXISTS spin_entries_redeemed_phone_uidx
  ON public.spin_entries (redeemed_phone_hash)
  WHERE redeemed_phone_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS spin_entries_fp_ip_idx
  ON public.spin_entries (fp_ip_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS spin_entries_ip_idx
  ON public.spin_entries (ip_hash, created_at DESC);

ALTER TABLE public.spin_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.spin_entries FROM anon, authenticated;

COMMIT;
