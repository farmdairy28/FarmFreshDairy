'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export type Notice = { type: 'success' | 'error'; message: string } | null;

/** Success/error banner state. Success messages auto-dismiss; errors stay until closed. */
export function useNotice() {
  const [notice, setNotice] = useState<Notice>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const show = useCallback((type: 'success' | 'error', message: string) => {
    clearTimeout(timer.current);
    setNotice({ type, message });
    if (type === 'success') timer.current = setTimeout(() => setNotice(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    notice,
    success: (message: string) => show('success', message),
    error: (message: string) => show('error', message),
    clear: () => setNotice(null),
  };
}

export function AdminNotice({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  if (!notice) return null;
  const isError = notice.type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`p-3.5 rounded-xl border text-xs font-semibold flex items-start gap-2.5 ${
        isError ? 'bg-red-50 border-red-200 text-red-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
      }`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-px ${isError ? 'text-red-600' : 'text-emerald-600'}`} aria-hidden="true" />
      <span className="flex-1">{notice.message}</span>
      <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100" aria-label="Dismiss message">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
