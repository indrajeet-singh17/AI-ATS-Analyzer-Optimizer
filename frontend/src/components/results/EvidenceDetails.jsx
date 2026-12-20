import React from 'react';
import { ChevronDown } from 'lucide-react';

const strengthLabels = {
  none: 'No supporting evidence identified',
  mention: 'Skill mention',
  contextual: 'Action-context evidence',
  'documented-duration': 'Documented duration'
};

export default function EvidenceDetails({ row }) {
  return (
    <details className="calculation-details rounded-lg border border-white/10 bg-white/[0.03]">
      <summary className="flex items-center justify-between gap-2 cursor-pointer px-3 py-2 text-xs font-semibold text-blue-300">
        <span>Evidence for {row.term}</span><ChevronDown aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
      </summary>
      <dl className="grid gap-2 border-t border-white/10 px-3 py-3 text-xs text-gray-300">
        <div><dt className="text-gray-400">Evidence strength</dt><dd>{strengthLabels[row.evidenceStrength] || 'Unavailable'}</dd></div>
        <div><dt className="text-gray-400">Resume references</dt><dd>{Number.isInteger(row.resumeEvidenceCount) ? row.resumeEvidenceCount : 'Unavailable'}</dd></div>
        <div><dt className="text-gray-400">Job description references</dt><dd>{Number.isInteger(row.jobEvidenceCount) ? row.jobEvidenceCount : 'Unavailable'}</dd></div>
        <div>
          <dt className="text-gray-400">Resume sections</dt>
          <dd className="capitalize">{Array.isArray(row.resumeSections) && row.resumeSections.length ? row.resumeSections.join(', ') : 'No sections identified'}</dd>
        </div>
      </dl>
    </details>
  );
}
