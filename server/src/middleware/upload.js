const multer = require('multer');
const ApiError = require('../utils/ApiError');

/** Allowed MIME types for file uploads */
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        `File type ${file.mimetype} is not allowed. Allowed types: JPEG, PNG, GIF, WebP, PDF, DOC, DOCX.`
      ),
      false
    );
  }
};

/** Upload middleware: max 10 MB per file */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

module.exports = upload;
