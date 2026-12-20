import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import UploadBox from '../components/upload/UploadBox';
import JobDescriptionInput from '../components/upload/JobDescriptionInput';
import PrivacyNotice from '../components/upload/PrivacyNotice';
import AnalysisProgress from '../components/common/AnalysisProgress';
import ErrorPanel from '../components/common/ErrorPanel';
import { useResumeAnalysis } from '../hooks/useResumeAnalysis';

export default function UploadPage({ setAnalysisResult, clearAnalysisResult }) {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [analysisMode, setAnalysisMode] = useState('local');
  const [fileError, setFileError] = useState('');
  const analysis = useResumeAnalysis({
    onStart: clearAnalysisResult,
    onCompleted: result => {
      setAnalysisResult?.(result);
      navigate('/results');
    }
  });

  const { status, loading, retryBlocked } = analysis;
  const completed = status === 'completed' || status === 'partial';
  const canSubmit = Boolean(file) && !loading && !completed && !retryBlocked;

  function handleAnalyze(event) {
    event?.preventDefault();
    if (loading || completed || retryBlocked) return;
    if (!file) {
      setFileError('Please select a PDF or DOCX resume to analyze.');
      return;
    }
    setFileError('');
    analysis.start(file, jobDescription, analysisMode);
  }

  function selectFile(selected) {
    setFile(selected);
    setFileError('');
    analysis.clearFeedback();
  }

  function updateDescription(value) {
    setJobDescription(value);
    analysis.clearFeedback();
  }

  function updateMode(value) {
    setAnalysisMode(value);
    analysis.clearFeedback();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Analyze Your Resume</h1>
        <p className="text-sm sm:text-base text-gray-400">
          Choose a PDF or DOCX resume. Add a job description for job-specific matching, or review resume quality on its own.
        </p>
      </div>
      <form onSubmit={handleAnalyze} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          <div className="glass-card p-5 sm:p-8 rounded-3xl border border-white/10 flex flex-col justify-between min-w-0">
            <UploadBox
              file={file}
              onFileSelect={selectFile}
              onFileRemove={() => selectFile(null)}
              error={fileError}
              setError={setFileError}
              disabled={loading || completed}
            />
          </div>
          <div className="glass-card p-5 sm:p-8 rounded-3xl border border-white/10 flex flex-col justify-between min-w-0">
            <JobDescriptionInput
              value={jobDescription}
              onChange={updateDescription}
              onClear={() => updateDescription('')}
              disabled={loading || completed}
            />
          </div>
        </div>
        <PrivacyNotice mode={analysisMode} onChange={updateMode} disabled={loading || completed} />

        <div className="space-y-4 max-w-2xl mx-auto">
          <button
            type="submit"
            disabled={!canSubmit}
            className={`w-full sm:w-auto px-8 sm:px-10 py-4 rounded-2xl font-bold text-base shadow-xl transition-all flex items-center justify-center gap-3 mx-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300 ${
              !canSubmit
                ? 'bg-white/10 text-gray-500 cursor-not-allowed border border-white/5'
                : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-blue-600/30 hover:shadow-blue-500/50 hover:scale-[1.02]'
            }`}
          >
            <Sparkles aria-hidden="true" className="w-5 h-5 text-blue-200" />
            <span>{loading ? 'Analyzing Resume...' : 'Analyze Resume Now'}</span>
            <ArrowRight aria-hidden="true" className="w-5 h-5 opacity-80" />
          </button>
          {retryBlocked && !analysis.error && <p role="status" className="text-sm text-center text-amber-300">
            Retry is disabled until the server’s requested wait has elapsed.
          </p>}
          <AnalysisProgress status={status} analysisMode={analysisMode} onCancel={analysis.cancel} onDismiss={analysis.clearFeedback} />
          <ErrorPanel error={analysis.error} onRetry={handleAnalyze} onDismiss={analysis.clearFeedback}
            retryBlocked={retryBlocked} canSubmit={canSubmit} />
        </div>
      </form>
    </div>
  );
}
