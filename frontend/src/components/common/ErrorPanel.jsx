import React from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';

export default function ErrorPanel({ error, onRetry, onDismiss, retryBlocked, canSubmit }) {
  if (!error) return null;
  return (
    <section className="glass-card rounded-2xl p-5 sm:p-6 border-rose-500/30 space-y-3 text-left">
      <div className="flex justify-between items-start gap-3">
        <div role="alert" className="flex items-start gap-3 min-w-0">
          <AlertCircle aria-hidden="true" className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-2 min-w-0">
            <h2 className="font-semibold text-white">Analysis could not be completed</h2>
            <p className="text-sm text-rose-200 break-words">{error.message}</p>
            <p className="text-sm text-gray-300">{error.guidance}</p>
            {error.retryAt && <p className="text-sm text-amber-300">{retryBlocked
              ? 'Retry is disabled until the server’s requested wait has elapsed.'
              : 'The requested wait has elapsed. You can retry.'}</p>}
            {error.requestId && <p className="text-xs text-gray-400 break-all">Request ID: {error.requestId}</p>}
          </div>
        </div>
        <button type="button" aria-label="Dismiss error" onClick={onDismiss} className="text-gray-400 hover:text-white p-1 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"><X aria-hidden="true" className="w-5 h-5" /></button>
      </div>
      {error.retryable && <button type="button" onClick={onRetry} disabled={!canSubmit || retryBlocked}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-sm font-semibold text-rose-100 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300">
        <RefreshCw aria-hidden="true" className="w-4 h-4" /> Try Again
      </button>}
    </section>
  );
}
