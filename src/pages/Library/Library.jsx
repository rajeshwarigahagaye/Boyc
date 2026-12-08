import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSearch } from '../../context/SearchContext';
import SortDropdown from '../Movies/components/SortDropdown';
import DiaryGrid from '../Movies/components/DiaryGrid';
import EditReviewModal from '../Movies/components/EditReviewModal';
import { getFriendlyApiError, reviewsAPI } from '../../services/api';
import Toast from '../../components/Toast';
import './Library.css';

const ITEMS_PER_PAGE = 12;

const Library = () => {
  const { isLoggedIn } = useAuth();
  const { filteredReviews, allReviews, genres, isLoading: searchLoading, loadError, refreshReviews, searchTerm } = useSearch();

  const [sortOption,     setSortOption]     = useState('newest');
  const [genreFilter,    setGenreFilter]    = useState('all');
  const [showFavsOnly,   setShowFavsOnly]   = useState(false);
  const [currentPage,    setCurrentPage]    = useState(1);
  const [editingReview,  setEditingReview]  = useState(null);
  const [toast,          setToast]          = useState(null);   // { message, type }
  const hasRefreshed = useRef(false);
  const deletionsInFlight = useRef(new Set());

  /* ── Restore refresh on login ── */
  useEffect(() => {
    if (isLoggedIn && !hasRefreshed.current) {
      refreshReviews();
      hasRefreshed.current = true;
    }
    if (!isLoggedIn) hasRefreshed.current = false;
  }, [isLoggedIn, refreshReviews]);

  /* ── Reset to page 1 when filters change ── */
  useEffect(() => {
    setCurrentPage(1);
  }, [filteredReviews, genreFilter, sortOption, showFavsOnly]);

  const showToast = (message, type = 'success') => setToast({ message, type });

  /* ── Delete ── */
  const deleteReview = async (reviewId) => {
    if (!isLoggedIn || deletionsInFlight.current.has(reviewId)) return false;
    deletionsInFlight.current.add(reviewId);
    try {
      await reviewsAPI.delete(reviewId);
      await refreshReviews();
      showToast('Review deleted successfully!');
      return true;
    } catch (error) {
      showToast(getFriendlyApiError(error, 'Unable to delete this review. Please try again.'), 'error');
      return false;
    } finally {
      deletionsInFlight.current.delete(reviewId);
    }
  };

  /* ── Edit ── */
  const handleEdit = (review) => setEditingReview(review);

  const handleSaveEdit = async (reviewData) => {
    if (!editingReview) return false;
    try {
      await reviewsAPI.update(editingReview._id || editingReview.id, reviewData);
      refreshReviews();
      setEditingReview(null);
      showToast('Review updated successfully!');
      return true;
    } catch (error) {
      showToast(getFriendlyApiError(error, 'Unable to update this review. Please try again.'), 'error');
      return false;
    }
  };

  /* ── In-place update (favorite / rewatch) ── */
  const handleUpdate = useCallback(() => {
    // SearchContext will re-fetch on next refresh; optimistic update is handled in MovieCard
  }, []);

  /* ── Sort logic ── */
  const sortReviews = (reviews) => {
    const sorted = [...reviews];
    switch (sortOption) {
      case 'highest':
        return sorted.sort((a, b) => b.rating - a.rating);
      case 'genre':
        return sorted.sort((a, b) => (a.genre || '').localeCompare(b.genre || ''));
      case 'favorites':
        return sorted.sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0));
      case 'newest':
      default:
        return sorted.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }
  };

  /* ── Build displayed list ── */
  let displayedReviews = filteredReviews; // already search-term filtered by context

  // Local genre chip filter (overrides context genre if different)
  if (genreFilter !== 'all') {
    displayedReviews = displayedReviews.filter(
      (r) => (r.genre || '').toLowerCase() === genreFilter.toLowerCase()
    );
  }

  if (showFavsOnly) {
    displayedReviews = displayedReviews.filter((r) => r.isFavorite);
  }

  displayedReviews = sortReviews(displayedReviews);

  /* ── Pagination ── */
  const totalPages   = Math.max(1, Math.ceil(displayedReviews.length / ITEMS_PER_PAGE));
  const paginated    = displayedReviews.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  /* ── Export ── */
  const handleExportCSV = () => {
    const headers = ['Name', 'Genre', 'Origin', 'Episodes', 'Rating', 'Status', 'Your POV', 'Description'];
    const rows = allReviews.map((r) => [
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${(r.genre || '').replace(/"/g, '""')}"`,
      `"${(r.dramaOrigin || '').replace(/"/g, '""')}"`,
      r.numberOfEP || '',
      r.rating || '',
      r.watchStatus || '',
      `"${(r.yourPOV || '').replace(/"/g, '""')}"`,
      `"${(r.description || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'boyc-library.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Library exported as CSV!');
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(allReviews, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'boyc-library.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Library exported as JSON!');
  };

  /* ── Render loading ── */
  if (searchLoading) {
    return (
      <div className="library-container">
        <div className="loading-message">Loading reviews...</div>
      </div>
    );
  }

  const isSearchActive = !!(searchTerm || genreFilter !== 'all' || showFavsOnly);

  return (
    <div className="library-container">
      <header className="library-header">
        <h1 className="library-title">Drama Library</h1>
        <p className="library-subtitle">Browse All Saved Reviews</p>
      </header>

      {!isLoggedIn ? (
        <div className="login-prompt">
          <p className="prompt-message">Please login to view your drama library</p>
        </div>
      ) : (
        <>
          {loadError && (
            <div className="library-load-error" role="alert">
              <span>{loadError}</span>
              <button
                type="button"
                className="library-retry-btn"
                onClick={refreshReviews}
                disabled={searchLoading}
              >
                Try Again
              </button>
            </div>
          )}

          {(!loadError || allReviews.length > 0) && (
            <>
              {/* ── Controls row ── */}
              <div className="library-controls">
                <div className="controls-left">
                  <SortDropdown sortOption={sortOption} onSortChange={setSortOption} />
                  <button
                    className={`fav-filter-btn ${showFavsOnly ? 'active' : ''}`}
                    onClick={() => setShowFavsOnly((v) => !v)}
                    aria-pressed={showFavsOnly}
                    title="Show favorites only"
                  >
                    {showFavsOnly ? 'Favorites (On)' : 'Favorites'}
                  </button>
                </div>

                <div className="controls-right">
                  <span className="result-count">
                    {displayedReviews.length} drama{displayedReviews.length !== 1 ? 's' : ''}
                  </span>
                  <button className="export-btn" onClick={handleExportCSV} title="Export as CSV">
                    Export CSV
                  </button>
                  <button className="export-btn" onClick={handleExportJSON} title="Export as JSON">
                    Export JSON
                  </button>
                </div>
              </div>

              {/* ── Genre filter chips ── */}
              {genres.length > 1 && (
                <div className="genre-chips" role="group" aria-label="Filter by genre">
                  {genres.map((g) => (
                    <button
                      key={g}
                      className={`genre-chip ${genreFilter === g ? 'active' : ''}`}
                      onClick={() => setGenreFilter(g === genreFilter ? 'all' : g)}
                      aria-pressed={genreFilter === g}
                    >
                      {g === 'all' ? 'All' : g}
                    </button>
                  ))}
                </div>
              )}

              {/* ── Grid ── */}
              <DiaryGrid
                reviews={paginated}
                onDelete={deleteReview}
                onEdit={handleEdit}
                onUpdate={handleUpdate}
                isLoggedIn={isLoggedIn}
                searchActive={isSearchActive}
              />

              {/* ── Pagination ── */}
              {totalPages > 1 && (
                <div className="pagination" role="navigation" aria-label="Page navigation">
                  <button
                    className="page-btn"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                  >
                    ← Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      className={`page-btn ${currentPage === page ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                      aria-label={`Page ${page}`}
                      aria-current={currentPage === page ? 'page' : undefined}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    className="page-btn"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ── Edit Modal ── */}
      {editingReview && (
        <EditReviewModal
          review={editingReview}
          onSave={handleSaveEdit}
          onClose={() => setEditingReview(null)}
        />
      )}

      {/* ── Toast ── */}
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

export default Library;
