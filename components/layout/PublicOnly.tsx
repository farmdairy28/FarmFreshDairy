'use client';

import { usePathname } from 'next/navigation';

/**
 * Renders the storefront chrome (header, footer, cart, contact widget, scroll effects) everywhere
 * except the admin panel, which has its own layout.
 */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return null;
  return <>{children}</>;
}
