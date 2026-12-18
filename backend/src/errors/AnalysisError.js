const failures = {
  AI_SERVICE_UNAVAILABLE: [503, 'Resume analysis is temporarily unavailable. Please try again later.'],
  AI_RESPONSE_INVALID: [502, 'The analysis service returned an incomplete or invalid result. Please try again.'],
  ANALYSIS_TIMEOUT: [504, 'Resume analysis timed out. Please try again.']
};

class AnalysisError extends Error {
  constructor(code) {
    const [status, message] = failures[code];
    super(message);
    this.name = 'AnalysisError';
    this.code = code;
    this.statusCode = status;
  }
}

module.exports = AnalysisError;
