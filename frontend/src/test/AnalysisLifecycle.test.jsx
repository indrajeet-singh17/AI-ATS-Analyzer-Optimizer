import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import AnalysisRoutes from './AnalysisRoutes'
import { analyzeResume } from '../services/api'
import { response, routerOptions } from './fixtures'

vi.mock('../services/api', () => ({ analyzeResume: vi.fn() }))

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

function setup(useApp = false) {
  const user = userEvent.setup({ applyAccept: false })
  const save = vi.fn()
  const { container } = render(
    <MemoryRouter initialEntries={['/upload']} future={routerOptions}>
      {useApp ? <App /> : <AnalysisRoutes onSave={save} />}
    </MemoryRouter>
  )
  const file = new File(['fixture'], 'resume.pdf', { type: 'application/pdf' })
  return { user, container, file, save, upload: () => user.upload(container.querySelector('input[type=file]'), file) }
}

test('a synchronous double submission produces one request and loading follows actual transport information', async () => {
  const pending = deferred()
  const { upload, save } = setup()
  let options
  analyzeResume.mockImplementationOnce((_file, _jd, _mode, requestOptions) => {
    options = requestOptions
    options.onPhaseChange('uploading')
    return pending.promise
  })
  await upload()
  const submit = screen.getByRole('button', { name: 'Analyze Resume Now' })
  act(() => {
    fireEvent.click(submit)
    fireEvent.click(submit)
  })
  expect(analyzeResume).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Uploading document')).toBeVisible()
  expect(screen.queryByText('Processing analysis')).not.toBeInTheDocument()
  expect(screen.getByTitle('Remove File')).toBeDisabled()
  expect(screen.getByRole('textbox')).toBeDisabled()
  expect(screen.getByRole('radio', { name: /Allow external AI coaching/ })).toBeDisabled()
  act(() => options.onPhaseChange('processing'))
  expect(screen.getByText('Processing analysis')).toBeVisible()
  act(() => options.onPhaseChange('uploading'))
  expect(screen.getByText('Processing analysis')).toBeVisible()
  await act(async () => pending.resolve(response))
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
  expect(save).toHaveBeenCalledTimes(1)
})

