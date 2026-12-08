import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSearch } from '../../context/SearchContext';
import { useNavigate } from 'react-router-dom';
import ReviewForm from './components/ReviewForm';
import Toast from '../../components/Toast';
import { getFriendlyApiError, reviewsAPI } from '../../services/api';
import './theme.css';
import './MovieCriticDiary.css';

const MovieCriticDiary = () => {
  const { isLoggedIn } = useAuth();
  const { refreshReviews } = useSearch();
  const navigate = useNavigate();

  const [toast, setToast] = useState(null); // { message, type }

  const showToast = (message, type = 'success') => setToast({ message, type });

  const addReview = async (reviewData, requestId) => {
    if (!isLoggedIn) {
      showToast('Please log in to add reviews', 'error');
      return false;
    }

    try {
      await reviewsAPI.create({ ...reviewData, requestId });
      refreshReviews();
      showToast('Review saved successfully!', 'success');
      setTimeout(() => navigate('/library'), 1600);
      return true;
    } catch (err) {
      const msg = getFriendlyApiError(err, 'Unable to save this review. Please try again.');
      showToast(msg, 'error');
      return false;
    }
  };

  return (
    <div className="movie-diary-container">
      <header className="diary-header">
        <h1 className="diary-title">Drama Critic Diary</h1>
        <p className="diary-subtitle">Log your latest watch and rate it</p>
      </header>

      {isLoggedIn ? (
        <ReviewForm onSubmit={addReview} submitLabel="Add Review" />
      ) : (
        <div className="login-prompt">
          <p className="prompt-message">
            Please log in to add drama reviews
          </p>
          <p className="prompt-sub">
            Don&apos;t have an account? Click <strong>Login</strong> in the top navigation to register for free.
          </p>
        </div>
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default MovieCriticDiary;
