import { useRef, useState } from 'react';
import { FaHeart, FaRegHeart } from 'react-icons/fa';
import { getFriendlyApiError, reviewsAPI } from '../../../services/api';
import ConfirmDialog from '../../../components/ConfirmDialog';
import './MovieCard.css';

const STATUS_LABELS = {
  watching:      { label: 'Watching',      color: 'var(--status-watching)' },
  completed:     { label: 'Completed',     color: 'var(--status-completed)' },
  dropped:       { label: 'Dropped',       color: 'var(--status-dropped)' },
  plan_to_watch: { label: 'Plan to Watch', color: 'var(--status-plan-to-watch)' },
};

const MovieCard = ({ review, onDelete, onEdit, onUpdate, isLoggedIn }) => {
  const [imageError,   setImageError]   = useState(false);
  const [showModal,    setShowModal]    = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [isFavorite,   setIsFavorite]   = useState(review.isFavorite || false);
  const [rewatchCount, setRewatchCount] = useState(review.rewatchCount || 0);
  const [updating,     setUpdating]     = useState(false);
  const [actionError,  setActionError]  = useState('');
  const [deleting,     setDeleting]     = useState(false);
  const deleteInFlight = useRef(false);

  const status = STATUS_LABELS[review.watchStatus] || STATUS_LABELS.completed;
  const reviewName = review.name || review.title || 'Untitled';
  const rating = Math.max(0, Math.min(10, Number(review.rating) || 0));
  const hasPoster = typeof review.imageUrl === 'string' && review.imageUrl.trim().length > 0;
  const FavoriteIcon = isFavorite ? FaHeart : FaRegHeart;

  const renderStars = (score) =>
    '★'.repeat(score) + '☆'.repeat(10 - score);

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
      setActionError('');
      if (onUpdate) onUpdate({ ...review, isFavorite: next });
    } catch (error) {
      setIsFavorite(!next); // revert
      setActionError(getFriendlyApiError(error, 'Unable to update this favorite. Please try again.'));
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
      setActionError('');
      if (onUpdate) onUpdate({ ...review, rewatchCount: next });
    } catch (error) {
      setRewatchCount(rewatchCount); // revert
      setActionError(getFriendlyApiError(error, 'Unable to update the rewatch count. Please try again.'));
    } finally {
      setUpdating(false);
    }
  };

  /* ── Delete flow ── */
  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setShowConfirm(true);
  };

  const confirmDelete = async () => {
    if (deleteInFlight.current) return;
    deleteInFlight.current = true;
    setDeleting(true);
    setActionError('');

    try {
      await onDelete(review._id || review.id);
      setShowConfirm(false);
      setShowModal(false);
    } catch (error) {
      setActionError(getFriendlyApiError(error, 'Unable to delete this review. Please try again.'));
      setShowConfirm(false);
      setShowModal(false);
    } finally {
      deleteInFlight.current = false;
      setDeleting(false);
    }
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
        aria-label={`View details for ${reviewName}`}>

        <div className="card-image-container">
          {hasPoster && !imageError ? (
            <img src={review.imageUrl} alt={reviewName} className="card-image"
              onError={() => setImageError(true)} loading="lazy" />
          ) : (
            <div className="image-placeholder" data-testid="image-placeholder">
              <span className="placeholder-text">{reviewName}</span>
            </div>
          )}

          {/* Rating badge */}
          <div className="rating-badge">
            <span className="badge-stars">{renderStars(rating)}</span>
            <span className="badge-number">{rating ? `${rating}/10` : 'Not rated'}</span>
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
              <FavoriteIcon aria-hidden="true" focusable="false" />
            </button>
          )}
        </div>

        <div className="card-content">
          <h3 className="card-title">{reviewName}</h3>

          {/* Episode progress bar */}
          {watchedPct !== null && (
            <div className="card-progress" title={`${review.watchedEpisodes}/${review.numberOfEP} episodes`}>
              <div className="card-progress-fill" style={{ width: `${watchedPct}%` }} />
            </div>
          )}
        </div>
      </div>

      {actionError && <p className="card-action-error" role="alert">{actionError}</p>}

      {/* ─── Detail Modal ─── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content drama-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowModal(false)} aria-label="Close">×</button>

            <div className="modal-body">
              {/* Left: image */}
              <div className="modal-image-section">
                {hasPoster && !imageError ? (
                  <img src={review.imageUrl} alt={reviewName} className="modal-image"
                    onError={() => setImageError(true)} />
                ) : (
                  <div className="modal-image-placeholder">
                    <span className="placeholder-text">{reviewName}</span>
                  </div>
                )}

                {/* Rewatch counter */}
                {isLoggedIn && (
                  <div className="rewatch-section">
                    <span className="rewatch-label">Rewatched</span>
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
                  <h2 className="modal-title">{reviewName}</h2>
                  {isLoggedIn && (
                    <button
                      className={`modal-fav-btn ${isFavorite ? 'active' : ''}`}
                      onClick={handleFavorite}
                      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <FavoriteIcon aria-hidden="true" focusable="false" />
                    </button>
                  )}
                </div>

                {/* Status badge */}
                <div className="modal-status" style={{ borderColor: status.color, color: status.color }}>
                  {status.label}
                </div>

                {/* Rating */}
                <div className="modal-rating">
                  <span className="modal-stars">{renderStars(rating)}</span>
                  <span className="modal-rating-number">{rating ? `${rating}/10` : 'Not rated'}</span>
                </div>

                {/* Meta */}
                <div className="modal-meta">
                  <div className="meta-item">
                    <strong>Genre</strong>
                    {review.genre || 'Not specified'}
                  </div>
                  <div className="meta-item">
                    <strong>Origin</strong>
                    {review.dramaOrigin || 'Not specified'}
                  </div>
                  <div className="meta-item">
                    <strong>Episodes</strong>
                    {review.numberOfEP
                      ? review.watchedEpisodes
                        ? `${review.watchedEpisodes} / ${review.numberOfEP}`
                        : review.numberOfEP
                      : review.watchedEpisodes
                        ? `${review.watchedEpisodes} watched`
                        : 'Not specified'}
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
                  <p className="section-text">{review.description || 'No description added.'}</p>
                </div>

                <div className="modal-section">
                  <h3 className="section-title">Your Point of View</h3>
                  <p className="section-text">{review.yourPOV || 'No review added.'}</p>
                </div>

                {isLoggedIn && (
                  <div className="modal-actions">
                    <button className="edit-btn-modal" onClick={handleEditClick}>
                      Edit Review
                    </button>
                    <button className="delete-btn-modal" onClick={handleDeleteClick}>
                      Delete Review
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
        message={`Are you sure you want to delete "${reviewName}"? This cannot be undone.`}
        confirmLabel="Delete"
        confirmDanger
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setShowConfirm(false)}
      />
    </>
  );
};

export default MovieCard;
