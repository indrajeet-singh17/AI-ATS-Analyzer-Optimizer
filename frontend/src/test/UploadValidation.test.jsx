import { test, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import UploadPage from '../pages/UploadPage'
import { analyzeResume } from '../services/api'
import { response, routerOptions } from './fixtures'

vi.mock('../services/api', () => ({ analyzeResume: vi.fn() }))

function setup() {
  const user = userEvent.setup({ applyAccept: false })
  const { container } = render(
    <MemoryRouter initialEntries={['/upload']} future={routerOptions}>
      <Routes>
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/results" element={<div>Results route</div>} />
      </Routes>
    </MemoryRouter>
  )
  const input = () => container.querySelector('input[type=file]')
  return { user, input, submit: screen.getByRole('button', { name: 'Analyze Resume Now' }) }
}

test.each([
  ['legacy.doc', 10, /convert your .doc/],
  ['empty.pdf', 0, /file is empty/],
  ['large.docx', 5242881, /exceeds/]
])('blocks %s before submission', async (name, length, error) => {
  const { user, input, submit } = setup()
  expect(input()).toHaveAttribute('accept', '.pdf,.docx')
  await user.upload(input(), new File([new Uint8Array(length)], name))
  expect(screen.getByText(error)).toBeVisible()
  expect(submit).toBeDisabled()
  expect(analyzeResume).not.toHaveBeenCalled()
})

test('drop accepts one resume and removal resets selection', async () => {
  const { user, input, submit } = setup()
  const file = new File(['fixture'], 'sample.DOCX')
  fireEvent.drop(input(), { dataTransfer: { files: [file, file] } })
  expect(screen.getByText(/one resume/)).toBeVisible()
  fireEvent.drop(input(), { dataTransfer: { files: [file] } })
  expect(submit).toBeEnabled()
  await user.click(screen.getByTitle('Remove File'))
  expect(submit).toBeDisabled()
})

test('server rejection retains JD and a replacement can be submitted', async () => {
  const { user, input, submit } = setup()
  const message = 'This document could not be verified.'
  analyzeResume.mockRejectedValueOnce({ response: { status: 422, data: { error: { message } } } })
    .mockResolvedValueOnce(response)
  await user.type(screen.getByRole('textbox'), 'Analyst')
  await user.upload(input(), new File(['invalid'], 'bad.pdf'))
  await user.click(submit)
  expect(await screen.findByText(message)).toBeVisible()
  await user.click(screen.getByTitle('Remove File'))
  const file = new File(['fixture'], 'replacement.docx')
  await user.upload(input(), file)
  await user.click(submit)
  expect(await screen.findByText('Results route')).toBeVisible()
  expect(analyzeResume).toHaveBeenLastCalledWith(file, 'Analyst', 'local', expect.objectContaining({ signal: expect.any(AbortSignal) }))
})
