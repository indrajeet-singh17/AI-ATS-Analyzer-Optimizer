const fs = require('node:fs');
const path = require('node:path');
const docx = fs.readFileSync(path.resolve(__dirname, '../../../sample_resume.docx'));
const text = 'Reviewed reports and prepared monthly summaries for the operations team.';

// One ASCII page with a real cross-reference table. No binary fixture on disk.
function makePdf(content = text, padding = 220) {
  const stream = 'BT /F1 11 Tf 40 740 Td (' + content + ') Tj ET\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream'
  ];
  let pdf = '%PDF-1.4\n';
  let table = 'xref\n0 6\n0000000000 65535 f \n';
  objects.forEach((body, i) => {
    table += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
  });
  // Separate the objects and xref for compatibility with the bundled PDF.js reader.
  pdf += '% synthetic fixture padding\n'.repeat(padding);
  return Buffer.from(pdf + table + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF\n');
}

module.exports = { docx, text, makePdf };
