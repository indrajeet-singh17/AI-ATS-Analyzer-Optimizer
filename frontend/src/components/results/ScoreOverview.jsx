import React from 'react';
import { Briefcase, FileText } from 'lucide-react';

export default function ScoreOverview({ role, summary }) {
  const roleAvailable = typeof role === 'string' && role.trim();
  const summaryAvailable = typeof summary === 'string' && summary.trim();
  return (
    <section className="glass-card p-5 sm:p-7 rounded-2xl space-y-4 min-w-0">
      <h2 className="font-bold text-lg text-white">Resume overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        <div className="space-y-1 min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-blue-300">
            <Briefcase aria-hidden="true" className="w-4 h-4 shrink-0" /> Documented role
          </p>
          <p className="text-xl font-bold text-white break-words">{roleAvailable || 'Role unavailable'}</p>
        </div>
        <div className="space-y-1 min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-purple-300">
            <FileText aria-hidden="true" className="w-4 h-4 shrink-0" /> Resume summary
          </p>
          <p className="text-sm leading-relaxed text-gray-300 whitespace-pre-line break-words">{summaryAvailable || 'Summary unavailable'}</p>
        </div>
      </div>
    </section>
  );
}
