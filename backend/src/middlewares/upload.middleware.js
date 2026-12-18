const multer = require('multer');
const { multipart } = require('../config/document.config');
const { extension } = require('../utils/fileSignature');

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: multipart,
  fileFilter(req, file, cb) {
    try {
      extension(file.originalname);
    } catch (err) {
      return cb(err);
    }
    cb(null, true);
  }
});
