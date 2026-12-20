import { isValidAnalysisResponse } from '../schemas/analysisResponse.schema'

export function adaptAnalysisResponse(response) {
  if (!isValidAnalysisResponse(response)) {
    throw new Error('Analysis returned an invalid response. Please try again.')
  }
  return { ...response.data, meta: response.meta || {} }
}
