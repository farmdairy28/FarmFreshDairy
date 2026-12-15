import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock, Package, Plus, ShoppingBag, Wallet, XCircle } from 'lucide-react';
import { getAllProductsAdmin } from '@/lib/supabase/api';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSystemStatusAction } from '@/app/actions/admin-data';
import { Order } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STATUS_BADGE: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-800',
  Confirmed: 'bg-sky-100 text-sky-800',
  Processing: 'bg-blue-100 text-blue-800',
  'Out for Delivery': 'bg-violet-100 text-violet-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-slate-200 text-slate-600',
};

/** Real orders only: on a database error the dashboard says so instead of showing demo data. */
async function loadOrders(): Promise<{ orders: Order[]; error?: string }> {
  const client = createAdminClient();
  if (!client) return { orders: [], error: 'Database is not configured (SUPABASE_SERVICE_ROLE_KEY missing).' };
  const { data, error } = await client
    .from('orders')
    .select('*, items:order_items(*)')
    .order('created_at', { ascending: false });
  return error ? { orders: [], error: error.message } : { orders: (data || []) as Order[] };
}

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

const rupees = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-PK')}`;

export default async function AdminDashboardPage() {
  const [products, { orders, error: ordersError }, status] = await Promise.all([
    getAllProductsAdmin(),
    loadOrders(),
    getSystemStatusAction(),
  ]);

  const activeProducts = products.filter((p) => p.is_active !== false).length;
  const featuredProducts = products.filter((p) => p.is_featured).length;
  const lowStock = products
    .filter((p) => p.is_active !== false && Number(p.stock) < 10)
    .sort((a, b) => Number(a.stock) - Number(b.stock));

  const liveOrders = orders.filter((o) => o.status !== 'Cancelled');
  const openOrders = orders.filter((o) => ['Pending', 'Confirmed', 'Processing', 'Out for Delivery'].includes(o.status));
  const deliveredRevenue = orders.filter((o) => o.status === 'Delivered').reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const pipelineRevenue = openOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const todaysOrders = liveOrders.filter((o) => isToday(o.created_at));
  const todaysValue = todaysOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const checks = status.success ? status.data : [];
  const failing = checks.filter((c) => !c.ok);

  const metrics = [
    {
      label: "Today's orders",
      value: `${todaysOrders.length}`,
      sub: todaysOrders.length ? `${rupees(todaysValue)} ordered today` : 'No orders yet today',
      icon: Clock,
    },
    {
      label: 'Open orders',
      value: `${openOrders.length}`,
      sub: `${orders.filter((o) => o.status === 'Pending').length} pending • ${rupees(pipelineRevenue)} to collect`,
      icon: ShoppingBag,
      href: '/admin/orders',
    },
    {
      label: 'Delivered revenue',
      value: rupees(deliveredRevenue),
      sub: `${orders.filter((o) => o.status === 'Delivered').length} delivered orders (cancelled excluded)`,
      icon: Wallet,
    },
    {
      label: 'Products',
      value: `${products.length}`,
      sub: `${activeProducts} active • ${featuredProducts} featured`,
      icon: Package,
      href: '/admin/products',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard Overview</h2>
          <p className="text-xs text-slate-500 font-mono">Store metrics and recent orders</p>
        </div>
        <Link
          href="/admin/products/new"
          className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </Link>
      </div>

      {(ordersError || failing.length > 0) && (
        <div role="alert" className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1.5">
          <div className="font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> Needs attention
          </div>
          {ordersError && <div>Orders could not be loaded: {ordersError}</div>}
          {failing.map((c) => (
            <div key={c.label}>
              <span className="font-semibold">{c.label}:</span> {c.detail}
            </div>
          ))}
          <Link href="/admin/settings" className="inline-block font-semibold underline underline-offset-2">
            See system status
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {metrics.map(({ label, value, sub, icon: Icon, href }) => {
          const body = (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">{label}</span>
                <Icon className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              </div>
              <div className="text-3xl font-bold text-slate-900">{value}</div>
              <div className="text-[11px] text-slate-500 font-mono">{sub}</div>
            </>
          );
          const cls = 'p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2 block';
          return href ? (
            <Link key={label} href={href} className={`${cls} hover:border-emerald-300 hover:shadow-md transition-all`}>
              {body}
            </Link>
          ) : (
            <div key={label} className={cls}>
              {body}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Recent orders */}
        <div className="xl:col-span-2 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-bold text-slate-900 text-base">Recent Orders</h3>
            <Link href="/admin/orders" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              View all orders
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase font-mono">
                    <th className="py-3 px-4 font-semibold">Order #</th>
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Area</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {orders.slice(0, 6).map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{ord.order_number}</td>
                      <td className="py-3.5 px-4 text-slate-800">{ord.customer_name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{ord.area_name}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">Rs. {ord.total_amount}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${STATUS_BADGE[ord.status] || 'bg-slate-100 text-slate-700'}`}>
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                        {new Date(ord.created_at).toLocaleDateString('en-PK')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Low stock */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Low stock
            </h3>
            {lowStock.length === 0 ? (
              <p className="text-xs text-slate-500">All active products have 10 or more in stock.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {lowStock.slice(0, 6).map((p) => (
                  <li key={p.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <Link href={`/admin/products/${p.id}/edit`} className="font-semibold text-slate-800 hover:text-emerald-700 truncate">
                      {p.name}
                    </Link>
                    <span className={`font-mono font-bold shrink-0 ${Number(p.stock) <= 0 ? 'text-red-600' : 'text-amber-600'}`}>
                      {Number(p.stock) <= 0 ? 'Out' : `${p.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* System status */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-base">System status</h3>
            <ul className="space-y-2">
              {checks.map((c) => (
                <li key={c.label} className="flex items-start gap-2 text-xs">
                  {c.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-label="OK" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500 shrink-0" aria-label="Problem" />
                  )}
                  <span>
                    <span className="font-semibold text-slate-800">{c.label}</span>
                    <span className="block text-[11px] text-slate-500">{c.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
