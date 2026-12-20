import React from 'react';
import { Target } from 'lucide-react';
import ScoreBreakdown from './ScoreBreakdown';

export default function JobMatchCard({ score, breakdown, meta, versioned }) {
  const available = Number.isInteger(score) && score >= 0 && score <= 100;
  const status = breakdown?.status;
  const comparison = meta?.jobMatching;
  return (
    <section aria-label="Job Match Score" className="glass-card rounded-3xl p-5 sm:p-7 space-y-5 min-w-0">
      <div className="flex items-center gap-2 text-purple-300">
        <Target aria-hidden="true" className="w-5 h-5 shrink-0" />
        <h2 className="text-lg font-bold text-white">Job Match Score</h2>
      </div>
      <div className="space-y-3">
        {available ? (
          <>
            <p className="text-3xl font-extrabold text-white" role="meter" aria-label="Job Match Score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>{score} / 100</p>
            <div aria-hidden="true" className="h-3 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400" style={{ width: `${score}%` }} />
            </div>
          </>
        ) : <p className="text-lg font-semibold text-gray-300">Job match unavailable</p>}
        {!versioned ? <p className="text-sm text-gray-400">A separate job match calculation is unavailable in this legacy result.</p> :
          status === 'absent' || meta?.jobDescriptionProvided === false ? (
            <p className="text-sm text-gray-300">Add a job description to calculate a job match score.</p>
          ) : (
            <>
              {!available && <p className="text-sm text-gray-300">Insufficient assessable job requirements.</p>}
              {breakdown && <p className="text-sm text-gray-300">Assessed {breakdown.assessedCount} of {breakdown.requirementCount} identified requirements.</p>}
              {status === 'partial' && <p className="text-sm text-amber-300">Partial coverage. {breakdown.unassessedCount} identified requirements were unassessed.</p>}
              {comparison && Number.isInteger(comparison.matchedRequirements) && (
                <dl className="grid grid-cols-3 gap-2 text-center text-xs">
                  {[
                    ['Matched', comparison.matchedRequirements],
                    ['Missing', comparison.missingRequirements],
                    ['Unassessed', comparison.unassessedRequirements]
                  ].map(([label, count]) => (
                    <div key={label} className="bg-white/5 border border-white/10 p-2 rounded-lg">
                      <dt className="text-gray-400">{label}</dt>
                      <dd className="text-lg font-semibold text-white">{count}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          )}
        <p className="text-xs text-gray-400">Based on assessable requirements in the supplied job description.</p>
      </div>
      {versioned && <ScoreBreakdown breakdown={breakdown} label="View job match calculation" />}
    </section>
  );
}
