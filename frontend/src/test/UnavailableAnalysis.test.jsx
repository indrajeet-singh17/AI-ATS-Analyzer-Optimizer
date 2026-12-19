import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import ResultsPage from '../pages/ResultsPage'
import UploadPage from '../pages/UploadPage'
import { analyzeResume } from '../services/api'
import { response, routerOptions } from './fixtures'

vi.mock('../services/api', () => ({ analyzeResume: vi.fn() }))

function show(data) {
  render(<MemoryRouter future={routerOptions}><ResultsPage analysisResult={data} /></MemoryRouter>)
}

test('unavailable data does not become a score, praise or personalized advice', () => {
  show({ ...response.data, atsScore: null, sectionScores: null, missingKeywords: null, finalRecommendation: '' })
  for (const label of ['Resume quality score unavailable', 'Keyword analysis unavailable', 'Recommendation unavailable']) {
    expect(screen.getByText(label)).toBeVisible()
  }
  expect(screen.queryByText(/Great job|Low Compatibility|Analysis Complete|^0$/)).not.toBeInTheDocument()
})

test('zero scores and empty findings remain distinct from unavailable values', () => {
  show({ ...response.data, atsScore: 0, sectionScores: { ...response.data.sectionScores, skills: 0 }, missingKeywords: [] })
  for (const label of ['0', '0%', 'No missing keywords reported.']) {
    expect(screen.getByText(label)).toBeVisible()
  }
})

test.each([
  [503, 'AI_SERVICE_UNAVAILABLE', 'Resume analysis is temporarily unavailable.'],
  [502, 'AI_RESPONSE_INVALID', 'Invalid analysis response.'],
  [504, 'ANALYSIS_TIMEOUT', 'Resume analysis timed out.']
])('HTTP %i displays a retryable error and no result until retry succeeds', async (status, code, message) => {
  const user = userEvent.setup()
  analyzeResume.mockRejectedValueOnce({ response: { status, data: { success: false, error: { code, message } } } })
    .mockResolvedValueOnce(response)
  const { container } = render(
    <MemoryRouter initialEntries={['/upload']} future={routerOptions}>
      <Routes>
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/results" element={<ResultsPage />} />
      </Routes>
    </MemoryRouter>
  )
  const file = new File(['fixture'], 'resume.pdf', { type: 'application/pdf' })
  await user.upload(container.querySelector('input[type=file]'), file)
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(await screen.findByText(message)).toBeVisible()
  expect(screen.queryByText('Analysis Complete')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Try Again' }))
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
  expect(analyzeResume).toHaveBeenCalledTimes(2)
  expect(analyzeResume).toHaveBeenLastCalledWith(file, '')
})
