import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ScoreDashboard from '../components/results/ScoreDashboard';
import ScoreOverview from '../components/results/ScoreOverview';
import SectionScores from '../components/results/SectionScores';
import KeywordAnalysis from '../components/results/KeywordAnalysis';
import StrengthsWeaknesses from '../components/results/StrengthsWeaknesses';
import SuggestionsList from '../components/results/SuggestionsList';
import BulletPointsRewrite from '../components/results/BulletPointsRewrite';
import FinalRecommendation from '../components/results/FinalRecommendation';
import AnalysisStatus from '../components/results/AnalysisStatus';
import AnalysisWarnings from '../components/results/AnalysisWarnings';
import UnavailableSection from '../components/results/UnavailableSection';

export default function ResultsPage({ analysisResult, onReset }) {
  const navigate = useNavigate();
  const data = analysisResult;
  if (!data) return <Navigate to="/upload" replace />;

  const handleReset = () => {
    onReset?.();
    navigate('/upload', { replace: true });
  };

  const versioned = data.meta?.schemaVersion === '2.0';
  const mode = versioned ? data.meta.analysisMode : undefined;
  const hasCoaching = !versioned || mode === 'complete';
  const qualityScore = versioned ? data.resumeQualityScore : data.atsScore;
  const skills = Array.isArray(data.skillsDetected) ? data.skillsDetected : [];
  const feedback = Array.isArray(data.deterministicFeedback) ? data.deterministicFeedback : [];

  return (
    <div className="results-dashboard max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-6 sm:space-y-8 animate-fade-in">
      <header className="space-y-4">
        <button type="button" onClick={handleReset}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl border border-white/10">
          <ArrowLeft aria-hidden="true" className="w-4 h-4 text-blue-400" />
          Upload New Resume
        </button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Resume Analysis</h1>
            <p className="text-sm text-gray-400">Calculated scores, evidence and available coaching.</p>
          </div>
          <AnalysisStatus mode={mode} hasQualityScore={Number.isInteger(qualityScore) && qualityScore >= 0 && qualityScore <= 100} />
        </div>
      </header>

      <ScoreDashboard data={data} versioned={versioned} />
      <AnalysisWarnings meta={data.meta} />
      {hasCoaching && <ScoreOverview role={data.detectedRole} summary={data.resumeSummary} />}

      <SectionScores scores={data.sectionScores} breakdowns={versioned ? data.sectionBreakdowns : undefined} />
      <KeywordAnalysis matched={data.matchedKeywords} missing={data.missingKeywords}
        recommended={data.recommendedKeywords} comparison={data.meta?.jobMatching} versioned={versioned}
        evidence={data.keywordEvidence} jobDescriptionProvided={data.meta?.jobDescriptionProvided} />

      {versioned && (
        <section className="glass-card rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="font-bold text-lg text-white">Verified local findings</h2>
          {skills.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-300">Detected skill mentions</p>
              <ul className="flex flex-wrap gap-2">
                {skills.map((skill, index) => <li key={index} className="text-xs px-2.5 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-200">{skill}</li>)}
              </ul>
            </div>
          )}
          {feedback.length > 0 ? (
            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-300">
              {feedback.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          ) : <p className="text-sm text-gray-400">No additional deterministic observations were reported. Review the calculated scores and evidence above.</p>}
        </section>
      )}

      {hasCoaching ? (
        <div className="space-y-6 sm:space-y-8">
          <StrengthsWeaknesses strengths={data.strengths} weaknesses={data.weaknesses} />
          <SuggestionsList grammar={data.grammarSuggestions} formatting={data.formattingSuggestions}
            atsIssues={data.atsIssues} sectionFeedback={data.sectionWiseFeedback} />
          <BulletPointsRewrite bulletPoints={data.improvedBulletPoints} />
        </div>
      ) : (
        <UnavailableSection title="AI coaching">
          {mode === 'local'
            ? 'Resume overview, personalized suggestions and bullet rewrites require optional external coaching.'
            : 'Personalized suggestions and bullet rewrites are unavailable for this result. Your calculated analysis is available above.'}
        </UnavailableSection>
      )}
      <FinalRecommendation recommendation={hasCoaching ? data.finalRecommendation : null} meta={data.meta} onReset={handleReset} />
    </div>
  );
}
