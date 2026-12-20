import { expect, test, vi } from 'vitest'
import apiClient, { analyzeResume } from '../services/api'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('axios', () => ({ default: { create: config => ({ post, defaults: config }) } }))

test('analysis transport allows the server deadline and forwards an optional cancellation signal', async () => {
  expect(apiClient.defaults.timeout).toBe(90000)
  const controller = new AbortController()
  const file = new File(['fixture'], 'fixture.pdf')
  post.mockResolvedValue({ data: { success: true } })
  expect(await analyzeResume(file, ' React ', 'local', { signal: controller.signal })).toEqual({ success: true })
  const [path, form, options] = post.mock.calls[0]
  expect(path).toBe('/api/resume/analyze')
  expect(form.get('resume').name).toBe('fixture.pdf')
  expect(form.get('jobDescription')).toBe('React')
  expect(form.get('analysisMode')).toBe('local')
  expect(options.signal).toBe(controller.signal)
  await analyzeResume(file, '', 'ai_assisted')
  expect(post.mock.calls[1][1].get('analysisMode')).toBe('ai_assisted')
  await analyzeResume(file)
  expect(post.mock.calls[2][1].get('analysisMode')).toBe('local')
})
