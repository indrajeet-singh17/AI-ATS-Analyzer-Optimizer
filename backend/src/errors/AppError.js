const errors = {
  INSUFFICIENT_ANALYSIS: [422, 'The document has insufficient recognizable evidence for a local analysis.'],
  INSUFFICIENT_TEXT: [422, 'We could not extract enough readable text. Please upload a text-based PDF or DOCX resume.'],
  SCANNED_DOCUMENT_UNSUPPORTED: [422, 'This PDF appears to contain only images. Please upload a text-based document.'],
  PARSE_FAILED: [422, 'Unable to read this document. Please provide a text-based PDF or DOCX file.'],
  PARSE_TIMEOUT: [504, 'Document extraction timed out. Please simplify the document and try again.'],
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
  SERVICE_DRAINING: [503, 'The analysis service is restarting. Please try again shortly.'],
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
