import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getFriendlyApiError, reviewsAPI } from '../services/api';
import { useAuth } from './AuthContext';

const SearchContext = createContext();

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearch must be used within SearchProvider');
  }
  return context;
};

export const SearchProvider = ({ children }) => {
  const { isLoggedIn } = useAuth();

  const [searchTerm,      setSearchTerm]      = useState('');
  const [allReviews,      setAllReviews]       = useState([]);
  const [filteredReviews, setFilteredReviews] = useState([]);
  const [genres,          setGenres]          = useState(['all']);
  const [isLoading,       setIsLoading]       = useState(false);
  const [loadError,       setLoadError]       = useState('');

  const fetchAllReviews = useCallback(async () => {
    // Never fetch when logged out — there is no token and the request will 401
    if (!isLoggedIn) {
      setAllReviews([]);
      setFilteredReviews([]);
      setGenres(['all']);
      setLoadError('');
      return;
    }

    setIsLoading(true);
    try {
      const response = await reviewsAPI.getAll();
      const data = response.data || response || [];
      setLoadError('');
      setAllReviews(data);

      const uniqueGenres = ['all', ...new Set(data.map((r) => r.genre).filter(Boolean))];
      setGenres(uniqueGenres);
      setFilteredReviews(data);
    } catch (error) {
      setLoadError(getFriendlyApiError(error, 'Unable to load your reviews. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  }, [isLoggedIn]);

  // Fetch whenever login state changes (login → fetch, logout → clear)
  useEffect(() => {
    fetchAllReviews();
  }, [fetchAllReviews]);

  // Filter whenever the search term or underlying data changes
  useEffect(() => {
    let results = [...allReviews];

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      results = results.filter(
        (r) =>
          r.name?.toLowerCase().includes(term) ||
          r.genre?.toLowerCase().includes(term) ||
          r.dramaOrigin?.toLowerCase().includes(term)
      );
    }

    setFilteredReviews(results);
  }, [searchTerm, allReviews]);

  const clearSearch = () => {
    setSearchTerm('');
  };

  return (
    <SearchContext.Provider
      value={{
        searchTerm,
        setSearchTerm,
        filteredReviews,
        allReviews,
        genres,
        isLoading,
        loadError,
        clearSearch,
        refreshReviews: fetchAllReviews,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};
