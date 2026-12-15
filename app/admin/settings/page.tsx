import React from 'react';
import { CheckCircle2, KeyRound, Store, UserCog, XCircle } from 'lucide-react';
import { BUSINESS } from '@/lib/seo/site';
import { getAdminEmails } from '@/lib/auth/admin-auth';
import { getAdminIdentity } from '@/lib/auth/require-admin';
import { getSystemStatusAction } from '@/app/actions/admin-data';

export const dynamic = 'force-dynamic';

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-4 py-2.5 text-xs">
      <dt className="font-semibold text-slate-500 uppercase">{label}</dt>
      <dd className="col-span-2 text-slate-900 font-medium break-words">{value}</dd>
    </div>
  );
}

export default async function AdminSettingsPage() {
  const [admin, status] = await Promise.all([getAdminIdentity(), getSystemStatusAction()]);
  const checks = status.success ? status.data : [];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings &amp; System Status</h2>
        <p className="text-xs text-slate-500 font-mono">Store details, admin access and configuration health</p>
      </div>

      {/* Business details */}
      <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <Store className="w-4 h-4 text-emerald-600" /> Store details
        </h3>
        <dl className="divide-y divide-slate-100">
          <Row label="Business name" value={BUSINESS.name} />
          <Row label="Phone" value={BUSINESS.phoneDisplay} />
          <Row label="Email" value={BUSINESS.email} />
          <Row label="Address" value={`${BUSINESS.streetAddress}, ${BUSINESS.locality}`} />
          <Row label="Free delivery" value={BUSINESS.freeDeliveryZones.join(', ')} />
          <Row label="Delivery slots" value={`Morning ${BUSINESS.deliverySlots.morning} · Evening ${BUSINESS.deliverySlots.evening}`} />
          <Row label="Payment" value={BUSINESS.paymentAccepted} />
        </dl>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          These details feed the footer, contact page, Google structured data and FAQs, so they are kept in one place in the
          code (<code className="font-mono">lib/seo/site.ts</code> and <code className="font-mono">lib/constants.ts</code>). Ask your developer
          to change them; editing them here would put the website and your Google listing out of sync.
        </p>
      </section>

      {/* Admin access */}
      <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <UserCog className="w-4 h-4 text-emerald-600" /> Admin access
        </h3>
        <dl className="divide-y divide-slate-100">
          <Row label="Signed in as" value={admin?.email || 'Unknown'} />
          <Row
            label="Sign-in method"
            value={admin?.method === 'password' ? 'Backup password (ADMIN_PASSWORD)' : 'Supabase Auth account'}
          />
          <Row label="Admin emails" value={getAdminEmails().join(', ')} />
        </dl>
        <p className="text-[11px] text-slate-500 leading-relaxed flex gap-1.5">
          <KeyRound className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
          To add an admin, add their email to <code className="font-mono">ADMIN_EMAILS</code> in your hosting environment and create
          their account in Supabase → Authentication. To change a password, use Supabase → Authentication → Users.
        </p>
      </section>

      {/* System status */}
      <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-base">System status</h3>
        {!status.success ? (
          <p className="text-xs text-red-700">{status.error}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {checks.map((c) => (
              <li key={c.label} className="py-2.5 flex items-start gap-2.5 text-xs">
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
        )}
      </section>
    </div>
  );
}
