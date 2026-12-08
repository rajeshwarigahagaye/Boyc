import { FaSearch, FaTimes } from 'react-icons/fa';
import { useSearch } from '../context/SearchContext';
import './SearchBar.css';

const SearchBar = () => {
  const { searchTerm, setSearchTerm, clearSearch } = useSearch();

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleClear = () => {
    clearSearch();
  };

  return (
    <div className="search-bar-container">
      <div className="search-bar">
        <FaSearch className="search-icon" />
        <input
          type="text"
          value={searchTerm}
          onChange={handleSearchChange}
          placeholder="Search dramas by name, genre, or origin..."
          className="search-input"
        />
        {searchTerm && (
          <button 
            type="button" 
            className="clear-btn"
            onClick={handleClear}
            title="Clear search"
          >
            <FaTimes />
          </button>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
