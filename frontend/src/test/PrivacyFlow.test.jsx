import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import App from '../App'
import { analyzeResume } from '../services/api'
import { response, routerOptions } from './fixtures'

vi.mock('../services/api', () => ({ analyzeResume: vi.fn() }))

function NavigationProbe() {
  const location = useLocation()
  const navigate = useNavigate()
  return <>
    <output data-testid="history-state">{JSON.stringify(location.state)}</output>
    <button onClick={() => navigate('/results')}>Restore result route</button>
  </>
}

function setup() {
  const user = userEvent.setup()
  const { container } = render(
    <MemoryRouter initialEntries={['/upload']} future={routerOptions}>
      <App />
      <NavigationProbe />
    </MemoryRouter>
  )
  return { user, container, file: new File(['fixture'], 'private.pdf', { type: 'application/pdf' }) }
}

test('local is default; the privacy disclosure is linked before submitting', async () => {
  const { user, container, file } = setup()
  expect(screen.getByRole('radio', { name: /Local-only analysis/ })).toBeChecked()
  expect(screen.getByText(/External AI is disabled for this analysis/)).toBeVisible()
  await user.click(screen.getAllByRole('link', { name: /Privacy and data processing/i })[0])
  expect(screen.getByRole('heading', { name: 'Privacy and data processing' })).toBeVisible()
  expect(screen.getByRole('link', { name: /OpenRouter’s privacy policy/ })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Back to resume analysis' }))
  analyzeResume.mockResolvedValueOnce(response)
  await user.upload(container.querySelector('input[type=file]'), file)
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(analyzeResume).toHaveBeenCalledWith(file, '', 'local', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
})

test('opt-in survives retry and reset clears results, history and form contents', async () => {
  const { user, container, file } = setup()
  analyzeResume.mockRejectedValueOnce({ code: 'ERR_NETWORK' })
    .mockResolvedValueOnce(response)
  await user.click(screen.getByRole('radio', { name: /Allow external AI coaching/ }))
  expect(screen.getByText(/External AI is permitted for this analysis/)).toBeVisible()
  await user.upload(container.querySelector('input[type=file]'), file)
  await user.type(screen.getByRole('textbox'), 'React')
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(await screen.findByText('Could not reach the analysis server.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Try Again' }))
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
  expect(analyzeResume).toHaveBeenCalledTimes(2)
  expect(analyzeResume).toHaveBeenLastCalledWith(file, 'React', 'ai_assisted', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  expect(screen.getByTestId('history-state')).toHaveTextContent('null')
  await user.click(screen.getByRole('button', { name: 'Upload New Resume' }))
  expect(screen.getByRole('textbox')).toHaveValue('')
  expect(screen.getByRole('radio', { name: /Local-only analysis/ })).toBeChecked()
  expect(screen.queryByText(file.name)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Restore result route' }))
  expect(await screen.findByRole('heading', { name: 'Analyze Your Resume' })).toBeVisible()
  expect(screen.queryByText('Analysis Complete')).not.toBeInTheDocument()
})
