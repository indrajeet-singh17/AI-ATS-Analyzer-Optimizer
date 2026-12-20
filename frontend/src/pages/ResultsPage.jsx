import React from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import ScoreOverview from '../components/results/ScoreOverview';
import SectionScores from '../components/results/SectionScores';
import KeywordAnalysis from '../components/results/KeywordAnalysis';
import StrengthsWeaknesses from '../components/results/StrengthsWeaknesses';
import SuggestionsList from '../components/results/SuggestionsList';
import BulletPointsRewrite from '../components/results/BulletPointsRewrite';
import FinalRecommendation from '../components/results/FinalRecommendation';
import { ArrowLeft } from 'lucide-react';

export default function ResultsPage({ analysisResult }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Extract analysis data from route state or props
  const data = location.state?.data || analysisResult;

  // If no session analysis exists, redirect user back to /upload (PRD Section 18)
  if (!data) {
    return <Navigate to="/upload" replace />;
  }

  const handleReset = () => {
    navigate('/upload');
  };
  const versioned = data.meta?.schemaVersion === '2.0';
  const mode = data.meta?.analysisMode;
  const hasCoaching = !versioned || mode === 'complete';
  const qualityScore = versioned ? data.resumeQualityScore : data.atsScore;
  const jobScore = data.jobMatchScore;
  const jobAvailable = Number.isInteger(jobScore) && jobScore >= 0 && jobScore <= 100;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8 animate-fade-in">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={handleReset}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl border border-white/10"
        >
          <ArrowLeft className="w-4 h-4 text-blue-400" />
          <span>Upload New Resume</span>
        </button>

        <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full font-mono">
          {mode === 'partial' ? 'Partial analysis' : mode === 'local' ? 'Local analysis complete' :
            Number.isInteger(qualityScore) ? 'Analysis Complete' : 'Analysis incomplete'}
        </span>
      </div>

      {versioned && (mode !== 'complete' || data.meta.warnings?.length > 0) && (
        <div role="status" className="glass-card p-5 space-y-2 text-sm text-gray-200">
          {mode === 'partial' && <p className="font-semibold text-amber-300">AI coaching unavailable. Verified local results are shown.</p>}
          {mode === 'local' && <p className="font-semibold">Local analysis completed without external AI coaching.</p>}
          {data.meta.warnings?.map(warning => <p key={warning.code}>{warning.message}</p>)}
        </div>
      )}

      {/* 1. Score Overview & Role */}
      <ScoreOverview
        score={qualityScore}
        role={data.detectedRole}
        summary={data.resumeSummary}
      />

      {versioned && (
        <div className="glass-card p-6 space-y-2">
          <h2 className="font-bold text-lg">Job Match Score</h2>
          <p className="text-2xl font-bold text-white">{jobAvailable ? `${jobScore} / 100` : 'Unavailable'}</p>
          {!data.meta.jobDescriptionProvided ? (
            <p className="text-sm text-gray-400">Add a job description to calculate a job match score.</p>
          ) : !jobAvailable ? (
            <p className="text-sm text-gray-400">Insufficient assessable job requirements.</p>
          ) : (
            <p className="text-sm text-gray-400">
              Assessed {data.jobMatchBreakdown.assessedCount} of {data.jobMatchBreakdown.requirementCount} identified requirements.
            </p>
          )}
        </div>
      )}

      {/* 2. Section Scores & Keyword Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6">
          <SectionScores scores={data.sectionScores} />
        </div>
        <div className="lg:col-span-6">
          {!hasCoaching && !data.meta.jobDescriptionProvided ? (
            <p className="glass-card p-6 text-gray-400">Job-specific keyword analysis requires a job description.</p>
          ) : <KeywordAnalysis
            matched={data.matchedKeywords}
            missing={data.missingKeywords}
            recommended={data.recommendedKeywords}
            comparison={data.meta?.jobMatching}
          />}
        </div>
      </div>

      {/* 3. Strengths & Weaknesses */}
      {hasCoaching && <StrengthsWeaknesses
        strengths={data.strengths}
        weaknesses={data.weaknesses}
      />}

      {/* 4. Actionable Suggestions */}
      {hasCoaching && <SuggestionsList
        grammar={data.grammarSuggestions}
        formatting={data.formattingSuggestions}
        atsIssues={data.atsIssues}
        sectionFeedback={data.sectionWiseFeedback}
      />}

      {/* 5. Bullet Points Rewrite */}
      {hasCoaching && <BulletPointsRewrite bulletPoints={data.improvedBulletPoints} />}

      {versioned && !hasCoaching && (
        <div className="glass-card p-6 space-y-3">
          <h2 className="font-bold text-lg">Verified local findings</h2>
          {data.skillsDetected.length > 0 && (
            <p className="text-sm text-gray-300">Detected skill mentions: {data.skillsDetected.join(', ')}</p>
          )}
          {data.deterministicFeedback.length > 0 ? (
            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-300">
              {data.deterministicFeedback.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          ) : <p className="text-sm text-gray-400">Review the measured scores and keyword findings above.</p>}
        </div>
      )}

      {/* 6. Final Recommendation */}
      <FinalRecommendation
        recommendation={data.finalRecommendation}
        meta={data.meta}
        onReset={handleReset}
      />
    </div>
  );
}
