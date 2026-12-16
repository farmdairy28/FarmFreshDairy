'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  FileText,
  Truck,
  Settings,
  LogOut,
  Menu,
  X,
  Star,
  Plus,
  ExternalLink,
} from 'lucide-react';
import { logoutAdminAction } from '@/app/actions/auth';

const NAV_GROUPS = [
  {
    label: 'Store',
    items: [
      { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { name: 'Orders', href: '/admin/orders', icon: ShoppingBag },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { name: 'Products', href: '/admin/products', icon: Package },
      { name: 'Categories', href: '/admin/categories', icon: Layers },
    ],
  },
  {
    label: 'Content',
    items: [
      { name: 'Reviews', href: '/admin/reviews', icon: Star },
      { name: 'Homepage Content', href: '/admin/content', icon: FileText },
      { name: 'Delivery Areas', href: '/admin/delivery', icon: Truck },
    ],
  },
  {
    label: 'System',
    items: [{ name: 'Settings', href: '/admin/settings', icon: Settings }],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function pageTitle(pathname: string): string {
  if (pathname === '/admin/products/new') return 'New product';
  if (/^\/admin\/products\/[^/]+\/edit$/.test(pathname)) return 'Edit product';
  return ALL_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))?.name || 'Admin';
}

function SidebarContent({ pathname, onNavigate, onLogout }: { pathname: string; onNavigate?: () => void; onLogout: () => void }) {
  return (
    <>
      <div className="h-16 px-5 border-b border-white/10 flex items-center gap-3 shrink-0">
        <div className="relative w-9 h-9 rounded-full bg-white overflow-hidden ring-2 ring-emerald-400/60 shrink-0">
          <Image src="/images/logo.png" alt="" fill sizes="36px" className="object-cover" />
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-white text-sm truncate">Farm Fresh Dairy</div>
          <div className="text-[11px] text-slate-400">Admin panel</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="Admin">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-emerald-400" aria-hidden="true"></span>}
                    <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : ''}`} />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-0.5">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          View website
        </Link>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>
    </>
  );
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close the mobile drawer whenever the page changes
  useEffect(() => setSidebarOpen(false), [pathname]);

  const handleLogout = async () => {
    await logoutAdminAction();
    router.push('/admin/login');
    router.refresh();
  };

  if (pathname === '/admin/login') {
    return <main className="min-h-screen bg-slate-100">{children}</main>;
  }

  const title = pageTitle(pathname);
  const onProducts = pathname.startsWith('/admin/products');

  return (
    // Fixed shell: sidebar and top bar stay put, only the page content scrolls
    <div className="h-screen overflow-hidden bg-slate-50 flex text-slate-800 font-sans">
      <aside className="hidden lg:flex w-60 flex-col bg-slate-900 shrink-0">
        <SidebarContent pathname={pathname} onLogout={handleLogout} />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Open menu">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-semibold text-slate-900 text-base truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2">
            {!onProducts && (
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add product</span>
              </Link>
            )}
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-400 text-xs font-semibold text-slate-700 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View site
            </Link>
          </div>
        </header>

        <main id="admin-main" className="flex-1 px-4 sm:px-6 lg:px-8 py-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 bg-slate-900 flex flex-col h-full z-10">
            <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white" aria-label="Close menu">
              <X className="w-5 h-5" />
            </button>
            <SidebarContent pathname={pathname} onNavigate={() => setSidebarOpen(false)} onLogout={handleLogout} />
          </div>
        </div>
      )}
    </div>
  );
}
