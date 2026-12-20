import React from 'react';
import { Info } from 'lucide-react';

const extractionMessages = {
  PAGES_WITHOUT_TEXT: 'Some PDF pages contained no extractable text.',
  DOCX_EXTRACTION_WARNING: 'The DOCX parser reported an extraction warning.',
  REPLACEMENT_CHARACTERS: 'Some characters could not be extracted reliably.'
};

export default function AnalysisWarnings({ meta }) {
  if (meta?.schemaVersion !== '2.0') return null;
  const warnings = Array.isArray(meta.warnings) ? meta.warnings : [];
  const extraction = Array.isArray(meta.extractionWarnings) ? meta.extractionWarnings : [];
  return (
    <section aria-label="Analysis limitations" className="glass-card rounded-2xl p-5 sm:p-6 space-y-3">
      <h2 className="text-base font-bold text-white flex items-center gap-2">
        <Info aria-hidden="true" className="w-4 h-4 text-blue-300 shrink-0" /> Analysis summary and limitations
      </h2>
      <div className="text-sm text-gray-300 space-y-2">
        {meta.analysisMode === 'partial' && <p className="text-amber-300 font-medium">Verified local results are shown because external coaching could not be completed.</p>}
        {meta.analysisMode === 'local' && <p>Local analysis completed without external AI coaching.</p>}
        <p>Scores measure recognized resume and job evidence. They do not predict screening or hiring outcomes. Text extraction indicators do not assess visual layout.</p>
        {(warnings.length > 0 || extraction.length > 0) && (
          <ul className="list-disc pl-5 space-y-1.5 text-amber-200">
            {warnings.map(warning => <li key={warning.code}>{warning.message}</li>)}
            {extraction.map(code => <li key={code}>{extractionMessages[code] || 'The document parser reported an extraction limitation.'}</li>)}
          </ul>
        )}
        {meta.scoringVersion && <p className="text-xs text-gray-400">Scoring version {meta.scoringVersion} · Initial evidence-based heuristic rubric</p>}
      </div>
    </section>
  );
}
