import React from 'react';
import EvidenceDetails from './EvidenceDetails';

const priorities = [
  ['required', 'Required skills'],
  ['preferred', 'Preferred skills'],
  ['unspecified', 'Skills with unspecified priority']
];
const statuses = {
  matched: ['Matched', 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'],
  missing: ['Missing', 'text-rose-300 bg-rose-500/10 border-rose-500/20'],
  unassessable: ['Unassessed', 'text-amber-300 bg-amber-500/10 border-amber-500/20']
};

export default function RequirementCoverage({ rows }) {
  if (!Array.isArray(rows)) return <p className="text-sm text-gray-400">Skill requirement details unavailable.</p>;
  return (
    <div className="space-y-5">
      {priorities.map(([priority, title]) => {
        const group = rows.filter(row => row.priority === priority);
        return (
          <section key={priority} className="space-y-3">
            <h3 className="text-sm font-semibold text-white">{title} ({group.length})</h3>
            {group.length ? (
              <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {group.map(row => {
                  const [label, color] = statuses[row.status] || ['Unassessed', 'text-gray-300 bg-white/5 border-white/10'];
                  return (
                    <li key={row.term} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-100 break-words">{row.term}</span>
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${color}`}>{label}</span>
                      </div>
                      <EvidenceDetails row={row} />
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-sm text-gray-400">No skill requirements identified in this group.</p>}
          </section>
        );
      })}
    </div>
  );
}
