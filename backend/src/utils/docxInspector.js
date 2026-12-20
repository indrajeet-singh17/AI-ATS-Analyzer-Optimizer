const { crc32 } = require('node:zlib');
const { fromBufferPromise } = require('yauzl');
const { SaxesParser } = require('saxes');
const { archive, mime } = require('../config/document.config');
const AppError = require('../errors/AppError');

const types = '[Content_Types].xml';
const rels = '_rels/.rels';
const document = 'word/document.xml';

function invalid() { throw new AppError('INVALID_DOCUMENT'); }
function limit() { throw new AppError('DOCUMENT_LIMIT_EXCEEDED'); }

function inspectXml(name, maxDepth) {
  const parser = new SaxesParser({ xmlns: true });
  let depth = 0;
  let found = false;
  parser.on('doctype', invalid);
  parser.on('opentag', tag => {
    if (++depth > maxDepth) limit();
    const attr = key => tag.attributes[key]?.value;
    if (name === types) {
      if (depth === 1 && tag.local !== 'Types') invalid();
      if (depth === 2 && tag.local === 'Override' && attr('PartName') === '/' + document
          && attr('ContentType') === mime.docx + '.main+xml') found = true;
      if (/macroEnabled|vbaProject/i.test(attr('ContentType') || '')) invalid();
    } else if (name === rels) {
      if (depth === 1 && tag.local !== 'Relationships') invalid();
      if (depth === 2 && tag.local === 'Relationship' && attr('Type')?.endsWith('/officeDocument')
          && [document, '/' + document].includes(attr('Target')) && attr('TargetMode') !== 'External') found = true;
    } else {
      if (depth === 1 && tag.local !== 'document') invalid();
      if (depth === 2 && tag.local === 'body' && tag.uri.endsWith('/main')) found = true;
    }
  });
  parser.on('closetag', () => { depth--; });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  return {
    write(chunk) { parser.write(decoder.decode(chunk, { stream: true })); },
    finish() {
      parser.write(decoder.decode()).close();
      if (!found) invalid();
    }
  };
}

module.exports = async function inspectDocx(buffer, limits = archive, signal) {
  let zip;
  try {
    signal?.throwIfAborted();
    zip = await fromBufferPromise(buffer, { strictFileNames: true, validateEntrySizes: true });
    signal?.throwIfAborted();
    if (zip.entryCount > limits.entries) limit();
    const required = new Set([types, rels, document]);
    const seen = new Set();
    let total = 0;
    for await (const entry of zip.eachEntry()) {
      signal?.throwIfAborted();
      const name = entry.fileName;
      const local = await zip.readLocalFileHeaderPromise(entry);
      if (!local.fileName.equals(entry.fileNameRaw) || seen.has(name) || entry.isEncrypted()
          || /[\0\\:]|(^|\/)\.{1,2}(\/|$)|\/\/|vbaProject\.bin$/i.test(name)
          || (entry.externalFileAttributes >>> 28) === 10) invalid();
      seen.add(name);
      if (entry.uncompressedSize > limits.entryBytes || total + entry.uncompressedSize > limits.totalBytes
          || entry.uncompressedSize > limits.expansionRatio * Math.max(1, entry.compressedSize)) limit();

      // Stream every entry, including media. Do not rely solely on ZIP metadata.
      const xml = required.delete(name) ? inspectXml(name, limits.xmlDepth) : null;
      const stream = await zip.openReadStreamPromise(entry);
      const abort = () => stream.destroy(signal.reason);
      signal?.addEventListener('abort', abort, { once: true });
      let bytes = 0;
      let checksum = 0;
      try {
        if (signal?.aborted) abort();
        for await (const chunk of stream) {
          signal?.throwIfAborted();
          bytes += chunk.length;
          total += chunk.length;
          if (bytes > limits.entryBytes || total > limits.totalBytes) limit();
          checksum = crc32(chunk, checksum);
          xml?.write(chunk);
        }
      } finally {
        signal?.removeEventListener('abort', abort);
      }
      if (bytes !== entry.uncompressedSize || checksum !== entry.crc32) invalid();
      xml?.finish();
    }
    if (required.size) invalid();
  } catch (err) {
    if (signal?.aborted) throw signal.reason;
    if (err instanceof AppError) throw err;
    invalid();
  } finally {
    zip?.close();
  }
};
