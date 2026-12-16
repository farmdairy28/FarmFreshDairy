'use server';

import { adminGuard } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { Order, OrderItem, OrderStatus } from '@/lib/types';
import { INITIAL_PRODUCTS, INITIAL_ORDERS } from '@/lib/supabase/mock-data';
import { sendOrderEmails, sendStatusUpdateEmail } from '@/lib/email/order-emails';
import { runAfterResponse } from '@/lib/run-after-response';
import { revalidatePath } from 'next/cache';

export interface CreateOrderInput {
  items: Array<{ productId: string; quantity: number }>;
  customer_name: string;
  customer_email?: string;
  customer_phone: string;
  delivery_address: string;
  city: string;
  area_name: string;
  delivery_slot?: string;
  delivery_notes?: string;
  payment_method?: string;
}

export interface OrderActionResult {
  success: boolean;
  order?: Order;
  error?: string;
}

/**
 * Unguessable order number, e.g. FFD-7K2M9QXA (8 chars from a 31-symbol alphabet with
 * no look-alike characters, ~850 billion combinations). The old 4-digit numbers allowed
 * only 9,000 orders before collisions and could be enumerated through the order lookup.
 */
function generateOrderNumber(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `FFD-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`;
}

const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Out for Delivery', 'Delivered', 'Cancelled'];

/** Hides contact details in the public order lookup (anyone holding an order number can call it). */
function redactOrder(order: Order): Order {
  const phone = order.customer_phone || '';
  return {
    ...order,
    customer_email: '',
    customer_phone: phone.length > 4 ? `${'•'.repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}` : phone,
    delivery_address: '',
  };
}

// Helper to check if string is a valid PostgreSQL UUID
function isValidUUID(str?: string | null): boolean {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
}

// Helper to extract missing column name from PostgREST/Postgres error messages
function extractMissingColumn(errorMessage?: string | null): string | null {
  if (!errorMessage || typeof errorMessage !== 'string') return null;
  const matchPostgrest = errorMessage.match(/Could not find the '([^']+)' column/i);
  if (matchPostgrest && matchPostgrest[1]) return matchPostgrest[1];
  const matchPostgres = errorMessage.match(/column ["']([^"']+)["'](?: of relation)? does not exist/i);
  if (matchPostgres && matchPostgres[1]) return matchPostgres[1];
  return null;
}

/** Live-schema differences learned at runtime, kept for the life of the server instance. */
const ORDERS_MISSING_COLUMNS = new Set<string>();
const ITEM_COLUMNS_DROPPED = new Set<string>();
const ITEM_COLUMNS_ADDED = new Set<string>();

/** Values an order line can supply, keyed by the column names different schemas use for them. */
const ORDER_ITEM_COLUMN_VALUES: Record<string, (it: OrderItemRow) => unknown> = {
  product_price: (it) => it.product_price,
  price: (it) => it.product_price,
  unit_price: (it) => it.product_price,
  item_price: (it) => it.product_price,
  subtotal: (it) => it.subtotal,
  total: (it) => it.subtotal,
  total_price: (it) => it.subtotal,
  line_total: (it) => it.subtotal,
  amount: (it) => it.subtotal,
  product_name: (it) => it.product_name,
  name: (it) => it.product_name,
  item_name: (it) => it.product_name,
  title: (it) => it.product_name,
  quantity: (it) => it.quantity,
  qty: (it) => it.quantity,
};

type OrderItemRow = {
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_price: number;
  quantity: number;
  subtotal: number;
};

/** Column named in a Postgres NOT NULL violation, e.g. 'null value in column "price" of relation "order_items"'. */
function extractNotNullColumn(errorMessage?: string | null): string | null {
  const m = (errorMessage || '').match(/null value in column ["']([^"']+)["']/i);
  return m ? m[1] : null;
}

/**
 * Inserts order lines, adapting to the live table's column names: drops columns the table does not
 * have and fills required columns that use another name (price/unit_price, total/line_total, ...).
 * Returns the final database error message, or null on success.
 */
