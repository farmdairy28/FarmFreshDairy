'use server';

import type { ActiveReward } from '@/lib/spin/prizes';
import { getActiveReward, getSpinStatus, spinOnce, SpinOutcome, SpinStatus } from '@/lib/spin/server';

// Thin wrappers: all checks (device, network limit, prize choice, signed cookie) are in
// lib/spin/server.ts. Inputs from the browser are validated there and never trusted.

/** Whether the welcome wheel should open for this device. */
export async function getSpinStatusAction(device: unknown): Promise<SpinStatus> {
  return getSpinStatus(device);
}

/** Spins the wheel. The server picks the prize and records it; the browser only animates it. */
export async function spinWheelAction(device: unknown): Promise<SpinOutcome> {
  return spinOnce(device);
}

/** The unused reward this browser has won, shown at checkout (the order action claims it again). */
export async function getActiveRewardAction(): Promise<ActiveReward | null> {
  const reward = await getActiveReward();
  if (!reward) return null;
  const { entryId: _entryId, ...visible } = reward; // the row id stays on the server
  return visible;
}
