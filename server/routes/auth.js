import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import User from '../models/User.js';
import { sendPasswordResetEmail, isEmailConfigured } from '../services/email.js';
import { isDatabaseUnavailableError, logSafeError } from '../utils/errors.js';

const router = express.Router();
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many password reset attempts. Please try again later.' }
});
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isStrongPassword = (password) =>
  typeof password === 'string' && password.length >= 8 && password.length <= 128 &&
  /[a-z]/.test(password) && /[A-Z]/.test(password) && /[0-9]/.test(password);
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const genericResetMessage = 'If an account exists for that email, a password reset link will be sent.';
const resetUnavailableMessage = 'Password reset is temporarily unavailable. Please try again later.';
const databaseUnavailableMessage = 'Authentication services are temporarily unavailable. Please try again later.';

const respondToAuthFailure = (res, error, operation, fallbackMessage) => {
  if (isDatabaseUnavailableError(error)) {
    logSafeError(`${operation} database failure:`, error);
    return res.status(503).json({ error: databaseUnavailableMessage });
  }
  logSafeError(`${operation} failed:`, error);
  return res.status(500).json({ error: fallbackMessage });
};

router.post('/register', async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!username || !email || !password || !confirmPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (username.length < 3 || username.length > 40) {
      return res.status(400).json({ error: 'Username must be between 3 and 40 characters' });
    }
    if (!emailPattern.test(email) || email.length > 254) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: 'Password must be 8–128 characters and include upper-case, lower-case, and a number.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      if (existingUser.username === username) {
        return res.status(409).json({ error: 'Username already taken' });
      }
    }

    const user = new User({ username, email, password });
    await user.save();
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        primaryColor: user.primaryColor,
        secondaryColor: user.secondaryColor
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = error.keyPattern?.email ? 'Email' : error.keyPattern?.username ? 'Username' : 'Username or email';
      return res.status(409).json({ error: `${field} is already in use` });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: 'Please check your account details and try again.' });
    }
    respondToAuthFailure(res, error, 'Registration', 'Unable to create your account. Please try again.');
  }
});

router.post('/login', async (req, res) => {
  try {
    const identifier = typeof req.body.identifier === 'string'
      ? req.body.identifier.trim()
      : typeof req.body.username === 'string'
        ? req.body.username.trim()
        : typeof req.body.email === 'string'
          ? req.body.email.trim()
          : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!identifier || !password) return res.status(400).json({ error: 'Username or email and password are required' });
    if (identifier.includes('@') && (!emailPattern.test(identifier) || identifier.length > 254)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const user = await User.findOne(identifier.includes('@')
      ? { email: identifier.toLowerCase() }
      : { username: identifier });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid username/email or password' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        primaryColor: user.primaryColor,
        secondaryColor: user.secondaryColor
      }
    });
  } catch (error) {
    respondToAuthFailure(res, error, 'Login', 'Unable to sign in. Please try again.');
  }
});

router.post('/forgot-password', passwordResetLimiter, async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (!isEmailConfigured()) {
    return res.status(503).json({ error: resetUnavailableMessage });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) return res.json({ message: genericResetMessage });

    const resetToken = randomBytes(32).toString('hex');
    user.resetTokenHash = hashToken(resetToken);
    user.resetTokenExpiresAt = new Date(Date.now() + 20 * 60 * 1000);
    await user.save();

    try {
      await sendPasswordResetEmail(user, resetToken);
    } catch (error) {
      user.resetTokenHash = undefined;
      user.resetTokenExpiresAt = undefined;
      await user.save();
      logSafeError('Password reset email delivery failed:', error);
      return res.status(503).json({ error: resetUnavailableMessage });
    }
    res.json({ message: genericResetMessage });
  } catch (error) {
    logSafeError('Password reset request failed:', error);
    res.status(503).json({ error: resetUnavailableMessage });
  }
});

router.get('/reset-password/:token', passwordResetLimiter, async (req, res) => {
  const token = req.params.token;
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
  }
  try {
    const user = await User.findOne({
      resetTokenHash: hashToken(token),
      resetTokenExpiresAt: { $gt: new Date() }
    }).select('+resetTokenHash +resetTokenExpiresAt');
    if (!user) return res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
    res.json({ valid: true });
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      logSafeError('Password reset token database failure:', error);
      return res.status(503).json({ error: resetUnavailableMessage });
    }
    logSafeError('Password reset token validation failed:', error);
    res.status(500).json({ error: 'Unable to validate password reset link' });
  }
});

router.post('/reset-password', passwordResetLimiter, async (req, res) => {
  const { token, password, confirmPassword } = req.body;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
  }
  if (!isStrongPassword(password)) {
    return res.status(400).json({ error: 'Password must be 8–128 characters and include upper-case, lower-case, and a number.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  try {
    const updatedUser = await User.updateOne({
      resetTokenHash: hashToken(token),
      resetTokenExpiresAt: { $gt: new Date() }
    }, {
      $set: {
        password: await bcrypt.hash(password, 10),
        updatedAt: new Date()
      },
      $unset: {
        resetTokenHash: 1,
        resetTokenExpiresAt: 1
      }
    }, { runValidators: true });
    if (updatedUser.modifiedCount !== 1) {
      return res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
    }
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      logSafeError('Password reset database failure:', error);
      return res.status(503).json({ error: resetUnavailableMessage });
    }
    logSafeError('Password reset failed:', error);
    res.status(500).json({ error: 'Unable to update password' });
  }
});

export default router;
