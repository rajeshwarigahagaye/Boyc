import express from 'express';
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import { authMiddleware } from '../middleware/auth.js';
import { logSafeError } from '../utils/errors.js';

const router = express.Router();
const editableFields = [
  'name', 'imageUrl', 'genre', 'dramaOrigin', 'numberOfEP', 'description',
  'yourPOV', 'rating', 'watchStatus', 'isFavorite', 'rewatchCount',
  'watchedEpisodes'
];
const watchStatuses = ['watching', 'completed', 'dropped', 'plan_to_watch'];
const hasValue = (value) => value !== undefined && value !== null && value !== '';

const validateReview = (data) => {
  const { name, imageUrl, genre, dramaOrigin, numberOfEP, rating } = data;
  if (hasValue(name) && (typeof name !== 'string' || name.trim().length > 120)) {
    return 'Drama name must be 120 characters or fewer';
  }
  if (hasValue(imageUrl)) {
    if (typeof imageUrl !== 'string' || imageUrl.length > 2048) {
      return 'Poster image URL must be 2048 characters or fewer';
    }
    try {
      const url = new URL(imageUrl);
      if (!['http:', 'https:'].includes(url.protocol)) return 'Poster URL must use HTTP or HTTPS';
    } catch {
      return 'A valid poster image URL is required';
    }
  }
  if (hasValue(genre) && (typeof genre !== 'string' || genre.trim().length > 100)) {
    return 'Genre must be 100 characters or fewer';
  }
  if (hasValue(dramaOrigin) && (typeof dramaOrigin !== 'string' || dramaOrigin.trim().length > 100)) {
    return 'Drama origin must be 100 characters or fewer';
  }
  if (hasValue(numberOfEP) &&
      (!Number.isInteger(Number(numberOfEP)) || Number(numberOfEP) < 1 || Number(numberOfEP) > 1000)) {
    return 'Total episodes must be between 1 and 1000';
  }
  if (hasValue(rating) &&
      (!Number.isInteger(Number(rating)) || Number(rating) < 0 || Number(rating) > 10)) {
    return 'Rating must be an integer between 0 and 10';
  }
  if (data.watchStatus !== undefined && !watchStatuses.includes(data.watchStatus)) {
    return 'Watch status is invalid';
  }
  if (hasValue(data.watchedEpisodes) &&
      (!Number.isInteger(Number(data.watchedEpisodes)) ||
       Number(data.watchedEpisodes) < 0 ||
       (hasValue(numberOfEP) && Number(data.watchedEpisodes) > Number(numberOfEP)))) {
    return 'Episodes watched must be between 0 and total episodes';
  }
  if (data.description !== undefined &&
      (typeof data.description !== 'string' || data.description.length > 500)) {
    return 'Description must be 500 characters or fewer';
  }
  if (data.yourPOV !== undefined &&
      (typeof data.yourPOV !== 'string' || data.yourPOV.length > 1000)) {
    return 'Review must be 1000 characters or fewer';
  }
  if (data.rewatchCount !== undefined &&
      (!Number.isInteger(Number(data.rewatchCount)) || Number(data.rewatchCount) < 0)) {
    return 'Rewatch count must be a non-negative integer';
  }
  if (data.isFavorite !== undefined && typeof data.isFavorite !== 'boolean') {
    return 'Favorite value must be boolean';
  }
  return null;
};

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.userId }).sort({ timestamp: -1 });
    res.json(reviews);
  } catch (error) {
    logSafeError('Fetch reviews failed:', error);
    res.status(500).json({ error: 'Unable to load reviews' });
  }
});

router.post('/', async (req, res) => {
  try {
    const data = Object.fromEntries(
      editableFields.filter((field) => req.body[field] !== undefined)
        .map((field) => {
          const value = req.body[field];
          return [field, typeof value === 'string' ? value.trim() : value];
        })
        .filter(([field, value]) => {
          if (!hasValue(value)) return false;
          if (field === 'rating' && Number(value) === 0) return false;
          return true;
        })
    );
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Enter at least one review field before submitting' });
    }
    const validationError = validateReview(data);
    if (validationError) return res.status(400).json({ error: validationError });

    const requestId = typeof req.body.requestId === 'string' ? req.body.requestId.trim() : '';
    if (!requestId || requestId.length > 100) {
      return res.status(400).json({ error: 'Invalid request identifier' });
    }

    const review = new Review({ ...data, userId: req.userId, requestId });
    await review.save();
    res.status(201).json(review);
  } catch (error) {
    if (error.code === 11000 && req.body.requestId) {
      try {
        const existingReview = await Review.findOne({
          userId: req.userId,
          requestId: req.body.requestId
        });
        if (existingReview) return res.status(200).json(existingReview);
      } catch (lookupError) {
        logSafeError('Review idempotency lookup failed:', lookupError);
        return res.status(500).json({ error: 'Unable to confirm whether the review was saved. Please refresh and try again.' });
      }
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: 'Review data is invalid' });
    }
    logSafeError('Create review failed:', error);
    res.status(500).json({ error: 'Unable to save review' });
  }
});

router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid review ID' });
  }
  try {
    const updates = Object.fromEntries(
      editableFields.filter((field) => req.body[field] !== undefined)
        .map((field) => [field, req.body[field]])
    );
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid review fields were provided' });
    }

    const currentReview = await Review.findOne({ _id: req.params.id, userId: req.userId });
    if (!currentReview) return res.status(404).json({ error: 'Review not found' });

    const validationError = validateReview({ ...currentReview.toObject(), ...updates });
    if (validationError) return res.status(400).json({ error: validationError });

    Object.assign(currentReview, updates);
    await currentReview.save();
    res.json(currentReview);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: 'Review data is invalid' });
    }
    logSafeError('Update review failed:', error);
    res.status(500).json({ error: 'Unable to update review' });
  }
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid review ID' });
  }
  try {
    const review = await Review.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });
    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    logSafeError('Delete review failed:', error);
    res.status(500).json({ error: 'Unable to delete review' });
  }
});

router.get('/search', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query) return res.json([]);
  try {
    const reviews = await Review.find({
      userId: req.userId,
      $text: { $search: query }
    });
    res.json(reviews);
  } catch (error) {
    logSafeError('Search reviews failed:', error);
    res.status(500).json({ error: 'Unable to search reviews' });
  }
});

export default router;
