import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import reviewRoutes from './routes/reviews.js';
import userRoutes from './routes/users.js';
import uploadRoutes from './routes/uploads.js';
import { logSafeError } from './utils/errors.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://rajeshwarigahagaye.github.io'
];
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(new URL(process.env.FRONTEND_URL).origin);
}

// Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
  app.use('/uploads', express.static(path.join(serverDirectory, 'uploads'), {
    index: false,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff')
  }));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/users', userRoutes);
app.use('/api/uploads', uploadRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'The requested API endpoint was not found.' });
});

app.use((err, req, res, _next) => {
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500
    ? err.status
    : 500;
  const message = status === 413
    ? 'The request is too large.'
    : status === 400
      ? 'The request could not be understood.'
      : 'Something went wrong. Please try again later.';
  logSafeError('Unhandled request error:', err);
  res.status(status).json({ error: message });
});

// MongoDB Connection
const uri = process.env.MONGODB_URI;
if (!uri || !process.env.JWT_SECRET) {
  const missing = [
    !uri ? 'MONGODB_URI' : null,
    !process.env.JWT_SECRET ? 'JWT_SECRET' : null
  ].filter(Boolean);
  console.error(`Server configuration is incomplete. Set: ${missing.join(', ')}.`);
  process.exit(1);
}

mongoose
  .connect(uri)
  .then(() => {
    app.listen(PORT, () => {
     console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    logSafeError('MongoDB connection failed:', error);
    process.exit(1);
  });
