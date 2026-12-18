// Share the API contract fixture with the real backend route tests.
import data from '../../../backend/tests/fixtures/validAnalysis.json'

export const response = {
  success: true,
  data,
  meta: { modelUsed: 'fixture-model', processingTimeMs: 25, extractedLength: 254 }
}

export const routerOptions = { v7_startTransition: true, v7_relativeSplatPath: true }
