import MovieCard from './MovieCard';
import './DiaryGrid.css';

const DiaryGrid = ({ reviews, onDelete, onEdit, onUpdate, isLoggedIn, searchActive }) => {
  if (reviews.length === 0) {
    return (
      <div className="empty-state">
        <svg className="empty-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="20" height="20" rx="2"/>
          <path d="M7 2v20M17 2v20M2 12h20M2 7h5M17 7h5M2 17h5M17 17h5"/>
        </svg>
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
