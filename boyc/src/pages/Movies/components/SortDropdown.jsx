import './SortDropdown.css';

const SortDropdown = ({ sortOption, onSortChange }) => {
  return (
    <div className="sort-dropdown">
      <label htmlFor="sort" className="sort-label">Sort By</label>
      <select
        id="sort"
        value={sortOption}
        onChange={(e) => onSortChange(e.target.value)}
        className="sort-select"
        aria-label="Sort reviews"
      >
        <option value="newest">Newest Date</option>
        <option value="highest">Highest Rated</option>
        <option value="genre">Genre (A–Z)</option>
        <option value="favorites">Favorites First</option>
      </select>
    </div>
  );
};

export default SortDropdown;
