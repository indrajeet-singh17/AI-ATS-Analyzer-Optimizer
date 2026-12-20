import React from 'react';
import { Info, X } from 'lucide-react';

export default function Toast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="glass-card rounded-2xl p-4 flex items-start justify-between gap-3 text-left border-blue-500/20">
      <div role="status" className="flex items-start gap-2 text-sm text-gray-200">
        <Info aria-hidden="true" className="w-4 h-4 shrink-0 text-blue-300 mt-0.5" />
        <p>{message}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss notice" className="p-1 text-gray-400 hover:text-white shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300">
        <X aria-hidden="true" className="w-4 h-4" />
      </button>
    </div>
  );
}
