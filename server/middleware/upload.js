import multer from 'multer';
import { httpError } from '../lib/httpError.js';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB (Vercel rejects request bodies above ~4.5 MB)

const ALLOWED = {
  'application/pdf': { ext: '.pdf', kind: 'pdf' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: '.docx', kind: 'docx' },
};

// Keep the file in memory: serverless functions have no permanent disk,
// and we only need the extracted text, not the file itself.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(req, file, cb) {
    const type = ALLOWED[file.mimetype];
    // Check BOTH the MIME type and the extension.
    if (!type || !file.originalname.toLowerCase().endsWith(type.ext)) {
      return cb(httpError(400, 'Please upload a PDF or DOCX file'));
    }
    file.kind = type.kind;
    cb(null, true);
  },
});

// Accept one file in the "cv" form field, with friendly error messages.
export function uploadCv(req, res, next) {
  upload.single('cv')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(httpError(400, 'File is too large (max 2 MB)'));
    if (err) return next(err.status ? err : httpError(400, err.message));
    if (!req.file) return next(httpError(400, 'Please choose a CV file to upload'));
    next();
  });
}
