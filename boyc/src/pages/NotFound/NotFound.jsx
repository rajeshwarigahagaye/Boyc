import { Link } from 'react-router-dom';
import './NotFound.css';

const NotFound = () => {
  return (
    <div className="notfound-container">
      <div className="notfound-content">
        <div className="notfound-code" aria-hidden="true">404</div>
        <h1 className="notfound-title">Page Not Found</h1>
        <p className="notfound-message">
          Looks like this scene got cut from the script. The page you're looking for doesn't exist.
        </p>
        <div className="notfound-actions">
          <Link to="/" className="notfound-btn primary">
            🎬 Go to Home
          </Link>
          <Link to="/library" className="notfound-btn secondary">
            📚 My Library
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
