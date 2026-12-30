/**
 * Spin & Win wheel. Segments are listed clockwise starting from the one under the pointer
 * (top) when the wheel is at rest. `weight` is the relative chance of landing there; a weight of 0
 * keeps the segment on the wheel but it is never chosen.
 * Shared by the wheel UI and the server; the server alone decides where the wheel stops.
 */

export type PrizeKind = 'none' | 'discount' | 'free_item' | 'free_delivery';

export interface SpinPrize {
  id: string;
  label: string;
  /** How the reward reads on the order, in emails and in the admin panel. */
  orderText: string;
  kind: PrizeKind;
  /** Rupees off the order total (discount prizes only). */
  amount?: number;
  color: string;
  weight: number;
}

export const WHEEL: SpinPrize[] = [
  { id: 'milk_half', label: 'FREE ½L MILK', orderText: 'FREE ½ litre milk', kind: 'free_item', color: '#1565C0', weight: 8 },
  { id: 'try_1', label: 'TRY AGAIN', orderText: '', kind: 'none', color: '#7B7B7B', weight: 20 },
  { id: 'free_delivery', label: 'FREE DELIVERY', orderText: 'FREE delivery (no rider charges)', kind: 'free_delivery', color: '#C62828', weight: 25 },
  { id: 'eggs_6', label: 'FREE 6 EGGS', orderText: 'FREE 6 desi eggs', kind: 'free_item', color: '#C99700', weight: 0 }, // shown on the wheel, never won
  { id: 'try_2', label: 'TRY AGAIN', orderText: '', kind: 'none', color: '#565656', weight: 20 },
  { id: 'rs50', label: 'RS. 50 OFF', orderText: 'Rs. 50 off', kind: 'discount', amount: 50, color: '#2E7D32', weight: 15 },
];

export const SEGMENT_ANGLE = 360 / WHEEL.length;

/** True when the order's Spin & Win reward is free delivery (no rider charges). */
export function isFreeDeliveryReward(rewardLabel?: string | null): boolean {
  return Boolean(rewardLabel) && rewardLabel === prizeById('free_delivery')?.orderText;
}

export function prizeById(id?: string | null): SpinPrize | undefined {
  return WHEEL.find((p) => p.id === id);
}

/** Marker written into the order notes, so admins see the reward on the order. */
export const SPIN_NOTE_PREFIX = '[Spin & Win';

/** What the browser needs to show the result (no secrets). */
export interface SpinResult {
  index: number;
  prize: SpinPrize;
  /** A "Try again" on the first spin allows one more spin. */
  canSpinAgain: boolean;
}

/** Reward waiting to be used on the next order, as shown at checkout (no ids or secrets). */
export interface ActiveReward {
  id: string;
  label: string;
  orderText: string;
  kind: PrizeKind;
  amount?: number;
}
