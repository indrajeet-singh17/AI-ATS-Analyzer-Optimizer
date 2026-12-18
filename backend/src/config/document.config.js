const MiB = 1024 * 1024;

module.exports = {
  extraction: {
    minChars: 50, maxChars: 60000, maxPages: 30, maxParagraphs: 3000,
    timeoutMs: 15000, heapMiB: 128
  },
  mime: {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  },
  multipart: {
    fileSize: 5 * MiB, files: 1, fields: 1, parts: 2,
    fieldNameSize: 64, fieldSize: 20000, fieldNestingDepth: 0
  },
  archive: {
    entries: 512, entryBytes: 12 * MiB, totalBytes: 32 * MiB,
    expansionRatio: 250, xmlDepth: 128
  }
};
