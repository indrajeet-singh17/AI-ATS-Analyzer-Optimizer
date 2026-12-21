import { expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ResultsPage from '../pages/ResultsPage'
import AnalysisRoutes from './AnalysisRoutes'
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
  const evidenceRow = (term, priority, status) => ({
    term, priority, status, evidenceStrength: status === 'matched' ? 'contextual' : 'none',
    resumeEvidenceCount: status === 'matched' ? 2 : 0, jobEvidenceCount: 1,
    resumeSections: status === 'matched' ? ['experience', 'skills'] : []
  })
  const keywordEvidence = !jobProvided ? [] : jobScore === null ? [evidenceRow('Docker', 'required', 'unassessable')] :
    jobScore === 0 ? [evidenceRow('Docker', 'required', 'missing')] : [
      evidenceRow('React', 'required', 'matched'), evidenceRow('SQL', 'required', 'matched'),
      evidenceRow('Docker', 'preferred', 'matched'), evidenceRow('Python', 'preferred', 'missing'),
      evidenceRow('Kotlin', 'unspecified', 'missing')
    ]
  const matchedKeywords = keywordEvidence.filter(row => row.status === 'matched').map(row => row.term)
  const missingKeywords = keywordEvidence.filter(row => row.status === 'missing').map(row => row.term)
  const assessed = matchedKeywords.length + missingKeywords.length
  const unassessed = keywordEvidence.length - assessed
  const sectionScores = { ...response.data.sectionScores, keywords: jobScore, projects: null }
  const data = {
    ...response.data, atsScore: quality, resumeQualityScore: quality, jobMatchScore: jobScore,
    qualityBreakdown: breakdown(quality),
    jobMatchBreakdown: { ...breakdown(jobScore), status: !jobProvided ? 'absent' : jobScore === null ? 'insufficient' : 'available',
      requirementCount: keywordEvidence.length, assessedCount: assessed, unassessedCount: unassessed },
    sectionScores,
    sectionBreakdowns: Object.fromEntries(Object.entries(sectionScores).map(([key, value]) => [key, breakdown(value)])),
    keywordEvidence, matchedKeywords, missingKeywords, recommendedKeywords: [],
    deterministicFeedback: ['Measured section evidence is available.']
  }
  if (mode !== 'complete') Object.assign(data, {
    detectedRole: null, resumeSummary: null, strengths: [], weaknesses: [],
    experienceAnalysis: null, educationAnalysis: null, finalRecommendation: null,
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
      jobMatching: { status, skillStatus: status, matchedRequirements: matchedKeywords.length,
        missingRequirements: missingKeywords.length, unassessedRequirements: unassessed,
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

test('score cards expose weighted calculation, exact evidence counts and excluded categories', async () => {
  const value = versioned('complete', 60)
  value.data.qualityBreakdown = {
    score: 81, applicableWeight: 80, categories: [
      { key: 'completeness', score: 100, weight: 20, numerator: 1, denominator: 1, explanation: 'Documented checks.', evidenceCount: 4, requirementCount: 0 },
      { key: 'backgroundEvidence', score: 75, weight: 60, numerator: 3, denominator: 4, explanation: 'Background checks.', evidenceCount: 3, requirementCount: 0 },
      { key: 'structuralReadability', score: null, weight: 20, numerator: 0, denominator: 0, explanation: 'No assessable headings.', evidenceCount: 0, requirementCount: 0 }
    ]
  }
  const user = userEvent.setup()
  show(value)
  expect(screen.getByRole('meter', { name: 'Resume Quality Score' })).toHaveAttribute('aria-valuenow', '81')
  expect(screen.getByRole('meter', { name: 'Job Match Score' })).toHaveAttribute('aria-valuenow', '60')
  const disclosure = screen.getByText('View resume quality calculation').closest('summary')
  const card = screen.getByRole('region', { name: 'Resume Quality Score' })
  const details = disclosure.closest('details')
  expect(details).not.toHaveAttribute('open')
  await user.tab()
  expect(screen.getByRole('button', { name: 'Upload New Resume' })).toHaveFocus()
  await user.tab()
  expect(screen.getByText('View job match calculation').closest('summary')).toHaveFocus()
  await user.tab()
  expect(disclosure).toHaveFocus()
  await user.click(disclosure)
  expect(details).toHaveAttribute('open')
  expect(within(card).getByText(/Applicable weight:/)).toHaveTextContent('80')
  expect(within(card).getByText(/Calculation: 3 \/ 4 · Weight 60/)).toBeVisible()
  expect(within(card).getByText(/3 resume evidence references/)).toBeVisible()
  expect(within(card).getByText(/0 \/ 0 · Weight 20 · Excluded from the total/)).toBeVisible()
})

test('required, preferred and unspecified skills disclose distinct evidence and partial coverage', async () => {
  const value = versioned('complete', 60)
  value.data.keywordEvidence.push({
    term: 'Kubernetes', priority: 'required', status: 'unassessable', evidenceStrength: 'none',
    resumeEvidenceCount: 0, jobEvidenceCount: 1, resumeSections: []
  })
  Object.assign(value.data.jobMatchBreakdown, { status: 'partial', requirementCount: 6, unassessedCount: 1 })
  Object.assign(value.meta.jobMatching, { unassessedRequirements: 1, repetitionWarning: true })
  value.meta.extractionWarnings.push('REPLACEMENT_CHARACTERS')
  const user = userEvent.setup()
  show(value)
  expect(screen.getByText(/Partial coverage/)).toHaveTextContent('1 identified requirements were unassessed')
  expect(screen.getByText('Required skills (3)')).toBeVisible()
  expect(screen.getByText('Preferred skills (2)')).toBeVisible()
  expect(screen.getByText('Skills with unspecified priority (1)')).toBeVisible()
  expect(screen.getByText('Repeated skill mentions detected. Repetition does not increase keyword coverage.')).toBeVisible()
  expect(screen.getByText(/Some characters could not be extracted reliably/)).toBeVisible()
  const react = screen.getByText('React').closest('li')
  await user.click(within(react).getByText('Evidence for React'))
  expect(within(react).getByText('Action-context evidence')).toBeVisible()
  expect(within(react).getByText('experience, skills')).toBeVisible()
  const unassessed = screen.getByText('Kubernetes').closest('li')
  expect(within(unassessed).getByText('Unassessed')).toBeVisible()
  expect(within(unassessed).queryByText('Missing')).not.toBeInTheDocument()
})

test('unassessable job and zero resume score remain distinct and local coaching is unavailable', () => {
  const value = versioned('local', null)
  value.data.resumeQualityScore = value.data.atsScore = 0
  value.data.qualityBreakdown = breakdown(0)
  show(value)
  expect(screen.getByRole('meter', { name: 'Resume Quality Score' })).toHaveAttribute('aria-valuenow', '0')
  expect(screen.queryByRole('meter', { name: 'Job Match Score' })).not.toBeInTheDocument()
  expect(screen.getByText('Insufficient assessable job requirements.')).toBeVisible()
  expect(screen.getByText(/Keyword comparison unavailable/)).toBeVisible()
  expect(screen.getByText(/require optional external coaching/)).toBeVisible()
})

test('long documented role and missing coaching fields stay readable with honest empty states', async () => {
  const value = versioned('complete', 60)
  value.data.detectedRole = 'Senior-' + 'InternationalOperationsEngineering'.repeat(10)
  value.data.resumeSummary = null
  value.data.strengths = []
  value.data.weaknesses = []
  value.data.sectionWiseFeedback = {}
  value.data.improvedBulletPoints = []
  value.data.finalRecommendation = null
  const user = userEvent.setup()
  show(value)
  expect(screen.getByText(value.data.detectedRole)).toBeVisible()
  expect(screen.getByText('Summary unavailable')).toBeVisible()
  expect(screen.getByText('No supported strengths were reported.')).toBeVisible()
  expect(screen.getByText('No supported improvement suggestions were reported.')).toBeVisible()
  expect(screen.getByText('No verified section-specific suggestions were reported.')).toBeVisible()
  expect(screen.getByText('No source-verified rewrites were available.')).toBeVisible()
  expect(screen.getByText('Recommendation unavailable')).toBeVisible()
  const formatting = screen.getByRole('button', { name: /Formatting/ })
  await user.click(formatting)
  expect(formatting).toHaveAttribute('aria-pressed', 'true')
})

test('versioned response adapter rejects malformed versions, score and mode contradictions', () => {
  for (const change of [
    r => { r.meta.schemaVersion = '3.0' },
    r => { r.data.resumeQualityScore = 999 },
    r => { r.data.jobMatchScore = 50 },
    r => { r.meta.modelUsed = 'unavailable-model' },
    r => { r.data.improvedBulletPoints = null },
    r => { r.data.keywordEvidence[0].resumeEvidenceCount = 'unknown' },
    r => { r.data.keywordEvidence[0].evidenceStrength = 'unknown' },
    r => { r.data.qualityBreakdown.categories[0].evidenceCount = null }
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
      <AnalysisRoutes onSave={save} />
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
