import React from 'react';
import { ChevronDown } from 'lucide-react';

const labels = {
  completeness: 'Section completeness',
  backgroundEvidence: 'Background evidence',
  achievementSpecificity: 'Achievement specificity',
  skillPresentation: 'Skills presentation',
  structuralReadability: 'Structural readability',
  parsingCompatibility: 'Parsing compatibility',
  requiredSkills: 'Required skill coverage',
  experienceRelevance: 'Experience and responsibilities',
  preferredSkills: 'Preferred skill coverage',
  qualifications: 'Qualification alignment',
  domainTerminology: 'Domain and role terminology',
  contextualEvidence: 'Contextual evidence',
  keywordCoverage: 'Distinct job skill coverage'
};

const displayNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, useGrouping: false });
const labelFor = key => Object.hasOwn(labels, key) ? labels[key] : key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, letter => letter.toUpperCase());

export default function ScoreBreakdown({ breakdown, label = 'View calculation' }) {
  if (!Array.isArray(breakdown?.categories)) {
    return <p className="text-xs text-gray-400">Calculation details unavailable.</p>;
  }
  if (!breakdown.categories.length) return <p className="text-xs text-gray-400">No assessable categories for this calculation.</p>;
  return (
    <details className="calculation-details rounded-xl border border-white/10 bg-white/[0.03]">
      <summary className="flex items-center justify-between gap-2 cursor-pointer px-4 py-3 text-sm font-semibold text-blue-300">
        <span>{label}</span>
        <ChevronDown aria-hidden="true" className="w-4 h-4 shrink-0 transition-transform" />
      </summary>
      <div className="px-4 pb-4 space-y-4 border-t border-white/10 pt-4">
        <p className="text-xs text-gray-300 leading-relaxed">
          Applicable weight: <strong className="text-white">{breakdown.applicableWeight}</strong>. Each category uses its numerator divided by its denominator, multiplied by 100.
          The total is the weighted mean of assessed categories, rounded once. Unavailable categories are excluded.
        </p>
        <ul className="divide-y divide-white/10">
          {breakdown.categories.map(category => (
            <li key={category.key} className="py-3 first:pt-0 last:pb-0 space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="text-sm font-semibold text-gray-100">{labelFor(category.key)}</h3>
                <span className="text-sm font-mono text-blue-200">
                  {category.score === null ? 'Unavailable' : `${displayNumber.format(category.score)}%`}
                </span>
              </div>
              <p className="text-xs text-gray-300">
                Calculation: {category.numerator} / {category.denominator} · Weight {category.weight}
                {category.score === null && ' · Excluded from the total'}
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">{category.explanation}</p>
              <p className="text-xs text-gray-400">
                {category.evidenceCount} resume evidence references · {category.requirementCount} linked job requirements
              </p>
            </li>
          ))}
        </ul>
        <p className="text-xs text-gray-400">Category percentages are displayed to two decimal places when needed. The total uses the original calculation values.</p>
      </div>
    </details>
  );
}
