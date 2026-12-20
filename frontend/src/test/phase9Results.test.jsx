import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ResultsPage from '../pages/ResultsPage'
import UploadPage from '../pages/UploadPage'
import { analyzeResume } from '../services/api'
import { adaptAnalysisResponse } from '../adapters/analysisResponse'
import { response, routerOptions } from './fixtures'

vi.mock('../services/api', () => ({ analyzeResume: vi.fn() }))

function breakdown(score) {
  return {
    score,
    applicableWeight: score === null ? 0 : 100,
    categories: [{
      key: 'fixture', weight: 100, numerator: score ?? 0, denominator: score === null ? 0 : 100,
      score, explanation: 'Fixture calculation', evidenceCount: 0, requirementCount: 0
    }]
  }
}

function versioned(mode = 'partial', jobScore = 0, jobProvided = true) {
  const quality = 81
  const sectionScores = { ...response.data.sectionScores, keywords: jobScore, projects: null }
  const data = {
    ...response.data, atsScore: quality, resumeQualityScore: quality, jobMatchScore: jobScore,
    qualityBreakdown: breakdown(quality),
    jobMatchBreakdown: { ...breakdown(jobScore), status: !jobProvided ? 'absent' : jobScore === null ? 'insufficient' : 'available',
      requirementCount: jobProvided ? 1 : 0, assessedCount: jobScore === null ? 0 : 1,
      unassessedCount: jobProvided && jobScore === null ? 1 : 0 },
    sectionScores,
    sectionBreakdowns: Object.fromEntries(Object.entries(sectionScores).map(([key, value]) => [key, breakdown(value)])),
    keywordEvidence: [],
    deterministicFeedback: ['Measured section evidence is available.']
  }
  if (mode !== 'complete') Object.assign(data, {
    detectedRole: null, resumeSummary: null, strengths: [], weaknesses: [],
    experienceAnalysis: null, educationAnalysis: null, finalRecommendation: null,
    matchedKeywords: [], missingKeywords: jobScore === 0 ? ['Docker'] : [], recommendedKeywords: [],
    suggestedSkills: [], grammarSuggestions: [], formattingSuggestions: [], atsIssues: [],
    sectionWiseFeedback: {}, improvedBulletPoints: [], skillsDetected: ['React']
  })
  const status = !jobProvided ? 'absent' : jobScore === null ? 'insufficient' : 'available'
  return {
    success: true, data,
    meta: {
      ...response.meta, schemaVersion: '2.0', analysisMode: mode,
      aiStatus: mode === 'complete' ? 'available' : mode === 'local' ? 'not_requested' : 'unavailable',
      modelUsed: mode === 'complete' ? 'fixture-model' : null,
      jobDescriptionProvided: jobProvided, scoringVersion: '1.0.0', scoreBasis: 'resume-quality',
      format: 'docx', pageCount: null, extractionWarnings: [],
      jobMatching: { status, skillStatus: status, matchedRequirements: 0,
        missingRequirements: jobScore === 0 ? 1 : 0, unassessedRequirements: jobProvided && jobScore === null ? 1 : 0,
        repetitionWarning: false },
      warnings: mode === 'partial' ? [{ code: 'AI_SERVICE_UNAVAILABLE', message: 'AI coaching could not be completed.' }] : []
    }
  }
}

function show(value) {
  render(<MemoryRouter future={routerOptions}><ResultsPage analysisResult={adaptAnalysisResponse(value)} /></MemoryRouter>)
}

test('partial result preserves zero job match and hides unavailable coaching', () => {
  show(versioned())
  expect(screen.getByText('Partial analysis')).toBeVisible()
  expect(screen.getByText(/AI coaching unavailable/)).toBeVisible()
  expect(screen.getByText('81')).toBeVisible()
  expect(screen.getByText('0 / 100')).toBeVisible()
  expect(screen.getByText('Docker')).toBeVisible()
  expect(screen.getByText('Verified local findings')).toBeVisible()
  expect(screen.queryByText('Resume Strengths')).not.toBeInTheDocument()
  expect(screen.queryByText('Actionable Optimization Feedback')).not.toBeInTheDocument()
  expect(screen.queryByText('Evaluated reports.')).not.toBeInTheDocument()
})

test('local without JD displays no job score and no general AI guidance', () => {
  show(versioned('local', null, false))
  expect(screen.getByText('Local analysis complete')).toBeVisible()
  expect(screen.getByText('Add a job description to calculate a job match score.')).toBeVisible()
  expect(screen.getByText(/Job-specific keyword analysis requires/)).toBeVisible()
  expect(screen.queryByText('General AI keyword guidance')).not.toBeInTheDocument()
})

test('complete analysis retains AI coaching alongside both scores', () => {
  show(versioned('complete', 60))
  expect(screen.getByText('Analysis Complete')).toBeVisible()
  expect(screen.getByText('60 / 100')).toBeVisible()
  expect(screen.getByText('Evaluated reports.')).toBeVisible()
  expect(screen.getByText('Resume Strengths')).toBeVisible()
})

test('versioned response adapter rejects malformed versions, score and mode contradictions', () => {
  for (const change of [
    r => { r.meta.schemaVersion = '3.0' },
    r => { r.data.resumeQualityScore = 999 },
    r => { r.data.jobMatchScore = 50 },
    r => { r.meta.modelUsed = 'unavailable-model' },
    r => { r.data.improvedBulletPoints = null }
  ]) {
    const malformed = versioned()
    change(malformed)
    expect(() => adaptAnalysisResponse(malformed)).toThrow(/invalid response/)
  }
  expect(adaptAnalysisResponse(response)).toEqual({ ...response.data, meta: response.meta })
})

test('upload navigates to partial analysis and malformed response stays retryable', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  const malformed = versioned()
  malformed.data.jobMatchScore = 101
  analyzeResume.mockResolvedValueOnce(malformed).mockResolvedValueOnce(versioned())
  const { container } = render(
    <MemoryRouter initialEntries={['/upload']} future={routerOptions}>
      <Routes>
        <Route path="/upload" element={<UploadPage setAnalysisResult={save} />} />
        <Route path="/results" element={<ResultsPage />} />
      </Routes>
    </MemoryRouter>
  )
  await user.upload(container.querySelector('input[type=file]'), new File(['fixture'], 'resume.pdf', { type: 'application/pdf' }))
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(await screen.findByText(/Analysis returned an invalid response/)).toBeVisible()
  expect(save).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Try Again' }))
  expect(await screen.findByText('Partial analysis')).toBeVisible()
  expect(save).toHaveBeenCalledTimes(1)
})
