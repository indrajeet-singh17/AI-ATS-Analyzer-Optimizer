import React from 'react';
import { FileCheck2 } from 'lucide-react';
import ScoreBreakdown from './ScoreBreakdown';

export default function ResumeQualityCard({ score, breakdown, versioned }) {
  const available = Number.isInteger(score) && score >= 0 && score <= 100;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <section aria-label="Resume Quality Score" className="glass-card rounded-3xl p-5 sm:p-7 space-y-5 min-w-0">
      <div className="flex items-center gap-2 text-blue-300">
        <FileCheck2 aria-hidden="true" className="w-5 h-5 shrink-0" />
        <h2 className="text-lg font-bold text-white">Resume Quality Score</h2>
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-5 min-w-0">
        <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
          {available && (
            <svg aria-hidden="true" className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r={radius} stroke="currentColor" className="text-white/10" strokeWidth="10" fill="none" />
              {score > 0 && <circle cx="60" cy="60" r={radius} stroke="currentColor" className="text-blue-400"
                strokeWidth="10" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - score / 100)}
                strokeLinecap="round" fill="none" />}
            </svg>
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center"
            {...(available ? { role: 'meter', 'aria-label': 'Resume Quality Score', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': score } : {})}>
            <span className="text-4xl font-extrabold text-white">{available ? score : '—'}</span>
            {available && <span className="text-xs text-gray-400">/ 100</span>}
          </div>
        </div>
        <div className="text-center sm:text-left space-y-2 min-w-0">
          {!available && <p className="font-semibold text-gray-200">Resume quality score unavailable</p>}
          <p className="text-sm text-gray-300">Measures documented resume evidence, completeness and readability.</p>
          <p className="text-xs text-gray-400">Independent of the target job description.</p>
        </div>
      </div>
      {versioned && <ScoreBreakdown breakdown={breakdown} label="View resume quality calculation" />}
      {!versioned && <p className="text-xs text-gray-400">Legacy result · detailed calculation unavailable.</p>}
    </section>
  );
}
