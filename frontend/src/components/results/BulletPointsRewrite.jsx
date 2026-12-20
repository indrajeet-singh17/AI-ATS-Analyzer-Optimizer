import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Copy, Check } from 'lucide-react';
import UnavailableSection from './UnavailableSection';

export default function BulletPointsRewrite({ bulletPoints = [] }) {
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [copyError, setCopyError] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const verified = Array.isArray(bulletPoints) ? bulletPoints.filter(item =>
    item?.verificationStatus === 'verified' && typeof item.sourceId === 'string' && /^line-\d{1,4}$/.test(item.sourceId) &&
    typeof item.original === 'string' && item.original.trim() &&
    typeof item.improved === 'string' && item.improved.trim() &&
    Array.isArray(item.metricSuggestions) && item.metricSuggestions.every(question => typeof question === 'string')) : [];

  const handleCopy = async (item, index) => {
    if (!verified.includes(item)) return;
    try {
      await navigator.clipboard.writeText(item.improved);
    } catch {
      clearTimeout(timer.current);
      setCopiedIndex(null);
      setCopyError(index);
      return;
    }
    setCopyError(null);
    setCopiedIndex(index);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopiedIndex(null), 2500);
  };

  if (!verified.length) return <UnavailableSection title="Verified bullet rewrites">No source-verified rewrites were available.</UnavailableSection>;

  return (
    <div className="glass-card p-6 sm:p-8 rounded-3xl border border-white/10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-400" />
          <span>AI-Rewritten Experience Bullet Points</span>
        </h3>
        <span className="text-xs text-gray-400 font-mono">Source-verified rewrites</span>
      </div>

      <div className="space-y-4">
        {verified.map((item, idx) => (
          <div
            key={idx}
            className="glass-card p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4 hover:border-blue-500/30 transition-all"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Original */}
              <div className="space-y-1.5 p-3.5 rounded-xl bg-rose-500/5 border border-rose-500/10">
                <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">Original Bullet</span>
                <p className="text-sm text-gray-300 leading-relaxed break-words">{item.original}</p>
              </div>

              {/* Improved */}
              <div className="space-y-1.5 p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/10 relative group">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    Verified Rewrite
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item, idx)}
                    className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 transition-colors"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-white font-medium leading-relaxed break-words">{item.improved}</p>
                {copyError === idx && <p role="alert" className="text-xs text-amber-300">Could not copy. Select the verified rewrite to copy it manually.</p>}
                {copiedIndex === idx && <span role="status" className="sr-only">Verified rewrite copied</span>}
              </div>
            </div>
            {Array.isArray(item.metricSuggestions) && item.metricSuggestions.length > 0 && (
              <div className="text-sm text-gray-300 space-y-1">
                <p className="font-semibold">Optional questions for genuine metrics</p>
                <ul className="list-disc pl-5">
                  {item.metricSuggestions.map((question, index) => <li key={index}>{question}</li>)}
                </ul>
              </div>
            )}
            <p className="text-xs text-gray-400">Check that the wording accurately reflects your own work before using it.</p>
          </div>
        ))}
      </div>
    </div>
  );
}
