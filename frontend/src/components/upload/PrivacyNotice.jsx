import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function PrivacyNotice({ mode, onChange, disabled }) {
  return (
    <fieldset disabled={disabled} className="glass-card p-6 rounded-2xl border border-white/10 mb-8 space-y-4">
      <legend className="px-2 text-sm font-semibold text-gray-200 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-400" /> Processing preference
      </legend>
      <p className="text-sm text-gray-300">
        Your document and job description are sent to our server for parsing and scoring.
        Choose whether to allow additional external AI coaching.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="flex gap-3 items-start p-4 rounded-xl border border-white/10 bg-white/5 cursor-pointer">
          <input type="radio" name="analysisMode" value="local" checked={mode === 'local'}
            onChange={() => onChange('local')} className="mt-1 accent-blue-500" />
          <span>
            <span className="block font-semibold text-white">Local-only analysis</span>
            <span className="block text-sm text-gray-400 mt-1">Server-calculated resume quality, job match and keyword findings. No external AI requests.</span>
          </span>
        </label>
        <label className="flex gap-3 items-start p-4 rounded-xl border border-white/10 bg-white/5 cursor-pointer">
          <input type="radio" name="analysisMode" value="ai_assisted" checked={mode === 'ai_assisted'}
            onChange={() => onChange('ai_assisted')} className="mt-1 accent-blue-500" />
          <span>
            <span className="block font-semibold text-white">Allow external AI coaching</span>
            <span className="block text-sm text-gray-400 mt-1">Optional feedback and verified rewrites using OpenRouter and its model providers.</span>
          </span>
        </label>
      </div>
      <p className="text-sm text-gray-400">
        {mode === 'local' ? 'External AI is disabled for this analysis.' :
          'External AI is permitted for this analysis. Text and source excerpts may be sent to OpenRouter and a model provider if available.'}
        {' '}We attempt to remove contact details, but sensitive information may remain.
        Provider retention practices vary. <Link to="/privacy" className="text-blue-300 underline">Privacy and data processing</Link>.
      </p>
    </fieldset>
  );
}
