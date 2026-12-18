const JSZip = require('jszip');
const { docx } = require('../resumeSamples');

const lines = [
  'José García • Müller François – भारत हिन्दी 東京 中文 العربية',
  '2022–2025 • Reduced costs by ₹2,50,000 and €80,000 (£45,000).',
  '• C++ C# .NET Node.js React.js CI/CD Python 3.12 HTML5 PostgreSQL',
  '• Improved availability to 99.9% for 10,000+ users.'
];

async function word(paragraphs = lines) {
  const zip = await JSZip.loadAsync(docx);
  const xml = paragraphs.map(line => '<w:p><w:r><w:t>' + line + '</w:t></w:r></w:p>').join('');
  zip.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body>' + xml + '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Table text</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>');
  return zip.generateAsync({ type: 'nodebuffer' });
}

// WinAnsi maps the escaped octets to é, an en dash and the euro symbol.
const first = 'Jos\\351 2022\\2262025 improved performance by 35% and saved \\20080,000 for the team.';
function pdf(pages = [first, 'Second page']) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, i) => (5 + i * 2) + ' 0 R').join(' ') + '] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length 1 >>\nstream\nA\nendstream'
  ];
  for (const line of pages) {
    const stream = line === null ? 'q 500 0 0 700 0 0 cm /Img Do Q\n'
      : 'BT /F 10 Tf 20 700 Td (' + line + ') Tj ET\n';
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 620 800] /Resources << /Font << /F 3 0 R >> /XObject << /Img 4 0 R >> >> /Contents ' + (objects.length + 2) + ' 0 R >>');
    objects.push('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream');
  }
  let data = '%PDF-1.4\n';
  const count = objects.length + 1;
  let table = 'xref\n0 ' + count + '\n0000000000 65535 f \n';
  objects.forEach((obj, i) => {
    table += String(data.length).padStart(10, '0') + ' 00000 n \n';
    data += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  return Buffer.from(data + table + 'trailer\n<< /Size ' + count + ' /Root 1 0 R >>\nstartxref\n' + data.length + '\n%%EOF\n');
}

module.exports = { lines, word, pdf, first };
