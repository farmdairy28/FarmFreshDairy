import 'server-only';
import { createAdminClient } from './admin';

/** Upper bound on order lines scanned, so the homepage query stays cheap as orders grow. */
const MAX_ORDER_LINES = 5000;

/**
 * Units sold per product id, computed from existing `order_items` rows (cancelled
 * orders excluded). Read-only; requires the service-role client because order data is
 * protected by RLS. Returns an empty map when the database is not configured or the
 * query fails, so callers can fall back gracefully.
 */
export async function getProductUnitsSold(): Promise<Record<string, number>> {
  const unitsSold: Record<string, number> = {};

  try {
    const client = createAdminClient();
    if (!client) return unitsSold;

    const { data, error } = await client
      .from('order_items')
      .select('product_id, quantity, order:orders(status)')
      .not('product_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(MAX_ORDER_LINES);

    if (error || !Array.isArray(data)) return unitsSold;

    for (const row of data as any[]) {
      const order = Array.isArray(row.order) ? row.order[0] : row.order;
      if (order?.status === 'Cancelled') continue;
      const productId = row.product_id as string | null;
      const quantity = Number(row.quantity) || 0;
      if (productId && quantity > 0) {
        unitsSold[productId] = (unitsSold[productId] || 0) + quantity;
      }
    }
  } catch (err) {
    console.warn('Best seller sales lookup notice:', err);
  }

  return unitsSold;
}
