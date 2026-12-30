'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Gift, X } from 'lucide-react';
import { spinWheelAction } from '@/app/actions/spin';
import type { DeviceSignals } from '@/lib/spin/device';
import { SEGMENT_ANGLE, SpinResult, WHEEL } from '@/lib/spin/prizes';

const SIZE = 200;
const C = SIZE / 2;
const R = 96;

function point(angleDeg: number, radius: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: C + radius * Math.sin(a), y: C - radius * Math.cos(a) };
}

function segmentPath(index: number) {
  const start = point(index * SEGMENT_ANGLE - SEGMENT_ANGLE / 2, R);
  const end = point(index * SEGMENT_ANGLE + SEGMENT_ANGLE / 2, R);
  return `M ${C} ${C} L ${start.x} ${start.y} A ${R} ${R} 0 0 1 ${end.x} ${end.y} Z`;
}

function Wheel({ rotation, durationMs }: { rotation: number; durationMs: number }) {
  return (
    <div className="relative mx-auto w-[min(78vw,300px)] aspect-square">
      {/* Pointer */}
      <svg viewBox="0 0 24 20" className="absolute left-1/2 -top-2 z-10 w-7 -translate-x-1/2 drop-shadow" aria-hidden="true">
        <path d="M2 0 H22 L12 19 Z" fill="#14532D" />
      </svg>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="h-full w-full drop-shadow-xl"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: durationMs ? `transform ${durationMs}ms cubic-bezier(0.15, 0.85, 0.12, 1)` : 'none',
        }}
        role="img"
        aria-label={`Prize wheel: ${WHEEL.map((p) => p.label).join(', ')}`}
      >
        <circle cx={C} cy={C} r={R + 3} fill="#FFFFFF" />
        {WHEEL.map((prize, i) => (
          <g key={prize.id}>
            <path d={segmentPath(i)} fill={prize.color} stroke="#FFFFFF" strokeWidth="1.5" />
            <g transform={`rotate(${i * SEGMENT_ANGLE} ${C} ${C})`}>
              <text
                x={C}
                y={C - R * 0.56}
                transform={`rotate(-90 ${C} ${C - R * 0.56})`}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                fontSize="8.6"
                fontWeight="700"
                letterSpacing="0.3"
                style={{ fontFamily: 'Inter, Roboto, Arial, sans-serif' }}
              >
                {prize.label}
              </text>
            </g>
          </g>
        ))}
        <circle cx={C} cy={C} r="15" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
      </svg>
    </div>
  );
}

export default function SpinWinModal({
  startWithRetry,
  device,
  onClose,
}: {
  startWithRetry: boolean;
  device: DeviceSignals;
  onClose: () => void;
}) {
  const [rotation, setRotation] = useState(0);
  const [duration, setDuration] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [canSpin, setCanSpin] = useState(true);
  const [error, setError] = useState('');
  const spinButton = useRef<HTMLButtonElement>(null);
  const rotationRef = useRef(0);

  useEffect(() => {
    spinButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !spinning) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, spinning]);

  const spin = async () => {
    if (spinning || !canSpin) return;
    setError('');
    setSpinning(true);
    const res = await spinWheelAction(device).catch(() => null);
    if (!res || !res.success) {
      setSpinning(false);
      setError(res && !res.success ? res.error : 'Could not spin right now. Please try again.');
      return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ms = reduceMotion ? 1200 : 4600;
    // Land the chosen segment under the pointer, a little off-centre so it looks natural.
    const jitter = (Math.random() - 0.5) * (SEGMENT_ANGLE * 0.6);
    const current = rotationRef.current;
    const targetMod = (360 - res.result.index * SEGMENT_ANGLE + jitter + 360) % 360;
    const delta = (targetMod - (current % 360) + 360) % 360;
    const next = current + (reduceMotion ? 2 : 6) * 360 + delta;
    rotationRef.current = next;
    setDuration(ms);
    setRotation(next);

    window.setTimeout(() => {
      setSpinning(false);
      setResult(res.result);
      setCanSpin(res.result.canSpinAgain);
    }, ms + 150);
  };

  const won = result && result.prize.kind !== 'none';
  const lost = result && result.prize.kind === 'none' && !result.canSpinAgain;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/55" onClick={() => !spinning && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="spin-title"
        className="relative w-full max-w-sm rounded-3xl bg-[#FFFBEF] shadow-2xl border border-amber-100 px-5 pt-6 pb-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          disabled={spinning}
          className="absolute right-3 top-3 p-1.5 rounded-full text-slate-500 hover:bg-black/5 disabled:opacity-40"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
          <Gift className="w-3.5 h-3.5" /> Welcome gift
        </div>
        <h2 id="spin-title" className="mt-2 font-serif text-2xl font-bold text-slate-900">
          Spin &amp; Win
        </h2>
        <p className="mt-1 mb-5 text-sm text-slate-600">
          {startWithRetry && !result ? 'You have one more spin waiting!' : 'One free spin for new visitors. Good luck!'}
        </p>

        <Wheel rotation={rotation} durationMs={duration} />

        <div className="mt-6 min-h-[112px]" aria-live="polite">
          {!result || result.canSpinAgain ? (
            <>
              {result?.canSpinAgain && (
                <p className="mb-3 text-sm font-semibold text-slate-700">So close! You get one more spin.</p>
              )}
              <button
                ref={spinButton}
                onClick={spin}
                disabled={spinning}
                className="inline-flex min-w-[170px] items-center justify-center rounded-full bg-[#2E7D32] px-10 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-[#256628] active:scale-95 disabled:opacity-70"
              >
                {spinning ? 'Spinning…' : result?.canSpinAgain ? 'SPIN AGAIN' : 'SPIN'}
              </button>
              {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            </>
          ) : won ? (
            <div className="animate-badge-pop">
              <p className="text-xl font-bold text-slate-900">You won: {result.prize.label}</p>
              <p className="mt-1.5 text-sm text-slate-600">
                It is applied automatically at checkout on your next order. One reward per phone number, valid for 30 days.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Link
                  href="/products"
                  onClick={onClose}
                  className="rounded-full bg-[#2E7D32] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#256628]"
                >
                  Shop now
                </Link>
                <button onClick={onClose} className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white">
                  Later
                </button>
              </div>
            </div>
          ) : lost ? (
            <div>
              <p className="text-xl font-bold text-slate-900">Better luck next time!</p>
              <p className="mt-1.5 text-sm text-slate-600">Thanks for playing. Fresh milk is still just a tap away.</p>
              <button onClick={onClose} className="mt-4 rounded-full border border-slate-300 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white">
                Continue shopping
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
