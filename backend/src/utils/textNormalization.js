function cleanExtractedText(text) {
  return (text || '')
    .replace(/\r\n?|[\v\f\u0085\u2028]/gu, '\n')
    .replace(/\u2029/gu, '\n\n')
    .replace(/[\t\p{Zs}]+/gu, ' ')
    .replace(/[\x00-\x09\x0B-\x1F\x7F-\x9F]/g, ' ')
    .replace(/ +/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .normalize('NFC');
}

module.exports = { cleanExtractedText };
