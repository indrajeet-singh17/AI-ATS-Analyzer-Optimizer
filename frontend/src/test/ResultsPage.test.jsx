import { test, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ResultsPage from '../pages/ResultsPage'
import { response, routerOptions } from './fixtures'

function show(data) {
  render(
    <MemoryRouter initialEntries={['/results']} future={routerOptions}>
      <Routes>
        <Route path="/results" element={<ResultsPage analysisResult={data} />} />
        <Route path="/upload" element={<div>Upload route</div>} />
      </Routes>
    </MemoryRouter>
  )
}

test('direct visit without analysis redirects to upload', async () => {
  show(null)
  expect(await screen.findByText('Upload route')).toBeVisible()
})

test('dashboard renders overall score, role, section scores and model metadata', () => {
  show({ ...response.data, meta: response.meta })
  expect(screen.getByText('81')).toBeVisible()
  expect(screen.getByText('Test Analyst')).toBeVisible()
  for (const score of Object.values(response.data.sectionScores)) {
    expect(screen.getByText(score + '%')).toBeVisible()
  }
  expect(screen.getByText(/fixture-model/)).toBeVisible()
})

test('keyword categories, original and improved bullets and recommendation render', () => {
  show(response.data)
  for (const value of ['Reporting', 'Forecasting', 'Planning', 'Reviewed reports.',
    'Evaluated reports.', 'Explain reporting scope.']) {
    expect(screen.getByText(value)).toBeVisible()
  }
})

test('missing section score displays unavailable', () => {
  show({ ...response.data, sectionScores: { ...response.data.sectionScores, skills: undefined } })
  expect(screen.getByText('Unavailable')).toBeVisible()
  expect(screen.queryByText('70%')).not.toBeInTheDocument()
})
