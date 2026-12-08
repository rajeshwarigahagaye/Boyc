import express from 'express';
import multer from 'multer';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { authMiddleware } from '../middleware/auth.js';
import { logSafeError } from '../utils/errors.js';

const router = express.Router();
const maxFileSize = 5 * 1024 * 1024;
const routeDirectory = path.dirname(fileURLToPath(import.meta.url));
const localPosterDirectory = path.resolve(routeDirectory, '..', 'uploads', 'posters');
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const imageExtensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSize, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new Error('Only JPG, PNG, and WEBP poster images are allowed'));
    }
    callback(null, true);
  }
});

const getImageType = (buffer) => {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return 'image/png';
  }
  if (buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
};

router.post('/poster', authMiddleware, (req, res) => {
  upload.single('poster')(req, res, async (uploadError) => {
    if (uploadError) {
      const tooLarge = uploadError instanceof multer.MulterError && uploadError.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        error: tooLarge ? 'Poster image must be 5 MB or smaller' : uploadError.message
      });
    }
    if (!req.file) return res.status(400).json({ error: 'Choose a poster image to upload' });
    if (getImageType(req.file.buffer) !== req.file.mimetype) {
      return res.status(400).json({ error: 'The selected file is not a valid JPG, PNG, or WEBP image' });
    }

    const cloudinarySettings = [
      process.env.CLOUDINARY_CLOUD_NAME,
      process.env.CLOUDINARY_API_KEY,
      process.env.CLOUDINARY_API_SECRET
    ];
    const cloudinaryConfigured = cloudinarySettings.every(Boolean);
    const isLocalDevelopment = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
    if (!cloudinaryConfigured && isLocalDevelopment) {
      const fileName = `${randomUUID()}.${imageExtensions[req.file.mimetype]}`;
      const filePath = path.join(localPosterDirectory, fileName);
      try {
        await mkdir(localPosterDirectory, { recursive: true });
        await writeFile(filePath, req.file.buffer, { flag: 'wx', mode: 0o644 });
        const origin = process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`;
        const imageUrl = new URL(`/uploads/posters/${fileName}`, origin).toString();
        return res.status(201).json({ imageUrl });
      } catch (error) {
        logSafeError('Local poster storage failed:', error);
        return res.status(500).json({ error: 'Unable to store poster image locally. Please try again.' });
      }
    }
    if (!cloudinaryConfigured) {
      return res.status(503).json({ error: 'Poster uploads are not configured on the server' });
    }

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true
    });

    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({
          folder: 'boyc/posters',
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
        }, (error, response) => error ? reject(error) : resolve(response));
        stream.end(req.file.buffer);
      });
      res.status(201).json({ imageUrl: result.secure_url });
    } catch (error) {
      logSafeError('Cloudinary poster upload failed:', error);
      res.status(502).json({ error: 'Unable to store poster image. Please try again.' });
    }
  });
});

export default router;
