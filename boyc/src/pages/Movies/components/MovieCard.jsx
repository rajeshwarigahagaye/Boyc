import { useState } from 'react';
import { reviewsAPI } from '../../../services/api';
import ConfirmDialog from '../../../components/ConfirmDialog';
import './MovieCard.css';

const STATUS_LABELS = {
  watching:      { label: 'Watching',      color: '#4FC3F7' },
  completed:     { label: 'Completed',     color: '#81C784' },
  dropped:       { label: 'Dropped',       color: '#E57373' },
  plan_to_watch: { label: 'Plan to Watch', color: '#FFB74D' },
};

const MovieCard = ({ review, onDelete, onEdit, onUpdate, isLoggedIn }) => {
  const [imageError,   setImageError]   = useState(false);
  const [showModal,    setShowModal]    = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [isFavorite,   setIsFavorite]   = useState(review.isFavorite || false);
  const [rewatchCount, setRewatchCount] = useState(review.rewatchCount || 0);
  const [updating,     setUpdating]     = useState(false);

  const status = STATUS_LABELS[review.watchStatus] || STATUS_LABELS.completed;

  const renderStars = (rating) =>
    '★'.repeat(rating) + '☆'.repeat(10 - rating);

  const watchedPct =
    review.numberOfEP && review.watchedEpisodes
      ? Math.min(100, Math.round((review.watchedEpisodes / review.numberOfEP) * 100))
      : null;

  /* ── Toggle favorite ── */
  const handleFavorite = async (e) => {
    e.stopPropagation();
    if (!isLoggedIn || updating) return;
    const next = !isFavorite;
    setIsFavorite(next);
    setUpdating(true);
    try {
      await reviewsAPI.toggleFavorite(review._id || review.id, next);
      if (onUpdate) onUpdate({ ...review, isFavorite: next });
    } catch {
      setIsFavorite(!next); // revert
    } finally {
      setUpdating(false);
    }
  };

  /* ── Increment rewatch ── */
  const handleRewatch = async (e) => {
    e.stopPropagation();
    if (!isLoggedIn || updating) return;
    const next = rewatchCount + 1;
    setRewatchCount(next);
    setUpdating(true);
    try {
      await reviewsAPI.updateRewatch(review._id || review.id, next);
      if (onUpdate) onUpdate({ ...review, rewatchCount: next });
    } catch {
      setRewatchCount(rewatchCount); // revert
    } finally {
      setUpdating(false);
    }
  };

  /* ── Delete flow ── */
  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setShowConfirm(true);
  };

  const confirmDelete = () => {
    setShowConfirm(false);
    setShowModal(false);
    onDelete(review._id || review.id);
  };

  /* ── Edit flow ── */
  const handleEditClick = (e) => {
    e.stopPropagation();
    setShowModal(false);
    if (onEdit) onEdit(review);
  };

  return (
    <>
      {/* ─── Card ─── */}
      <div className="movie-card" onClick={() => setShowModal(true)} tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setShowModal(true)}
        aria-label={`View details for ${review.name}`}>

        <div className="card-image-container">
          {!imageError ? (
            <img src={review.imageUrl} alt={review.name} className="card-image"
              onError={() => setImageError(true)} loading="lazy" />
          ) : (
            <div className="image-placeholder" data-testid="image-placeholder">
              <span className="placeholder-text">{review.name}</span>
            </div>
          )}

          {/* Rating badge */}
          <div className="rating-badge">
            <span className="badge-stars">{renderStars(review.rating)}</span>
            <span className="badge-number">{review.rating}/10</span>
          </div>

          {/* Watch status chip */}
          <div className="status-chip" style={{ backgroundColor: status.color }}>
            {status.label}
          </div>

          {/* Favorite heart */}
          {isLoggedIn && (
            <button
              className={`fav-btn ${isFavorite ? 'active' : ''}`}
              onClick={handleFavorite}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              {isFavorite ? '❤️' : '🤍'}
            </button>
          )}
        </div>

        <div className="card-content">
          <h3 className="card-title">{review.name}</h3>

          {/* Episode progress bar */}
          {watchedPct !== null && (
            <div className="card-progress" title={`${review.watchedEpisodes}/${review.numberOfEP} episodes`}>
              <div className="card-progress-fill" style={{ width: `${watchedPct}%` }} />
            </div>
          )}
        </div>
      </div>

      {/* ─── Detail Modal ─── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content drama-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Close">×</button>

            <div className="modal-body">
              {/* Left: image */}
              <div className="modal-image-section">
                {!imageError ? (
                  <img src={review.imageUrl} alt={review.name} className="modal-image"
                    onError={() => setImageError(true)} />
                ) : (
                  <div className="modal-image-placeholder">
                    <span className="placeholder-text">{review.name}</span>
                  </div>
                )}

                {/* Rewatch counter */}
                {isLoggedIn && (
                  <div className="rewatch-section">
                    <span className="rewatch-label">🔁 Rewatched</span>
                    <span className="rewatch-count">{rewatchCount}×</span>
                    <button className="rewatch-btn" onClick={handleRewatch} disabled={updating}
                      title="I watched this again!">
                      + 1
                    </button>
                  </div>
                )}
              </div>

              {/* Right: details */}
              <div className="modal-details">
                <div className="modal-title-row">
                  <h2 className="modal-title">{review.name}</h2>
                  {isLoggedIn && (
                    <button
                      className={`modal-fav-btn ${isFavorite ? 'active' : ''}`}
                      onClick={handleFavorite}
                      aria-label="Toggle favorite"
                    >
                      {isFavorite ? '❤️' : '🤍'}
                    </button>
                  )}
                </div>

                {/* Status badge */}
                <div className="modal-status" style={{ borderColor: status.color, color: status.color }}>
                  {status.label}
                </div>

                {/* Rating */}
                <div className="modal-rating">
                  <span className="modal-stars">{renderStars(review.rating)}</span>
                  <span className="modal-rating-number">{review.rating}/10</span>
                </div>

                {/* Meta */}
                <div className="modal-meta">
                  <div className="meta-item">
                    <strong>Genre</strong>
                    {review.genre}
                  </div>
                  <div className="meta-item">
                    <strong>Origin</strong>
                    {review.dramaOrigin}
                  </div>
                  <div className="meta-item">
                    <strong>Episodes</strong>
                    {review.watchedEpisodes
                      ? `${review.watchedEpisodes} / ${review.numberOfEP}`
                      : review.numberOfEP}
                  </div>
                </div>

                {/* Episode progress */}
                {watchedPct !== null && (
                  <div className="modal-progress-wrapper">
                    <div className="modal-progress-bar">
                      <div className="modal-progress-fill" style={{ width: `${watchedPct}%` }} />
                    </div>
                    <span className="modal-progress-label">{watchedPct}% watched</span>
                  </div>
                )}

                <div className="modal-section">
                  <h3 className="section-title">Description</h3>
                  <p className="section-text">{review.description}</p>
                </div>

                <div className="modal-section">
                  <h3 className="section-title">Your Point of View</h3>
                  <p className="section-text">{review.yourPOV}</p>
                </div>

                {isLoggedIn && (
                  <div className="modal-actions">
                    <button className="edit-btn-modal" onClick={handleEditClick}>
                      ✏️ Edit Review
                    </button>
                    <button className="delete-btn-modal" onClick={handleDeleteClick}>
                      🗑️ Delete Review
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Confirm Delete Dialog ─── */}
      <ConfirmDialog
        isOpen={showConfirm}
        title="Delete Review?"
        message={`Are you sure you want to delete "${review.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        confirmDanger
        onConfirm={confirmDelete}
        onCancel={() => setShowConfirm(false)}
      />
    </>
  );
};

export default MovieCard;
