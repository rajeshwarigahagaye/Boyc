import { useState, useEffect } from 'react';
import StarRating from './StarRating';
import './ReviewForm.css';

const WATCH_STATUSES = [
  { value: 'completed',     label: '✅ Completed' },
  { value: 'watching',      label: '▶️ Watching' },
  { value: 'plan_to_watch', label: '📋 Plan to Watch' },
  { value: 'dropped',       label: '❌ Dropped' },
];

const ReviewForm = ({ onSubmit, initialData = null, submitLabel = 'Add Review' }) => {
  const [name,            setName]            = useState('');
  const [imageUrl,        setImageUrl]        = useState('');
  const [imagePreview,    setImagePreview]    = useState(false);
  const [imageError,      setImageError]      = useState(false);
  const [genre,           setGenre]           = useState('');
  const [dramaOrigin,     setDramaOrigin]     = useState('');
  const [numberOfEP,      setNumberOfEP]      = useState('');
  const [description,     setDescription]     = useState('');
  const [yourPOV,         setYourPOV]         = useState('');
  const [rating,          setRating]          = useState(0);
  const [watchStatus,     setWatchStatus]     = useState('completed');
  const [watchedEpisodes, setWatchedEpisodes] = useState('');

  // Populate form when editing an existing review
  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setImageUrl(initialData.imageUrl || '');
      setGenre(initialData.genre || '');
      setDramaOrigin(initialData.dramaOrigin || '');
      setNumberOfEP(initialData.numberOfEP?.toString() || '');
      setDescription(initialData.description || '');
      setYourPOV(initialData.yourPOV || '');
      setRating(initialData.rating || 0);
      setWatchStatus(initialData.watchStatus || 'completed');
      setWatchedEpisodes(initialData.watchedEpisodes?.toString() || '');
      if (initialData.imageUrl) setImagePreview(true);
    }
  }, [initialData]);

  const isFormValid =
    name.trim() && imageUrl.trim() && genre.trim() &&
    dramaOrigin.trim() && numberOfEP && description.trim() &&
    yourPOV.trim() && rating > 0;

  const handleImageUrlChange = (e) => {
    const url = e.target.value;
    setImageUrl(url);
    setImageError(false);
    setImagePreview(url.trim().length > 0);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    const reviewData = {
      name:            name.trim(),
      imageUrl:        imageUrl.trim(),
      genre:           genre.trim(),
      dramaOrigin:     dramaOrigin.trim(),
      numberOfEP:      parseInt(numberOfEP),
      description:     description.trim(),
      yourPOV:         yourPOV.trim(),
      rating,
      watchStatus,
      watchedEpisodes: watchedEpisodes ? parseInt(watchedEpisodes) : 0,
      timestamp:       initialData ? initialData.timestamp : Date.now(),
    };

    onSubmit(reviewData);

    if (!initialData) {
      setName(''); setImageUrl(''); setGenre(''); setDramaOrigin('');
      setNumberOfEP(''); setDescription(''); setYourPOV(''); setRating(0);
      setWatchStatus('completed'); setWatchedEpisodes('');
      setImagePreview(false); setImageError(false);
    }
  };

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h2 className="form-title">{submitLabel === 'Add Review' ? 'Add Drama Review' : 'Edit Drama Review'}</h2>

      {/* Drama Name */}
      <div className="form-group">
        <label htmlFor="rf-name">Drama Name</label>
        <input
          id="rf-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter drama title"
          maxLength={120}
        />
        <span className="char-count">{name.length}/120</span>
      </div>

      {/* Image URL + Preview */}
      <div className="form-group">
        <label htmlFor="rf-imageUrl">Poster Image URL</label>
        <input
          id="rf-imageUrl"
          type="url"
          value={imageUrl}
          onChange={handleImageUrlChange}
          placeholder="https://example.com/poster.jpg"
        />
        {imagePreview && (
          <div className="image-preview-wrapper">
            {!imageError ? (
              <img
                src={imageUrl}
                alt="Poster preview"
                className="image-preview"
                onError={() => { setImageError(true); }}
              />
            ) : (
              <div className="image-preview-error">⚠️ Could not load image — check the URL</div>
            )}
          </div>
        )}
      </div>

      {/* Genre + Origin */}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="rf-genre">Genre</label>
          <input
            id="rf-genre"
            type="text"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="e.g. Romance, Thriller"
          />
        </div>
        <div className="form-group">
          <label htmlFor="rf-dramaOrigin">Drama Origin</label>
          <input
            id="rf-dramaOrigin"
            type="text"
            value={dramaOrigin}
            onChange={(e) => setDramaOrigin(e.target.value)}
            placeholder="e.g. Korean, Japanese"
          />
        </div>
      </div>

      {/* Episodes + Watched */}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="rf-numberOfEP">Total Episodes</label>
          <input
            id="rf-numberOfEP"
            type="number"
            min="1"
            value={numberOfEP}
            onChange={(e) => setNumberOfEP(e.target.value)}
            placeholder="e.g. 16"
          />
        </div>
        <div className="form-group">
          <label htmlFor="rf-watchedEP">Episodes Watched</label>
          <input
            id="rf-watchedEP"
            type="number"
            min="0"
            max={numberOfEP || undefined}
            value={watchedEpisodes}
            onChange={(e) => setWatchedEpisodes(e.target.value)}
            placeholder="e.g. 8"
          />
          {numberOfEP && watchedEpisodes && (
            <div className="progress-bar-wrapper">
              <div
                className="progress-bar-fill"
                style={{ width: `${Math.min(100, (parseInt(watchedEpisodes) / parseInt(numberOfEP)) * 100)}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Watch Status */}
      <div className="form-group">
        <label>Watch Status</label>
        <div className="watch-status-group">
          {WATCH_STATUSES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`status-btn ${watchStatus === value ? 'active' : ''}`}
              onClick={() => setWatchStatus(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div className="form-group">
        <label htmlFor="rf-description">Description</label>
        <textarea
          id="rf-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of the drama..."
          rows="3"
          maxLength={500}
        />
        <span className="char-count">{description.length}/500</span>
      </div>

      {/* POV */}
      <div className="form-group">
        <label htmlFor="rf-yourPOV">Your Point of View</label>
        <textarea
          id="rf-yourPOV"
          value={yourPOV}
          onChange={(e) => setYourPOV(e.target.value)}
          placeholder="Share your thoughts and review..."
          rows="4"
          maxLength={1000}
        />
        <span className="char-count">{yourPOV.length}/1000</span>
      </div>

      {/* Rating */}
      <div className="form-group">
        <label>Rating</label>
        <StarRating rating={rating} onRatingChange={setRating} />
      </div>

      <button type="submit" className="submit-btn" disabled={!isFormValid}>
        {submitLabel}
      </button>
    </form>
  );
};

export default ReviewForm;
