const AppError = require('../errors/AppError');
const { mime } = require('../config/document.config');

function extension(name) {
  const ext = /\.(pdf|docx)$/i.exec(name)?.[1].toLowerCase();
  if (!ext) throw new AppError(/\.doc$/i.test(name) ? 'LEGACY_DOC' : 'UNSUPPORTED_FILE_TYPE');
  return ext;
}

function identify({ originalname, mimetype, buffer }) {
  const ext = extension(originalname);
  if (!buffer.length) throw new AppError('EMPTY_FILE');
  const type = mimetype?.toLowerCase();
  if (type && type !== 'application/octet-stream' && type !== mime[ext]) {
    throw new AppError('FILE_TYPE_MISMATCH');
  }
  const pdf = buffer.toString('latin1', 0, 5) === '%PDF-';
  const zip = buffer.toString('latin1', 0, 4) === 'PK\x03\x04';
  if (!pdf && !zip) throw new AppError('INVALID_DOCUMENT');
  if ((ext === 'pdf') !== pdf) throw new AppError('FILE_TYPE_MISMATCH');
  if (pdf) {
    const tail = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(buffer.subarray(-4096).toString('latin1'));
    const offset = Number(tail?.[1]);
    if (!/^%PDF-(1\.[0-7]|2\.0)\s/.test(buffer.toString('latin1', 0, 10))
        || !Number.isSafeInteger(offset) || offset >= buffer.length
        || !/^(xref\b|\d+\s+\d+\s+obj\b)/.test(buffer.toString('latin1', offset, offset + 64))) {
      throw new AppError('INVALID_DOCUMENT');
    }
  }
  return ext;
}

module.exports = { extension, identify };
