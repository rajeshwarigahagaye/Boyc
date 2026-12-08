import { useState, useEffect, useRef } from 'react';
import { getFriendlyApiError, uploadsAPI } from '../../../services/api';
import StarRating from './StarRating';
import './ReviewForm.css';

const WATCH_STATUSES = [
  { value: 'completed', label: 'Completed' },
  { value: 'watching', label: 'Watching' },
  { value: 'plan_to_watch', label: 'Plan to Watch' },
  { value: 'dropped', label: 'Dropped' },
];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ReviewForm = ({ onSubmit, initialData = null, submitLabel = 'Add Review' }) => {
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imageError, setImageError] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [genre, setGenre] = useState('');
  const [dramaOrigin, setDramaOrigin] = useState('');
  const [numberOfEP, setNumberOfEP] = useState('');
  const [description, setDescription] = useState('');
  const [yourPOV, setYourPOV] = useState('');
  const [rating, setRating] = useState(0);
  const [watchStatus, setWatchStatus] = useState('completed');
  const [watchStatusTouched, setWatchStatusTouched] = useState(false);
  const [watchedEpisodes, setWatchedEpisodes] = useState('');
  const fileInputRef = useRef(null);
  const uploadControllerRef = useRef(null);
  const requestIdRef = useRef(null);
  const objectUrlRef = useRef(null);

  useEffect(() => {
    if (!initialData) return;
    setName(initialData.name || '');
    setImageUrl(initialData.imageUrl || '');
    setImagePreview(initialData.imageUrl || '');
    setGenre(initialData.genre || '');
    setDramaOrigin(initialData.dramaOrigin || '');
    setNumberOfEP(initialData.numberOfEP?.toString() || '');
    setDescription(initialData.description || '');
    setYourPOV(initialData.yourPOV || '');
    setRating(initialData.rating || 0);
    setWatchStatus(initialData.watchStatus || 'completed');
    setWatchStatusTouched(true);
    setWatchedEpisodes(initialData.watchedEpisodes?.toString() || '');
  }, [initialData]);

  useEffect(() => () => {
    uploadControllerRef.current?.abort();
    uploadControllerRef.current = null;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  const hasAnyReviewField = Boolean(
    name.trim() || imageUrl.trim() || genre.trim() || dramaOrigin.trim() ||
    numberOfEP || watchedEpisodes || description.trim() || yourPOV.trim() ||
    rating > 0 || watchStatusTouched
  );
  const isFormValid = hasAnyReviewField;
  const isBusy = isUploading || isSubmitting;

  const clearLocalPreview = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const handleImageUrlChange = (event) => {
    uploadControllerRef.current?.abort();
    uploadControllerRef.current = null;
    setIsUploading(false);
    setUploadProgress(null);
    setUploadError('');
    clearLocalPreview();
    const url = event.target.value;
    setImageUrl(url);
    setImagePreview(url.trim());
    setImageError(false);
  };

  const handleFileSelection = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadError('Choose a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setUploadError('Poster image must be 5 MB or smaller.');
      return;
    }

    uploadControllerRef.current?.abort();
    clearLocalPreview();
    const localPreview = URL.createObjectURL(file);
    objectUrlRef.current = localPreview;
    setImageUrl('');
    setImagePreview(localPreview);
    setImageError(false);
    setUploadError('');
    setUploadProgress(0);
    setIsUploading(true);

    const controller = new AbortController();
    uploadControllerRef.current = controller;
    try {
      const response = await uploadsAPI.uploadPoster(file, {
        signal: controller.signal,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        }
      });
      setImageUrl(response.data.imageUrl);
      setImagePreview(response.data.imageUrl);
      setImageError(false);
      clearLocalPreview();
      setUploadProgress(100);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') {
        const serviceMessage = error.response?.status === 503
          ? error.response.data?.error
          : null;
        setUploadError(serviceMessage || getFriendlyApiError(error, 'Poster upload failed. Please try again.'));
      }
    } finally {
      if (uploadControllerRef.current === controller) {
        uploadControllerRef.current = null;
        setIsUploading(false);
      }
    }
  };

  const removeImage = () => {
    uploadControllerRef.current?.abort();
    uploadControllerRef.current = null;
    setIsUploading(false);
    setUploadProgress(null);
    setUploadError('');
    setImageUrl('');
    setImagePreview('');
    setImageError(false);
    clearLocalPreview();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isFormValid || isBusy) return;

    const reviewData = {
      name: name.trim(),
      imageUrl: imageUrl.trim(),
      genre: genre.trim(),
      dramaOrigin: dramaOrigin.trim(),
      numberOfEP: numberOfEP !== '' ? parseInt(numberOfEP, 10) : undefined,
      description: description.trim(),
      yourPOV: yourPOV.trim(),
      rating: rating > 0 ? rating : undefined,
      watchStatus: watchStatusTouched ? watchStatus : undefined,
      watchedEpisodes: watchedEpisodes !== '' ? parseInt(watchedEpisodes, 10) : undefined,
      timestamp: initialData ? initialData.timestamp : Date.now(),
    };

    setIsSubmitting(true);
    if (!requestIdRef.current) {
      requestIdRef.current = globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
    try {
      const result = onSubmit(reviewData, requestIdRef.current);
      const submissionResult = result && typeof result.then === 'function' ? await result : result;
      if (submissionResult === false) return;

      requestIdRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
      setImagePreview('');
      setImageError(false);
      setUploadError('');
      setUploadProgress(null);
      clearLocalPreview();
      if (!initialData) {
        setName('');
        setImageUrl('');
        setGenre('');
        setDramaOrigin('');
        setNumberOfEP('');
        setDescription('');
        setYourPOV('');
        setRating(0);
        setWatchStatus('completed');
        setWatchStatusTouched(false);
        setWatchedEpisodes('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h2 className="form-title">{submitLabel === 'Add Review' ? 'Add Drama Review' : 'Edit Drama Review'}</h2>

      <div className="form-group">
        <label htmlFor="rf-name">Drama Name</label>
        <input
          id="rf-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter drama title"
          maxLength={120}
          disabled={isBusy}
        />
        <span className="char-count">{name.length}/120</span>
      </div>

      <div className="form-group">
        <label htmlFor="rf-imageUrl">Poster Image URL</label>
        <input
          id="rf-imageUrl"
          type="url"
          value={imageUrl}
          onChange={handleImageUrlChange}
          placeholder="https://example.com/poster.jpg"
          disabled={isBusy}
        />
        <div className="poster-upload-actions">
          <input
            ref={fileInputRef}
            id="rf-poster-file"
            className="poster-file-input"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileSelection}
            aria-label="Choose a poster image from your device"
          />
          <button
            type="button"
            className="poster-upload-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSubmitting}
          >
            {imagePreview ? 'Replace Image' : 'Choose from Device'}
          </button>
          {imagePreview && !isSubmitting && (
            <button type="button" className="poster-remove-btn" onClick={removeImage} disabled={isSubmitting}>
              {isUploading ? 'Cancel Upload' : 'Remove Image'}
            </button>
          )}
        </div>
        <span className="poster-upload-hint">JPG, PNG, or WEBP · Maximum 5 MB</span>
        {isUploading && (
          <div className="poster-upload-progress" role="status" aria-live="polite">
            <span>Uploading poster… {uploadProgress ?? 0}%</span>
            <progress value={uploadProgress ?? 0} max="100" aria-label="Poster upload progress" />
          </div>
        )}
        {uploadError && <p className="poster-upload-error" role="alert">{uploadError}</p>}
        {imagePreview && (
          <div className="image-preview-wrapper">
            {!imageError ? (
              <img
                src={imagePreview}
                alt="Poster preview"
                className="image-preview"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="image-preview-error">Could not load image — check the URL</div>
            )}
          </div>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="rf-genre">Genre</label>
          <input id="rf-genre" type="text" value={genre} onChange={(event) => setGenre(event.target.value)} placeholder="e.g. Romance, Thriller" disabled={isBusy} />
        </div>
        <div className="form-group">
          <label htmlFor="rf-dramaOrigin">Drama Origin</label>
          <input id="rf-dramaOrigin" type="text" value={dramaOrigin} onChange={(event) => setDramaOrigin(event.target.value)} placeholder="e.g. Korean, Japanese" disabled={isBusy} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="rf-numberOfEP">Total Episodes</label>
          <input id="rf-numberOfEP" type="number" min="1" max="1000" value={numberOfEP} onChange={(event) => setNumberOfEP(event.target.value)} placeholder="e.g. 16" disabled={isBusy} />
        </div>
        <div className="form-group">
          <label htmlFor="rf-watchedEP">Episodes Watched</label>
          <input id="rf-watchedEP" type="number" min="0" max={numberOfEP || undefined} value={watchedEpisodes} onChange={(event) => setWatchedEpisodes(event.target.value)} placeholder="e.g. 8" disabled={isBusy} />
          {numberOfEP && watchedEpisodes && (
            <div className="progress-bar-wrapper">
              <div className="progress-bar-fill" style={{ width: `${Math.min(100, (parseInt(watchedEpisodes, 10) / parseInt(numberOfEP, 10)) * 100)}%` }} />
            </div>
          )}
        </div>
      </div>

      <div className="form-group">
        <label>Watch Status</label>
        <div className="watch-status-group">
          {WATCH_STATUSES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`status-btn ${watchStatus === value ? 'active' : ''}`}
              onClick={() => {
                setWatchStatus(value);
                setWatchStatusTouched(true);
              }}
              disabled={isBusy}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="rf-description">Description</label>
        <textarea id="rf-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Brief description of the drama..." rows="3" maxLength={500} disabled={isBusy} />
        <span className="char-count">{description.length}/500</span>
      </div>

      <div className="form-group">
        <label htmlFor="rf-yourPOV">Your Point of View</label>
        <textarea id="rf-yourPOV" value={yourPOV} onChange={(event) => setYourPOV(event.target.value)} placeholder="Share your thoughts and review..." rows="4" maxLength={1000} disabled={isBusy} />
        <span className="char-count">{yourPOV.length}/1000</span>
      </div>

      <div className="form-group">
        <label>Rating</label>
        <StarRating rating={rating} onRatingChange={setRating} />
      </div>

      <button type="submit" className="submit-btn" disabled={!isFormValid || isBusy}>
        {isUploading ? 'Uploading Poster…' : isSubmitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
};

export default ReviewForm;