async function insertOrderItems(adminClient: any, rows: OrderItemRow[]): Promise<string | null> {
  // Start from the shape that worked last time on this server instance.
  const dropped = ITEM_COLUMNS_DROPPED;
  const added = ITEM_COLUMNS_ADDED;
  let payload: Record<string, unknown>[] = rows.map((r, i) => {
    const row: Record<string, unknown> = { ...r };
    dropped.forEach((col) => delete row[col]);
    added.forEach((col) => {
      const valueFor = ORDER_ITEM_COLUMN_VALUES[col];
      if (valueFor) row[col] = valueFor(rows[i]);
    });
    return row;
  });
  let lastError = '';

  for (let attempt = 0; attempt < 12; attempt++) {
    const { error } = await adminClient.from('order_items').insert(payload);
    if (!error) return null;
    lastError = [error.message, error.details, error.hint].filter(Boolean).join(' ');

    const missing = extractMissingColumn(error.message);
    if (missing && !dropped.has(missing) && payload.some((p) => missing in p)) {
      dropped.add(missing);
      payload = payload.map((p) => {
        const copy = { ...p };
        delete copy[missing];
        return copy;
      });
      continue;
    }

    const required = extractNotNullColumn(error.message);
    const valueFor = required ? ORDER_ITEM_COLUMN_VALUES[required] : undefined;
    if (required && valueFor && !added.has(required)) {
      added.add(required);
      payload = payload.map((p, i) => ({ ...p, [required]: valueFor(rows[i]) }));
      continue;
    }
    break;
  }
  return lastError || 'Could not save the order items.';
}

