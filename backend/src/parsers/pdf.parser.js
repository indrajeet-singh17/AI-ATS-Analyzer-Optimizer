const path = require('node:path');
const AppError = require('../errors/AppError');
const pdfAssets = path.dirname(require.resolve('pdfjs-dist/package.json'));

function pageText(items, remaining) {
  let text = '';
  let previous;
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    if (previous && !previous.hasEOL && item.str) {
      const [x, y] = item.transform.slice(4);
      const [px, py] = previous.transform.slice(4);
      if (Math.abs(y - py) > Math.max(2, previous.height / 2)) text += '\n';
      else if (x - px - previous.width > Math.max(1, previous.height / 5)) text += ' ';
    }
    text += item.str;
    if (item.hasEOL) text += '\n';
    if (text.length > remaining) throw new AppError('DOCUMENT_LIMIT_EXCEEDED');
    previous = item;
  }
  return text;
}

module.exports = async function extractPdf(buffer, limits) {
  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({
    data: Uint8Array.from(buffer), verbosity: 0, useSystemFonts: false,
    isEvalSupported: false, disableFontFace: true, useWasm: false,
    standardFontDataUrl: path.join(pdfAssets, 'standard_fonts') + '/',
    cMapUrl: path.join(pdfAssets, 'cmaps') + '/',
    cMapPacked: true
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > limits.maxPages) throw new AppError('DOCUMENT_LIMIT_EXCEEDED');
    let raw = '';
    let empty = 0;
    let imagePages = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      if (n > 1) raw += '\n\n';
      const { items } = await page.getTextContent({ disableNormalization: true });
      const value = pageText(items, limits.maxChars - raw.length);
      if (!value.trim()) {
        empty++;
        // A blank text layer alone does not establish that a page is scanned.
        const { fnArray } = await page.getOperatorList();
        if (fnArray.some(op => op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject)
            && !fnArray.includes(OPS.showText)) imagePages++;
      }
      raw += value;
      page.cleanup();
    }
    if (imagePages === pdf.numPages) throw new AppError('SCANNED_DOCUMENT_UNSUPPORTED');
    return { raw, pageCount: pdf.numPages, warnings: empty ? ['PAGES_WITHOUT_TEXT'] : [] };
  } finally {
    await task.destroy();
  }
};
