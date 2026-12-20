import React, { useId } from 'react';
import { XCircle, Sparkles } from 'lucide-react';

export default function JobDescriptionInput({ value, onChange, onClear, disabled }) {
  const maxLength = 5000;
  const inputId = useId();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="block text-sm font-semibold text-gray-200">
          Target Job Description <span className="text-gray-400 font-normal">(Optional)</span>
        </label>
        <span id={inputId + '-count'} className="text-xs text-gray-400 font-mono">
          {value.length} / {maxLength}
        </span>
      </div>

      <div className="relative">
        <textarea
          rows={6}
          id={inputId}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          aria-describedby={inputId + '-count ' + inputId + '-help'}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste the job description or required and preferred qualifications."
          className="w-full glass-card glass-input p-4 pr-10 rounded-2xl text-sm text-gray-200 placeholder-gray-500 resize-y transition-all disabled:opacity-60"
        />

        {value && (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="absolute top-3 right-3 text-gray-400 hover:text-rose-400 transition-colors p-1 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"
            title="Clear Text"
            aria-label="Clear Text"
          >
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>

      <div id={inputId + '-help'} className="flex items-center space-x-2 text-xs text-blue-300 bg-blue-500/5 border border-blue-500/10 p-2.5 rounded-xl">
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        <span>Without a job description, resume quality is still assessed. Job match and job-specific keywords are unavailable.</span>
      </div>
    </div>
  );
}
