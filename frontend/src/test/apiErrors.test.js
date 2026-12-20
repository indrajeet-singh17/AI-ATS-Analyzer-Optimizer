import { expect, test } from 'vitest'
import { describeApiError, isCancelledRequest } from '../utils/apiErrors'

test.each([
  ['INVALID_DOCUMENT', 'This document could not be verified.', false],
  ['FILE_TOO_LARGE', 'Resume file exceeds the 5 MB upload limit.', false],
  ['SCANNED_DOCUMENT_UNSUPPORTED', 'This PDF appears to contain only images.', false],
  ['INVALID_REQUEST', 'Invalid resume request.', false],
  ['AI_SERVICE_UNAVAILABLE', 'Resume analysis is temporarily unavailable.', true],
  ['ANALYSIS_TIMEOUT', 'Resume analysis timed out.', true]
])('maps %s to safe actionable guidance', (code, message, retryable) => {
  const error = describeApiError({ response: { data: { error: { code, message: 'private upstream response' } } } })
  expect(error).toMatchObject({ code, message, retryable })
  expect(error.guidance).toBeTruthy()
  expect(JSON.stringify(error)).not.toContain('private upstream')
})

test('handles retry-after seconds, HTTP dates and missing headers without inventing a wait time', () => {
  const now = Date.parse('2026-01-01T00:00:00Z')
  const rate = headers => describeApiError({ response: { status: 429, headers } }, now)
  expect(rate({ 'retry-after': '4' }).retryAt).toBe(now + 4000)
  expect(rate({ get: () => 'Thu, 01 Jan 2026 00:00:07 GMT' }).retryAt).toBe(now + 7000)
  expect(rate({ 'Retry-After': 'unknown' }).retryAt).toBeNull()
  expect(rate({}).retryAt).toBeNull()
  expect(rate({}).retryable).toBe(true)
})

test('transport errors and malformed responses have distinct messages and cancellation detection', () => {
  expect(describeApiError({ code: 'ERR_NETWORK' }).code).toBe('NETWORK_ERROR')
  expect(describeApiError({ code: 'ECONNABORTED' }).code).toBe('ANALYSIS_TIMEOUT')
  expect(describeApiError({ code: 'INVALID_ANALYSIS_RESPONSE' }).code).toBe('INVALID_ANALYSIS_RESPONSE')
  expect(describeApiError(new Error('private credential')).message).toBe('An unexpected error occurred.')
  expect(isCancelledRequest({ code: 'ERR_CANCELED' })).toBe(true)
  expect(isCancelledRequest({ name: 'AbortError' })).toBe(true)
  expect(isCancelledRequest({ code: 'ECONNABORTED' })).toBe(false)
})
