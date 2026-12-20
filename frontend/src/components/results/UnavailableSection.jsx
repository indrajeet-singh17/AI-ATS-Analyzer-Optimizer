import React from 'react';
import { Info } from 'lucide-react';

export default function UnavailableSection({ title, children }) {
  return (
    <section className="glass-card rounded-2xl p-5 sm:p-6 space-y-2">
      {title && <h2 className="text-lg font-semibold text-white">{title}</h2>}
      <div className="flex items-start gap-2 text-sm text-gray-400 leading-relaxed">
        <Info aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
