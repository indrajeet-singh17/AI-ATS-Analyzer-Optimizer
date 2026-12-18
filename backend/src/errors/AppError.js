const errors = {
  EMPTY_FILE: [400, 'The selected file is empty. Please choose a valid resume.'],
  FILE_TOO_LARGE: [413, 'Resume file exceeds the 5 MB upload limit.'],
  LEGACY_DOC: [415, 'Please convert your .doc file to PDF or DOCX before uploading.'],
  UNSUPPORTED_FILE_TYPE: [415, 'Unsupported file type. Please upload a PDF or DOCX resume.'],
  FILE_TYPE_MISMATCH: [415, 'The file format does not match its extension or declared type.'],
  INVALID_DOCUMENT: [422, 'This document could not be verified. Please export it again as PDF or DOCX.'],
  DOCUMENT_LIMIT_EXCEEDED: [422, 'This document exceeds processing limits. Please simplify it or export it as PDF.'],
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
    const aliases = { MISSING_RESUME: 'INVALID_REQUEST', LEGACY_DOC: 'UNSUPPORTED_FILE_TYPE' };
    this.code = aliases[code] || code;
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
