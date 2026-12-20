import React from 'react';
import { CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';

export default function AnalysisStatus({ mode, hasQualityScore }) {
  const status = mode === 'partial' ? ['Partial analysis', 'AI coaching unavailable', AlertCircle, 'text-amber-300 bg-amber-500/10 border-amber-500/25'] :
    mode === 'local' ? ['Local analysis complete', 'External AI not requested', ShieldCheck, 'text-blue-300 bg-blue-500/10 border-blue-500/25'] :
    mode === 'complete' ? ['Analysis Complete', 'AI coaching available', CheckCircle2, 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25'] :
    hasQualityScore ? ['Analysis Complete', 'Legacy result', CheckCircle2, 'text-gray-300 bg-white/5 border-white/10'] :
    ['Analysis incomplete', 'Legacy result', AlertCircle, 'text-gray-300 bg-white/5 border-white/10'];
  const [label, detail, Icon, styles] = status;
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${styles}`}>
      <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
      <div className="space-y-0.5">
        <p className="font-semibold">{label}</p>
        <p className="text-gray-300">{detail}</p>
      </div>
    </div>
  );
}
