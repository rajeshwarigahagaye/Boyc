import MovieCard from './MovieCard';
import './DiaryGrid.css';

const DiaryGrid = ({ reviews, onDelete, onEdit, onUpdate, isLoggedIn, searchActive }) => {
  if (reviews.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">🎬</div>
        <h3 className="empty-heading">
          {searchActive ? 'No matching dramas found' : 'Your library is empty'}
        </h3>
        <p className="empty-message">
          {searchActive
            ? 'Try a different search term or clear the filter.'
            : 'Add your first drama review to get started!'}
        </p>
      </div>
    );
  }

  return (
    <div className="diary-grid" data-testid="diary-grid">
      {reviews.map((review) => (
        <MovieCard
          key={review._id || review.id}
          review={review}
          onDelete={onDelete}
          onEdit={onEdit}
          onUpdate={onUpdate}
          isLoggedIn={isLoggedIn}
        />
      ))}
    </div>
  );
};

export default DiaryGrid;
