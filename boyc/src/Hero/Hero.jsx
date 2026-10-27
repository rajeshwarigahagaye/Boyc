import { useNavigate } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import './Hero.css';

export default function Hero() {
  const navigate = useNavigate();

  return (
    <>
      {/* ── Hero Section ── */}
      <main className="hero" role="main">
        <div className="hero-content">
          <h1 className="main-logo-text">BOYC</h1>
          <p className="hero-tagline">Book of Your Content — Drama &amp; Anime Diary</p>

          {/* Decorative search (visual only — real search is in navbar) */}
          <div className="search-container" aria-hidden="true">
            <input
              type="text"
              className="search-input"
              placeholder="Find your next drama..."
              readOnly
              tabIndex={-1}
            />
            <button className="search-btn" tabIndex={-1} aria-hidden="true">
              <FaSearch />
            </button>
          </div>

          <button
            className="view-site-btn"
            onClick={() => navigate('/home')}
            aria-label="Enter the BOYC app"
          >
            View Full Site →
          </button>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="footer-bar" role="contentinfo">
        <span>Share BOYC with your friends</span>
        <span className="footer-sep">·</span>
        <span>© {new Date().getFullYear()} BOYC</span>
      </footer>
    </>
  );
}