export async function submitOrderAction(input: CreateOrderInput): Promise<OrderActionResult> {
  if (!input.items || input.items.length === 0) {
    return { success: false, error: 'Cannot checkout with an empty cart.' };
  }

  if (!input.customer_name?.trim() || !input.customer_phone?.trim() || !input.delivery_address?.trim() || !input.area_name?.trim()) {
    return { success: false, error: 'All required contact and delivery fields must be completed.' };
  }

  try {
    const adminClient = createAdminClient();
    const productIds = input.items.map((i) => i.productId);

    // 1. Fetch real products from DB by ID to strictly prevent client-side price tampering
    let dbProducts: any[] | null = null;
    if (adminClient) {
      try {
        const { data, error } = await adminClient
          .from('products')
          .select('id, name, price, stock, is_active')
          .in('id', productIds);

        if (!error && Array.isArray(data)) {
          dbProducts = data;
        } else if (error) {
          console.warn('[Product Lookup DB Notice]:', error.message);
        }
      } catch (e) {
        console.warn('[Product Lookup Exception]:', e);
      }
    }

    let verifiedProducts: Array<{ id: string; name: string; price: number; stock: number; is_active: boolean }> = [];

    if (adminClient) {
      // Database configured: only real products can be ordered (a stale cart with demo items must not
      // place an order at demo prices). A failed lookup is an error, not a reason to use demo data.
      if (!dbProducts) return { success: false, error: 'Could not check the products in your cart. Please try again.' };
      verifiedProducts = dbProducts;
    } else {
      verifiedProducts = INITIAL_PRODUCTS.filter((p) => productIds.includes(p.id));
    }

    // 2. Validate stock and calculate authoritative subtotal server-side
    let calculatedSubtotal = 0;
    const orderItemsSnapshot: Array<{
      product_id: string;
      product_name: string;
      product_price: number;
      quantity: number;
      subtotal: number;
    }> = [];

    for (const cartItem of input.items) {
      const dbProd = verifiedProducts.find((p) => p.id === cartItem.productId);
      if (!dbProd || !dbProd.is_active) {
        return { success: false, error: `Product "${dbProd?.name || cartItem.productId}" is no longer available.` };
      }

      // Check stock availability
      if (typeof dbProd.stock === 'number' && dbProd.stock < cartItem.quantity) {
        return {
          success: false,
          error: `Insufficient stock for "${dbProd.name}". Available: ${dbProd.stock}, requested: ${cartItem.quantity}.`,
        };
      }

      const itemPrice = Number(dbProd.price);
      const itemSubtotal = itemPrice * cartItem.quantity;
      calculatedSubtotal += itemSubtotal;

      orderItemsSnapshot.push({
        product_id: dbProd.id,
        product_name: dbProd.name,
        product_price: itemPrice,
        quantity: cartItem.quantity,
        subtotal: itemSubtotal,
      });
    }

    // Authoritative server-side delivery calculation:
    // Shahzad Town is FREE (0.00); all other areas are handled via rider (rider delivery charges collected upon delivery)
    const areaLower = input.area_name.toLowerCase();
    const isShahzadTown = areaLower.includes('shahzad town') && !areaLower.includes('chak shahzad');

    const deliveryFee = 0.00;
    const totalAmount = calculatedSubtotal;
    const orderNumber = generateOrderNumber();
    let orderId = `ord-${Date.now()}`;
    let itemsSaveWarning: string | null = null;

    const deliverySlot = input.delivery_slot === 'Evening' ? 'Evening' : 'Morning';
    const paymentMethod = input.payment_method?.trim() || 'Cash on Delivery';
    const isMonthly = paymentMethod.toLowerCase().includes('monthly');
    const isWeekly = paymentMethod.toLowerCase().includes('weekly');
    const planNote = isMonthly
      ? '[Permanent Customer - Monthly Billing]'
      : isWeekly
      ? '[Permanent Customer - Weekly Billing]'
      : '';
    const riderNote = isShahzadTown ? '' : '[Delivery via Rider - Rider charges apply on delivery]';
    const combinedNotes = [planNote, input.delivery_notes?.trim(), riderNote].filter(Boolean).join(' | ');

    // 3. Insert order record into Supabase PostgreSQL
    if (adminClient) {
      const newOrderRecord: Record<string, any> = {
        order_number: orderNumber,
        customer_name: input.customer_name.trim(),
        customer_email: (input.customer_email || '').trim(),
        customer_phone: input.customer_phone.trim(),
        delivery_address: input.delivery_address.trim(),
        city: input.city?.trim() || 'Islamabad',
        area_name: input.area_name.trim(),
        delivery_slot: deliverySlot,
        delivery_notes: combinedNotes,
        delivery_fee: deliveryFee,
        subtotal: calculatedSubtotal,
        total_amount: totalAmount,
        status: 'Pending',
        payment_method: paymentMethod,
        payment_status: 'Pending',
      };

      let insertedOrder: any = null;
      let orderInsertError: any = null;
      let orderPayload = { ...newOrderRecord };
      // Skip columns this server already found missing on the live table (saves a retry per order).
      ORDERS_MISSING_COLUMNS.forEach((col) => delete orderPayload[col]);

      // Schema-resilient insertion loop (up to 10 iterations to gracefully omit any missing remote columns)
      for (let attempt = 0; attempt < 10; attempt++) {
        const res = await adminClient
          .from('orders')
          .insert(orderPayload)
          .select()
          .single();

        if (!res.error && res.data) {
          insertedOrder = res.data;
          orderInsertError = null;
          break;
        }

        orderInsertError = res.error;
        const missingCol = extractMissingColumn(res.error?.message);
        if (missingCol && missingCol in orderPayload) {
          console.warn(`[Supabase Schema Notice]: Column '${missingCol}' does not exist on 'orders' table. Omitting and retrying...`);
          ORDERS_MISSING_COLUMNS.add(missingCol);
          delete orderPayload[missingCol];
        } else {
          break;
        }
      }

      if (orderInsertError || !insertedOrder) {
        console.error('[DATABASE ORDER INSERT ERROR]:', orderInsertError);
        return {
          success: false,
          error: `Database order placement failed: ${orderInsertError?.message || 'Could not insert record into orders table.'}`,
        };
      }

      if (insertedOrder) {
        orderId = insertedOrder.id;
        console.log(`[DATABASE SUCCESS] Created order in Supabase with ID: ${orderId} (#${orderNumber})`);

        const itemsToInsert = orderItemsSnapshot.map((it) => ({
          order_id: insertedOrder.id,
          product_id: isValidUUID(it.product_id) ? it.product_id : null,
          product_name: it.product_name,
          product_price: it.product_price,
          quantity: it.quantity,
          subtotal: it.subtotal,
        }));

        const itemsInsertError = await insertOrderItems(adminClient, itemsToInsert);

        if (itemsInsertError) {
          // Never lose a customer's order because the item rows could not be written: keep the order,
          // record the items on the order itself so the admin still sees them, and flag it in the admin email.
          console.error('[DATABASE ORDER ITEMS INSERT ERROR]:', itemsInsertError);
          itemsSaveWarning = itemsInsertError;
          const itemsSummary = orderItemsSnapshot
            .map((it) => `${it.quantity} x ${it.product_name} (Rs. ${it.product_price})`)
            .join(', ');
          const notesWithItems = [combinedNotes, `Items: ${itemsSummary}`].filter(Boolean).join(' | ');
          const { error: notesError } = await adminClient
            .from('orders')
            .update({ delivery_notes: notesWithItems })
            .eq('id', insertedOrder.id);
          if (notesError) console.error('[Order items fallback note]:', notesError.message);
        } else {
          console.log(`[DATABASE SUCCESS] Inserted ${itemsToInsert.length} order items for order ${orderId}`);
        }

        // 3b. Decrement stock for purchased products in database (all lines in parallel)
        await Promise.all(
          input.items.map(async (item) => {
            if (!isValidUUID(item.productId)) return;
            const dbProd = verifiedProducts.find((p) => p.id === item.productId);
            if (!dbProd || typeof dbProd.stock !== 'number') return;
            const newStock = Math.max(0, dbProd.stock - item.quantity);
            const { error: stockError } = await adminClient
              .from('products')
              .update({ stock: newStock, updated_at: new Date().toISOString() })
              .eq('id', item.productId);
            if (stockError) console.error('[Stock update error]:', item.productId, stockError.message);
          })
        );
      }
    } else {
      console.warn('[Supabase Notice]: Database client offline. Order created in memory.');
    }

    const completedOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      customer_name: input.customer_name.trim(),
      customer_email: (input.customer_email || '').trim(),
      customer_phone: input.customer_phone.trim(),
      delivery_address: input.delivery_address.trim(),
      city: input.city?.trim() || 'Islamabad',
      area_name: input.area_name.trim(),
      delivery_slot: deliverySlot,
      delivery_notes: combinedNotes,
      delivery_fee: deliveryFee,
      subtotal: calculatedSubtotal,
      total_amount: totalAmount,
      status: 'Pending',
      payment_method: paymentMethod,
      payment_status: 'Pending',
      items: orderItemsSnapshot,
      created_at: new Date().toISOString(),
    };

    // Revalidate admin orders page safely
    try {
      revalidatePath('/admin/orders');
    } catch (e) {
      // Invariant catch for non-Next.js runtime contexts
    }

    // 4. Emails go out after the response, so the customer is not kept waiting on the
    //    photo lookup, image downloads and two email API calls.
    const warningForAdmin = itemsSaveWarning
      ? `The items of this order could not be saved to the database, so they are listed in the order notes instead. Database error: ${itemsSaveWarning}`
      : undefined;
    runAfterResponse('Order emails', async () => {
      console.log(`[EMAIL DISPATCH] Sending confirmation emails for order #${completedOrder.order_number}...`);
      // Product photos for the customer email. Optional: any failure just means no thumbnails.
      let emailItems: OrderItem[] = orderItemsSnapshot;
      if (adminClient && completedOrder.customer_email) {
        try {
          const ids = orderItemsSnapshot.map((it) => it.product_id).filter(isValidUUID);
          if (ids.length) {
            const { data: imgs } = await adminClient.from('product_images').select('*').in('product_id', ids);
            const best = new Map<string, { url: string; rank: number }>();
            for (const img of imgs || []) {
              const link = img?.url || img?.image_url;
              if (!img?.product_id || !link) continue;
              const rank = (img.is_primary ? 0 : 1000) + (Number(img.sort_order) || 0);
              const cur = best.get(img.product_id);
              if (!cur || rank < cur.rank) best.set(img.product_id, { url: link, rank });
            }
            emailItems = orderItemsSnapshot.map((it) => ({ ...it, product_image: best.get(it.product_id)?.url }));
          }
        } catch (imgErr) {
          console.warn('[Order Email] Could not load product photos:', imgErr);
        }
      }

      const emailResults = await sendOrderEmails({ order: completedOrder, items: emailItems, adminWarning: warningForAdmin });
      console.log(`[EMAIL DISPATCH COMPLETE] Customer Email Status: ${emailResults.customerResult.success ? 'SUCCESS' : emailResults.customerResult.error || 'SKIPPED'}, Admin Alert Status: ${emailResults.adminResult.success ? 'SUCCESS' : emailResults.adminResult.error || 'FAILED'}`);
    });

    return {
      success: true,
      order: completedOrder,
    };
  } catch (err: any) {
    console.error('Order creation server error:', err);
    return { success: false, error: err?.message || 'Failed to submit order.' };
  }
}

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus
): Promise<{ success: boolean; error?: string }> {
  const denied = await adminGuard();
  if (denied) return denied;

  if (!ORDER_STATUSES.includes(status)) {
    return { success: false, error: `Unknown order status "${status}".` };
  }
  if (!orderId || typeof orderId !== 'string') {
    return { success: false, error: 'Order ID is required.' };
  }

  try {
    const adminClient = createAdminClient();

    let existingOrder: Order | null = null;

    if (!adminClient) {
      return { success: false, error: 'Database is not configured (SUPABASE_SERVICE_ROLE_KEY missing).' };
    }

    {
      // 1. Fetch current order to check previous status and customer email
      const { data: orderData } = await adminClient
        .from('orders')
        .select('*, items:order_items(*)')
        .eq('id', orderId)
        .maybeSingle();

      if (orderData) {
        existingOrder = orderData as Order;
      }

      // 2. Update status in database. Delivering marks the order paid; other changes leave the
      //    payment status alone (cancelling a paid order must not quietly turn it back to Pending).
      const update: Record<string, string> = { status, updated_at: new Date().toISOString() };
      if (status === 'Delivered') update.payment_status = 'Paid';
      const { data: updated, error } = await adminClient
        .from('orders')
        .update(update)
        .eq('id', orderId)
        .select('id')
        .maybeSingle();

      if (error) {
        console.error('Order status update error:', error);
        return { success: false, error: error.message };
      }
      if (!updated) return { success: false, error: 'Order not found. It may have been deleted.' };
    }

    try {
      revalidatePath('/admin/orders');
    } catch (e) {}

    // 3. Send lifecycle status notification email if order has valid email
    //    (after the response, so the admin panel updates without waiting for the email)
    if (existingOrder && existingOrder.status !== status) {
      const updatedOrderRecord = { ...existingOrder, status };
      runAfterResponse('Status email', async () => {
        console.log(`[STATUS EMAIL] Sending status update email for order #${existingOrder.order_number} to "${status}"...`);
        const result = await sendStatusUpdateEmail({
          order: updatedOrderRecord,
          newStatus: status,
        });
        console.log(`[STATUS EMAIL RESULT] Result: ${result.success ? 'SUCCESS' : result.error || 'SKIPPED'}`);
      });
    }

    return { success: true };
  } catch (err: any) {
    console.error('Status update action exception:', err);
    return { success: false, error: err?.message || 'Failed to update order status.' };
  }
}

