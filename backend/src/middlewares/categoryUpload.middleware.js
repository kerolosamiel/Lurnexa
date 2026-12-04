const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads/categories');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only jpg, jpeg, png, and webp images are allowed');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function stageCategoryImageUpload(req, res, next) {
  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  return memoryUpload.single('image')(req, res, (err) => {
    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Validation failed',
        errors: { image: ['Image size must not exceed 5MB'] },
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      data: null,
      message: err.message || 'Image upload failed',
      errors: { image: [err.message || 'Image upload failed'] },
    });
  });
}

async function persistStagedCategoryImage(file) {
  if (!file || !file.buffer) return null;

  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
  const safeName = `cat-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, safeName);

  await fs.promises.writeFile(fullPath, file.buffer);
  return `/uploads/categories/${safeName}`;
}

module.exports = {
  stageCategoryImageUpload,
  persistStagedCategoryImage,
  UPLOAD_DIR,
};
