import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AnalysisRoutes from './AnalysisRoutes'
import { analyzeResume } from '../services/api'
import { response, routerOptions } from './fixtures'

vi.mock('../services/api', () => ({ analyzeResume: vi.fn() }))

function setup() {
  const user = userEvent.setup({ applyAccept: false })
  const save = vi.fn()
  const { container } = render(
    <MemoryRouter initialEntries={['/upload']} future={routerOptions}>
      <AnalysisRoutes onSave={save} />
    </MemoryRouter>
  )
  return {
    user, save,
    input: container.querySelector('input[type=file]'),
    button: screen.getByRole('button', { name: 'Analyze Resume Now' }),
    file: new File(['synthetic'], 'example.pdf', { type: 'application/pdf' })
  }
}

test('form initially disables analysis and rejects invalid selections', async () => {
  const { user, input, button } = setup()
  expect(button).toBeDisabled()
  await user.upload(input, new File(['test'], 'example.txt'))
  expect(screen.getByText(/Unsupported file type/)).toBeVisible()
  expect(button).toBeDisabled()
  expect(analyzeResume).not.toHaveBeenCalled()
})

test('valid selection and JD are submitted and active memory renders the result', async () => {
  const { user, save, input, button, file } = setup()
  analyzeResume.mockResolvedValueOnce(response)
  await user.upload(input, file)
  expect(screen.getByText(file.name)).toBeVisible()
  expect(button).toBeEnabled()
  const jd = screen.getByRole('textbox')
  await user.type(jd, 'Reporting analyst')
  expect(jd).toHaveValue('Reporting analyst')
  await user.click(button)
  expect(analyzeResume).toHaveBeenCalledWith(file, 'Reporting analyst', 'local', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  expect(save).toHaveBeenCalledWith({ ...response.data, meta: response.meta })
  expect(await screen.findByText('Analysis Complete')).toBeVisible()
})

test('API error shows safe guidance and allows retry', async () => {
  const { user, input, file, button, save } = setup()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  analyzeResume.mockRejectedValueOnce({ response: { status: 500, data: { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Fixture private diagnostic' } } } })
  await user.upload(input, file)
  await user.click(button)
  expect(await screen.findByText('An unexpected error occurred.')).toBeVisible()
  expect(screen.queryByText('Fixture private diagnostic')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try Again' })).toBeEnabled()
  expect(save).not.toHaveBeenCalled()
})
