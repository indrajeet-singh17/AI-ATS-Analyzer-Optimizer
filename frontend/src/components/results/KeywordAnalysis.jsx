import React from 'react';
import { CheckCircle2, AlertTriangle, PlusCircle, KeyRound } from 'lucide-react';
import RequirementCoverage from './RequirementCoverage';
import UnavailableSection from './UnavailableSection';

export default function KeywordAnalysis({ matched, missing, recommended, comparison, versioned, evidence, jobDescriptionProvided }) {
  if (versioned) {
    if (!jobDescriptionProvided) return <UnavailableSection title="Job requirement evidence">Job-specific keyword analysis requires a job description.</UnavailableSection>;

    return (
      <section className="glass-card rounded-3xl p-5 sm:p-7 space-y-5">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <KeyRound aria-hidden="true" className="w-5 h-5 text-purple-400 shrink-0" /> Job requirement evidence
        </h2>
        <p className="text-sm text-gray-300">Distinct skill requirements grouped by priority. Missing means matching resume evidence was not found. Unassessed requirements could not be compared reliably. Mentions alone do not establish proficiency.</p>
        {comparison?.skillStatus === 'insufficient' && <p className="text-sm text-gray-400">Keyword comparison unavailable. The job description has no reliably assessable skill requirements.</p>}
        {comparison?.unassessedRequirements > 0 && <p className="text-sm text-amber-300">{comparison.unassessedRequirements} requirements could not be reliably assessed.</p>}
        {comparison?.repetitionWarning && <p className="text-xs text-amber-300">Repeated skill mentions detected. Repetition does not increase keyword coverage.</p>}
        <RequirementCoverage rows={evidence} />
      </section>
    );
  }
  if (comparison?.skillStatus === 'insufficient') {
    return (
      <div className="glass-card p-6 space-y-2 text-gray-400">
        <p>Keyword comparison unavailable. The job description has no reliably assessable skill requirements.</p>
        {comparison.repetitionWarning && <p className="text-xs text-amber-400">Repeated skill mentions detected. Repetition does not increase keyword coverage.</p>}
      </div>
    );
  }
  if (!Array.isArray(matched) || !Array.isArray(missing)) {
    return <p className="glass-card p-6 text-gray-400">Keyword analysis unavailable</p>;
  }
  return (
    <div className="glass-card p-6 sm:p-8 rounded-3xl border border-white/10 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-purple-400" />
          <span>{comparison?.skillStatus === 'absent' ? 'General AI keyword guidance' : 'Keyword Match & Density Analysis'}</span>
        </h3>
        <span className="text-xs text-gray-400 font-mono">
          {matched.length} Matched • {missing.length} Missing
        </span>
      </div>

      <div className="space-y-6">
        {comparison?.skillStatus === 'absent' && matched.length === 0 && missing.length === 0 && (
          <p className="text-xs text-gray-400">Job-specific keyword findings require a job description.</p>
        )}
        {comparison?.skillStatus === 'available' && (
          <p className="text-xs text-gray-400">Unique job-description skill mentions. A missing keyword means it was not found in the resume. Mentions alone do not confirm proficiency.</p>
        )}
        {comparison?.unassessedRequirements > 0 && (
          <p className="text-xs text-gray-400">{comparison.unassessedRequirements} requirements could not be reliably assessed.</p>
        )}
        {comparison?.repetitionWarning && (
          <p className="text-xs text-amber-400">Repeated skill mentions detected. Repetition does not increase keyword coverage.</p>
        )}
        {/* Matched Keywords */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Matched Keywords ({matched.length})</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {matched.length > 0 ? (
              matched.map((kw, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  {kw}
                </span>
              ))
            ) : (
              <p className="text-xs text-gray-500 italic">No matched keywords detected.</p>
            )}
          </div>
        </div>

        {/* Missing Keywords */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>Missing Keywords ({missing.length})</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {missing.length > 0 ? (
              missing.map((kw, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3 h-3 text-rose-400" />
                  {kw}
                </span>
              ))
            ) : (
              <p className="text-xs text-gray-400">No missing keywords reported.</p>
            )}
          </div>
        </div>

        {/* Recommended Keywords */}
        {Array.isArray(recommended) && recommended.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" />
              <span>Recommended Industry Terms ({recommended.length})</span>
            </h4>
            <div className="flex flex-wrap gap-2">
              {recommended.map((kw, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 flex items-center gap-1.5"
                >
                  <PlusCircle className="w-3 h-3 text-cyan-400" />
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