/**
 * Permanently deletes an order with its items and email log. Admin only.
 * The order row is deleted first; if the live schema does not cascade to order_items,
 * the items are removed and the delete is retried, so an order is never left half-deleted.
 */
export async function deleteOrderAction(orderId: string): Promise<{ success: boolean; error?: string }> {
  const denied = await adminGuard();
  if (denied) return denied;

  const id = (orderId || '').trim();
  if (!isValidUUID(id)) return { success: false, error: 'This order cannot be deleted (invalid order id).' };

  const adminClient = createAdminClient();
  if (!adminClient) return { success: false, error: 'Supabase is not configured, so orders cannot be deleted.' };

  try {
    const deleteOrderRow = () => adminClient.from('orders').delete().eq('id', id).select('id');

    let { data, error } = await deleteOrderRow();
    if (error && /foreign key|violates|constraint/i.test(error.message || '')) {
      const { error: itemsError } = await adminClient.from('order_items').delete().eq('order_id', id);
      if (itemsError) return { success: false, error: `Could not delete the order items: ${itemsError.message}` };
      ({ data, error } = await deleteOrderRow());
    }
    if (error) return { success: false, error: `Could not delete the order: ${error.message}` };
    if (!data || data.length === 0) return { success: false, error: 'Order not found. It may already have been deleted.' };

    // Tidy up rows that do not cascade (order_email_notifications.order_id is plain text).
    const { error: itemsCleanup } = await adminClient.from('order_items').delete().eq('order_id', id);
    if (itemsCleanup) console.warn('[deleteOrder items cleanup]:', itemsCleanup.message);
    const { error: logCleanup } = await adminClient.from('order_email_notifications').delete().eq('order_id', id);
    if (logCleanup) console.warn('[deleteOrder email log cleanup]:', logCleanup.message);

    try {
      revalidatePath('/admin/orders');
      revalidatePath('/admin/dashboard');
    } catch {
      // not in a Next.js request context
    }
    return { success: true };
  } catch (err: any) {
    console.error('Delete order exception:', err);
    return { success: false, error: err?.message || 'Could not delete the order.' };
  }
}

export async function getOrderByNumberAction(orderNumber: string): Promise<Order | null> {
  if (!orderNumber || typeof orderNumber !== 'string') return null;

  try {
    const adminClient = createAdminClient();
    if (!adminClient) {
      const mockOrder = INITIAL_ORDERS.find((o) => o.order_number.toLowerCase() === orderNumber.trim().toLowerCase());
      return (mockOrder as Order) || null;
    }

    const { data, error } = await adminClient
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('order_number', orderNumber.trim())
      .maybeSingle();

    if (error) {
      console.warn('[getOrderByNumber DB Notice]:', error.message);
      const mockOrder = INITIAL_ORDERS.find((o) => o.order_number.toLowerCase() === orderNumber.trim().toLowerCase());
      return (mockOrder as Order) || null;
    }

    return data ? redactOrder(data as Order) : null;
  } catch (err) {
    console.warn('[getOrderByNumber Exception]:', err);
    return null;
  }
}
