import React from 'react';
import { Code, FolderGit2, Briefcase, GraduationCap, KeyRound, LayoutTemplate } from 'lucide-react';
import ScoreBreakdown from './ScoreBreakdown';

const categoryConfig = [
  { key: 'skills', label: 'Skill Presentation', icon: Code, color: 'from-blue-500 to-indigo-500' },
  { key: 'projects', label: 'Project Evidence', icon: FolderGit2, color: 'from-purple-500 to-pink-500' },
  { key: 'experience', label: 'Work Experience', icon: Briefcase, color: 'from-emerald-500 to-teal-500' },
  { key: 'education', label: 'Education Evidence', icon: GraduationCap, color: 'from-cyan-500 to-blue-500' },
  { key: 'keywords', label: 'Job Skill Coverage', icon: KeyRound, color: 'from-amber-500 to-orange-500' },
  { key: 'formatting', label: 'Text Extraction Compatibility', icon: LayoutTemplate, color: 'from-rose-500 to-red-500' }
];

export default function SectionScores({ scores = {}, breakdowns }) {
  return (
    <div className="glass-card p-6 sm:p-8 rounded-3xl border border-white/10 space-y-6">
      <div className="space-y-2">
        <h2 className="text-lg font-bold text-white tracking-tight">Section Evidence</h2>
        <p className="text-sm text-gray-400">Calculated indicators for individual sections. These indicators are distinct from the weighted scores.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
        {categoryConfig.map((item) => {
          const val = scores?.[item.key];
          const available = Number.isInteger(val) && val >= 0 && val <= 100;
          const Icon = item.icon;

          return (
            <div key={item.key} className="rounded-xl p-4 border border-white/10 bg-white/[0.03] space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-gray-200 flex items-center gap-2">
                  <Icon aria-hidden="true" className="w-4 h-4 text-blue-400 shrink-0" />
                  {item.label}
                </span>
                <span className="font-mono font-bold text-white bg-white/5 px-2 py-0.5 rounded border border-white/10 text-xs">
                  {available ? val + '%' : 'Unavailable'}
                </span>
              </div>

              {/* Progress Bar */}
              {available && <div role="meter" aria-label={item.label} aria-valuenow={val} aria-valuemin={0} aria-valuemax={100} className="w-full h-3 rounded-full bg-white/5 overflow-hidden p-0.5 border border-white/5">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-1000 ease-out`}
                  style={{ width: `${val}%` }}
                />
              </div>}
              {breakdowns && <ScoreBreakdown breakdown={breakdowns[item.key]} label={`View ${item.label.toLowerCase()} calculation`} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
