const errors = {
  ORIGIN_DENIED: [403, 'This origin is not allowed.'],
  RATE_LIMIT_EXCEEDED: [429, 'Too many requests. Please try again later.'],
  ANALYSIS_BUSY: [503, 'Analysis capacity is full. Please try again later.'],
  INVALID_REQUEST: [400, 'Invalid resume request. Check the file and job description.'],
  MISSING_RESUME: [400, 'No resume file attached. Please select a PDF or DOCX resume.']
};

class AppError extends Error {
  constructor(code) {
    const [statusCode, message] = errors[code];
    super(message);
    this.code = code === 'MISSING_RESUME' ? 'INVALID_REQUEST' : code;
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
