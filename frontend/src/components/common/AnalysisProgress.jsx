import React from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import Loader from './Loader';
import Toast from './Toast';

const messages = {
  preparing: ['Preparing upload', 'Preparing the selected document and analysis request.'],
  uploading: ['Uploading document', 'Waiting for the browser to confirm the transfer. Upload completion may be unavailable on some connections.'],
  processing: ['Processing analysis', 'The browser reports that the document was sent. Waiting for the server response.'],
  completed: ['Analysis completed', 'The validated result is ready.'],
  partial: ['Partial analysis available', 'Verified results are ready with a notice explaining the unavailable coaching.']
};

export default function AnalysisProgress({ status, analysisMode, onCancel, onDismiss }) {
  if (status === 'cancelled') {
    return <Toast message="Analysis cancelled. Your file and inputs are available to edit or submit again." onClose={onDismiss} />;
  }
  if (!Object.hasOwn(messages, status)) return null;
  const pending = ['preparing', 'uploading', 'processing'].includes(status);
  const [title, message] = messages[status];

  return (
    <section className="glass-card rounded-2xl border-blue-500/25 p-5 sm:p-6 space-y-4 text-left">
      <div className="flex items-start gap-3" role="status" aria-live="polite" aria-atomic="true">
        {pending ? <Loader /> : <CheckCircle2 aria-hidden="true" className="w-6 h-6 shrink-0 text-emerald-400" />}
        <div className="min-w-0 space-y-1">
          <h2 className="font-semibold text-white">{title}</h2>
          <p className="text-sm text-gray-300">{message}</p>
          {pending && <p className="text-xs text-gray-400">{analysisMode === 'local' ? 'External AI disabled' : 'External AI coaching permitted'}</p>}
        </div>
      </div>
      {pending && <button type="button" onClick={onCancel}
        className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-gray-100 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300">
        <X aria-hidden="true" className="w-4 h-4" /> Cancel Analysis
      </button>}
    </section>
  );
}