test('cancellation keeps the form editable and an obsolete response cannot replace a newer request', async () => {
  const old = deferred()
  const fresh = deferred()
  const { user, upload, file, save } = setup()
  analyzeResume.mockImplementationOnce((_file, _jd, _mode, options) => {
    options.onPhaseChange('uploading')
    return old.promise
  }).mockImplementationOnce((_file, _jd, _mode, options) => {
    options.onPhaseChange('processing')
    return fresh.promise
  })
  await upload()
  await user.type(screen.getByRole('textbox'), 'React')
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  const previous = analyzeResume.mock.calls[0][3]
  await user.click(screen.getByRole('button', { name: 'Cancel Analysis' }))
  expect(previous.signal.aborted).toBe(true)
  expect(screen.getByText(/Analysis cancelled/)).toBeVisible()
  expect(screen.getByRole('textbox')).toHaveValue('React')
  expect(screen.getByText(file.name)).toBeVisible()
  expect(screen.getByTitle('Remove File')).toBeEnabled()
  await user.click(screen.getByRole('button', { name: 'Clear Text' }))
  await user.click(screen.getByRole('radio', { name: /Allow external AI coaching/ }))
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(analyzeResume).toHaveBeenLastCalledWith(file, '', 'ai_assisted', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  const current = analyzeResume.mock.calls[1][3]
  expect(current.signal.aborted).toBe(false)
  act(() => previous.onPhaseChange('uploading'))
  await act(async () => old.resolve(response))
  expect(screen.getByText('Processing analysis')).toBeVisible()
  expect(save).not.toHaveBeenCalled()
  await act(async () => fresh.resolve(response))
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
  expect(save).toHaveBeenCalledTimes(1)
})

test('navigation aborts the request and discards a late response', async () => {
  const { user, upload } = setup(true)
  const pending = deferred()
  analyzeResume.mockReturnValueOnce(pending.promise)
  await upload()
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  const options = analyzeResume.mock.calls[0][3]
  expect(screen.getByText('Preparing upload')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Home', exact: true }))
  expect(options.signal.aborted).toBe(true)
  await act(async () => pending.resolve(response))
  expect(screen.getByRole('link', { name: 'Upload & Analyze Resume' })).toBeVisible()
  expect(screen.queryByText('Analysis Complete')).not.toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Upload & Analyze Resume' }))
  expect(screen.getByRole('button', { name: 'Analyze Resume Now' })).toBeDisabled()
  expect(screen.getByRole('radio', { name: /Local-only analysis/ })).toBeChecked()
})

test('browser timeout preserves selected inputs and allows exactly one deliberate retry', async () => {
  const { user, upload, file } = setup()
  analyzeResume.mockRejectedValueOnce({ code: 'ECONNABORTED', message: 'raw timeout diagnostic' })
    .mockResolvedValueOnce(response)
  await upload()
  await user.type(screen.getByRole('textbox'), 'SQL')
  await user.click(screen.getByRole('radio', { name: /Allow external AI coaching/ }))
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(await screen.findByText('Resume analysis timed out.')).toBeVisible()
  expect(screen.getByText('Processing was incomplete. Try again when ready.')).toBeVisible()
  expect(screen.getByText(file.name)).toBeVisible()
  expect(screen.getByRole('textbox')).toHaveValue('SQL')
  expect(screen.getByRole('radio', { name: /Allow external AI coaching/ })).toBeChecked()
  await user.click(screen.getByRole('button', { name: 'Try Again' }))
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
  expect(analyzeResume).toHaveBeenCalledTimes(2)
  expect(analyzeResume).toHaveBeenLastCalledWith(file, 'SQL', 'ai_assisted', expect.objectContaining({ signal: expect.any(AbortSignal) }))
})

test('Retry-After blocks both submission routes even after editing inputs and never auto-retries', async () => {
  const { user, upload, file } = setup()
  analyzeResume.mockRejectedValueOnce({ response: { status: 429, headers: { 'retry-after': '2' } } })
    .mockResolvedValueOnce(response)
  await upload()
  await user.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
  expect(await screen.findByText('Too many requests.')).toBeVisible()
  const retry = screen.getByRole('button', { name: 'Try Again' })
  const submit = screen.getByRole('button', { name: 'Analyze Resume Now' })
  expect(retry).toBeDisabled()
  expect(submit).toBeDisabled()
  await user.click(retry)
  await user.type(screen.getByRole('textbox'), 'React')
  expect(submit).toBeDisabled()
  expect(analyzeResume).toHaveBeenCalledTimes(1)
  await waitFor(() => expect(submit).toBeEnabled(), { timeout: 3000 })
  expect(analyzeResume).toHaveBeenCalledTimes(1)
  await user.click(submit)
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
  expect(analyzeResume).toHaveBeenLastCalledWith(file, 'React', 'local', expect.objectContaining({ signal: expect.any(AbortSignal) }))
})

test('slow upload never advances by simulated timers and browser cancellation is not shown as a failure', async () => {
  const pending = deferred()
  const { container, file } = setup()
  analyzeResume.mockImplementationOnce((_file, _jd, _mode, options) => {
    options.onPhaseChange('uploading')
    return pending.promise
  })
  vi.useFakeTimers()
  try {
    fireEvent.change(container.querySelector('input[type=file]'), { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Analyze Resume Now' }))
    expect(screen.getByText('Uploading document')).toBeVisible()
    act(() => vi.advanceTimersByTime(30_000))
    expect(screen.getByText('Uploading document')).toBeVisible()
    expect(screen.queryByText('Processing analysis')).not.toBeInTheDocument()
    await act(async () => pending.reject({ code: 'ERR_CANCELED' }))
    expect(screen.getByText(/Analysis cancelled/)).toBeVisible()
    expect(screen.queryByText('Analysis could not be completed')).not.toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})
