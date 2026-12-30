'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Eye, MessageCircle, Phone, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { Order, OrderStatus } from '@/lib/types';
import { adminLoad, useReloadOnReturn } from '@/lib/admin/load';
import { deleteOrderAction, updateOrderStatusAction } from '@/app/actions/orders';
import { AdminNotice, useNotice } from '@/components/admin/AdminNotice';

const STATUS_OPTIONS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Out for Delivery', 'Delivered', 'Cancelled'];

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-900 border-amber-300',
  Confirmed: 'bg-sky-100 text-sky-900 border-sky-300',
  Processing: 'bg-blue-100 text-blue-900 border-blue-300',
  'Out for Delivery': 'bg-violet-100 text-violet-900 border-violet-300',
  Delivered: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Cancelled: 'bg-slate-200 text-slate-700 border-slate-300',
};

function formatDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

/** Pakistani mobile → international digits for wa.me (03xx… → 923xx…). */
function whatsappNumber(phone?: string) {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits;
}

function planLabel(paymentMethod?: string) {
  const pm = (paymentMethod || '').toLowerCase();
  if (pm.includes('monthly')) return { text: 'Monthly', cls: 'bg-amber-100 text-amber-900 border-amber-300' };
  if (pm.includes('weekly')) return { text: 'Weekly', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  return { text: 'Daily COD', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Order | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { notice, success, error, clear } = useNotice();

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const { orders: res } = await adminLoad(['orders']);
    if (res.success) setOrders(res.data);
    else error(res.error);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);
  useReloadOnReturn(fetchOrders);

  const handleStatusChange = async (order: Order, newStatus: OrderStatus) => {
    if (newStatus === order.status) return;
    if (newStatus === 'Cancelled' && !confirm(`Cancel order ${order.order_number}?`)) return;

    setUpdatingId(order.id);
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: newStatus } : o)));
    const result = await updateOrderStatusAction(order.id, newStatus);
    setUpdatingId(null);

    if (result.success) {
      success(`Order ${order.order_number} marked "${newStatus}".${order.customer_email ? ' The customer has been emailed.' : ''}`);
    } else {
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: order.status } : o)));
      error(result.error || 'Could not update the order status.');
    }
  };

  const confirmDelete = async () => {
    const order = pendingDelete;
    if (!order) return;
    setDeletingId(order.id);
    const result = await deleteOrderAction(order.id);
    setDeletingId(null);
    setPendingDelete(null);
    if (result.success) {
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      if (selectedId === order.id) setSelectedId(null);
      success(`Order ${order.order_number} was deleted.`);
    } else {
      error(result.error || `Could not delete order ${order.order_number}.`);
    }
  };

  // Close the delete dialog with Escape
  useEffect(() => {
    if (!pendingDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingId) setPendingDelete(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingDelete, deletingId]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: orders.length };
    for (const s of STATUS_OPTIONS) c[s] = orders.filter((o) => o.status === s).length;
    return c;
  }, [orders]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (statusFilter === 'All' || o.status === statusFilter) &&
        (!q ||
          o.order_number?.toLowerCase().includes(q) ||
          o.customer_name?.toLowerCase().includes(q) ||
          o.customer_phone?.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '\u0000') ||
          o.area_name?.toLowerCase().includes(q))
    );
  }, [orders, statusFilter, search]);

  const selectedOrder = orders.find((o) => o.id === selectedId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Order Management</h2>
          <p className="text-xs text-slate-500 font-mono">Doorstep delivery orders, newest first</p>
        </div>
        <button
          onClick={fetchOrders}
          disabled={loading}
          className="self-start inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <AdminNotice notice={notice} onClose={clear} />

      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
          {(['All', ...STATUS_OPTIONS] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={statusFilter === s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                statusFilter === s ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {s} <span className="opacity-60 font-mono">{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 border-t border-slate-100 pt-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="sr-only">Search orders</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, phone or area…"
            className="w-full text-xs text-slate-900 bg-transparent focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-xs font-mono">Loading orders…</div>
          ) : visible.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs font-mono">
              {orders.length === 0 ? 'No orders yet.' : 'No orders match this filter.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase font-mono">
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Area / Slot</th>
                    <th className="py-3 px-4 font-semibold">Total</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {visible.map((ord) => {
                    const plan = planLabel(ord.payment_method);
                    return (
                      <tr
                        key={ord.id}
                        className={`transition-colors ${selectedId === ord.id ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900">{ord.order_number}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{formatDate(ord.created_at)}</div>
                          <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${plan.cls}`}>
                            {plan.text}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-800">
                          <div className="font-semibold">{ord.customer_name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{ord.customer_phone}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <div>{ord.area_name}</div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {ord.delivery_slot === 'Evening' ? 'Evening' : 'Morning'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">Rs. {ord.total_amount}</td>
                        <td className="py-3.5 px-4">
                          <label className="sr-only" htmlFor={`status-${ord.id}`}>
                            Status for {ord.order_number}
                          </label>
                          <select
                            id={`status-${ord.id}`}
                            disabled={updatingId === ord.id}
                            value={ord.status}
                            onChange={(e) => handleStatusChange(ord, e.target.value as OrderStatus)}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 ${
                              STATUS_STYLES[ord.status] || 'border-slate-300'
                            }`}
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => setSelectedId(ord.id)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                            title="View order details"
                            aria-label={`View order ${ord.order_number}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPendingDelete(ord)}
                            disabled={deletingId === ord.id}
                            className="ml-1 p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                            title="Delete order"
                            aria-label={`Delete order ${ord.order_number}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Order details */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5 lg:sticky lg:top-24">
          <h3 className="font-bold text-slate-900 text-base">
            {selectedOrder ? `Order ${selectedOrder.order_number}` : 'Select an order'}
          </h3>

          {selectedOrder ? (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900">{selectedOrder.customer_name}</div>
                {selectedOrder.customer_email && <div className="text-slate-600">{selectedOrder.customer_email}</div>}
                <div className="text-slate-600">{selectedOrder.customer_phone}</div>
                <div className="text-slate-700 font-semibold pt-1 border-t border-slate-200 mt-1">
                  {selectedOrder.delivery_address}, {selectedOrder.area_name}
                </div>
                <div className="text-[10px] text-slate-400 font-mono">Placed {formatDate(selectedOrder.created_at)}</div>
                <div className="pt-1 flex flex-wrap gap-1.5">
                  <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    {selectedOrder.delivery_slot === 'Evening' ? 'Evening delivery' : 'Morning delivery'}
                  </span>
                  <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-200 text-slate-800 border border-slate-300">
                    {selectedOrder.payment_method || 'Cash on Delivery'}
                  </span>
                </div>
                {selectedOrder.delivery_notes && (
                  <div className="text-[11px] text-amber-800 italic pt-1">Note: &ldquo;{selectedOrder.delivery_notes}&rdquo;</div>
                )}
              </div>

              {selectedOrder.customer_phone && (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${selectedOrder.customer_phone}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </a>
                  <a
                    href={`https://wa.me/${whatsappNumber(selectedOrder.customer_phone)}?text=${encodeURIComponent(
                      `Assalam o Alaikum ${selectedOrder.customer_name}, this is Farm Fresh Dairy about your order ${selectedOrder.order_number}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>
              )}

              <div>
                <h4 className="font-bold text-slate-900 uppercase text-[11px] mb-2 font-mono">Items</h4>
                <div className="space-y-2 border-t border-b border-slate-200 py-3">
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-slate-700">
                      <div>
                        <div className="font-semibold text-slate-900">{item.product_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {item.quantity} × Rs. {item.product_price}
                        </div>
                      </div>
                      <div className="font-bold text-slate-900">Rs. {item.subtotal}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1 font-mono">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span>Rs. {selectedOrder.subtotal}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Delivery fee:</span>
                  <span>Rs. {selectedOrder.delivery_fee}</span>
                </div>
                {(() => {
                  // Spin & Win: the reward is written into the notes; a discount lowers the total.
                  const reward = /\[Spin & Win: ([^\]]+)\]/.exec(selectedOrder.delivery_notes || '')?.[1];
                  const discount =
                    Number(selectedOrder.subtotal || 0) + Number(selectedOrder.delivery_fee || 0) - Number(selectedOrder.total_amount || 0);
                  if (!reward && discount <= 0) return null;
                  return (
                    <div className="flex justify-between gap-3 text-amber-700 font-semibold">
                      <span>Spin &amp; Win:</span>
                      <span className="text-right">
                        {reward || 'Discount'}
                        {discount > 0 ? ` (−Rs. ${discount})` : ''}
                      </span>
                    </div>
                  );
                })()}
                <div className="flex justify-between text-slate-900 font-bold text-sm pt-2 border-t border-slate-200">
                  <span>Total:</span>
                  <span className="text-emerald-600">Rs. {selectedOrder.total_amount}</span>
                </div>
              </div>

              <button
                onClick={() => setPendingDelete(selectedOrder)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete order
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Click the eye icon on any order to see the customer, address and items.</p>
          )}
        </div>
      </div>

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          onClick={() => !deletingId && setPendingDelete(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-order-title"
            aria-describedby="delete-order-desc"
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 p-5">
              <div className="h-10 w-10 shrink-0 rounded-full bg-red-50 text-red-600 grid place-items-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 id="delete-order-title" className="text-base font-bold text-slate-900">
                  Delete order {pendingDelete.order_number}?
                </h3>
                <p id="delete-order-desc" className="mt-1 text-sm text-slate-600">
                  This permanently removes the order and its items. It cannot be undone. The customer is not notified.
                </p>
                <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-0.5">
                  <div className="font-semibold text-slate-900">{pendingDelete.customer_name}</div>
                  <div>{pendingDelete.customer_phone}</div>
                  <div>
                    {pendingDelete.area_name} &middot; Rs. {pendingDelete.total_amount} &middot; {pendingDelete.status}
                  </div>
                </div>
                {pendingDelete.status !== 'Cancelled' && pendingDelete.status !== 'Delivered' && (
                  <p className="mt-3 text-xs text-amber-700">
                    Tip: to keep a record, change the status to &ldquo;Cancelled&rdquo; instead of deleting.
                  </p>
                )}
              </div>
              <button
                onClick={() => setPendingDelete(null)}
                disabled={!!deletingId}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-100">
              <button
                onClick={() => setPendingDelete(null)}
                disabled={!!deletingId}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:border-slate-400 disabled:opacity-60"
              >
                Keep order
              </button>
              <button
                onClick={confirmDelete}
                disabled={!!deletingId}
                autoFocus
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                {deletingId ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
