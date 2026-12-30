'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { getSpinStatusAction } from '@/app/actions/spin';
import { DeviceSignals, getDeviceSignals } from '@/lib/spin/device';

/** Remembers on this device that the welcome wheel was already offered (it is shown only once). */
export const SPIN_SEEN_KEY = 'ffd_spin_seen_v1';
const OPEN_DELAY_MS = 3000;

// The wheel itself is only downloaded for visitors who will actually see it.
const SpinWinModal = dynamic(() => import('./SpinWinModal'), { ssr: false });

/**
 * First-visit "Spin & Win" offer. Opens once per device, a few seconds after the visitor arrives,
 * and never on checkout pages. The local flag only avoids asking the server again; the server
 * records every spin by device and network, so clearing this browser's data or editing it
 * cannot produce another spin or a different prize.
 */
export function SpinWinGate() {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [retry, setRetry] = useState(false);
  const [device, setDevice] = useState<DeviceSignals | null>(null);

  useEffect(() => {
    if (pathname.startsWith('/checkout')) return;
    try {
      if (localStorage.getItem(SPIN_SEEN_KEY)) return;
    } catch {
      return; // storage blocked: do not risk showing it on every page
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        const signals = await getDeviceSignals();
        const status = await getSpinStatusAction(signals);
        if (cancelled) return;
        if (status === 'done') {
          localStorage.setItem(SPIN_SEEN_KEY, '1');
          return;
        }
        // 'off' (not set up / server problem) or 'limited' (network limit): ask again on a later visit.
        if (status !== 'new' && status !== 'retry') return;
        // Mark as offered as soon as it opens: closing it counts as the one chance.
        localStorage.setItem(SPIN_SEEN_KEY, '1');
        setRetry(status === 'retry');
        setDevice(signals);
        setOpen(true);
      } catch {
        // offline or server error: try again on a later visit
      }
    }, OPEN_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // Run once per page load, not on every client navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open || !device) return null;
  return <SpinWinModal startWithRetry={retry} device={device} onClose={() => setOpen(false)} />;
}
