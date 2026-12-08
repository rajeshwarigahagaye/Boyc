import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaFilm, FaCog, FaBars, FaTimes } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import LoginModal from '../components/LoginModal';
import SettingsModal from '../components/SettingsModal';
import SearchBar from '../components/SearchBar';
import './TopNav.css';

const hasAuthNotice = () => {
  if (new URLSearchParams(window.location.search).get('session') === 'expired') return true;
  try {
    return Boolean(sessionStorage.getItem('authNotice'));
  } catch {
    return false;
  }
};

const navItems = [
  { name: 'Home',       path: '/home' },
  { name: 'Add Review', path: '/add-review' },
  { name: 'Library',    path: '/library' },
];

const TopNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoggedIn, username, logout } = useAuth();
  const [showLoginModal,    setShowLoginModal]    = useState(hasAuthNotice);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [menuOpen,          setMenuOpen]          = useState(false);
  const [logoutError,       setLogoutError]       = useState('');
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);

  const handleLogout = () => {
    const result = logout();
    setLogoutError(result?.error || '');
  };

  const isLoginOpen = showLoginModal || Boolean(location.state?.openLogin);
  const closeLoginModal = () => {
    setShowLoginModal(false);
    if (location.state?.openLogin) {
      navigate(location.pathname, { replace: true, state: null });
    }
  };

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => {
      const clickedNavigation = menuRef.current?.contains(e.target) ||
        mobileMenuRef.current?.contains(e.target);
      if (!clickedNavigation) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  return (
    <>
      <nav className="topnav-container" ref={menuRef} aria-label="Main navigation">
        {/* ── Left: logo ── */}
        <div className="topnav-left">
          <Link to="/" className="brand-logo" aria-label="BOYC home">
            <FaFilm className="brand-icon" aria-hidden="true" />
            <span className="brand-text">BOYC<span className="brand-dot">.</span></span>
          </Link>
        </div>

        {/* ── Center: desktop nav links ── */}
        <ul className="nav-menu" role="list">
          {navItems.map((item) => (
            <li key={item.name}>
              <Link
                to={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                aria-current={location.pathname === item.path ? 'page' : undefined}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>

        {/* ── Right: search + auth (desktop) ── */}
        <div className="topnav-right">
          <div className="search-wrapper">
            <SearchBar />
          </div>

          {isLoggedIn ? (
            <div className="user-menu">
              <span className="username" title={username}>{username}</span>
              <button
                className="settings-btn"
                onClick={() => setShowSettingsModal(true)}
                aria-label="Open settings"
                title="Settings"
              >
                <FaCog aria-hidden="true" />
              </button>
              <button className="logout-btn" onClick={handleLogout} aria-label="Log out">
                Logout
              </button>
            </div>
          ) : (
            <button
              className="login-btn"
              onClick={() => setShowLoginModal(true)}
              aria-label="Log in"
            >
              Login
            </button>
          )}

          {/* ── Hamburger (mobile only) ── */}
          <button
            className={`hamburger-btn ${menuOpen ? 'open' : ''}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {/* ── Mobile slide-down menu ── */}
      <div
        id="mobile-menu"
        ref={mobileMenuRef}
        className={`mobile-menu ${menuOpen ? 'open' : ''}`}
        aria-hidden={!menuOpen}
      >
        {/* Search in mobile menu */}
        <div className="mobile-search">
          <SearchBar />
        </div>

        {/* Nav links */}
        <ul className="mobile-nav-list" role="list">
          {navItems.map((item) => (
            <li key={item.name}>
              <Link
                to={item.path}
                className={`mobile-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
                aria-current={location.pathname === item.path ? 'page' : undefined}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>

        {/* Auth actions */}
        <div className="mobile-auth">
          {isLoggedIn ? (
            <>
              <span className="mobile-username">{username}</span>
              <button
                className="mobile-settings-btn"
                onClick={() => { setShowSettingsModal(true); setMenuOpen(false); }}
              >
                <FaCog aria-hidden="true" /> Settings
              </button>
              <button className="mobile-logout-btn" onClick={() => { handleLogout(); setMenuOpen(false); }}>
                Logout
              </button>
            </>
          ) : (
            <button
              className="mobile-login-btn"
              onClick={() => { setShowLoginModal(true); setMenuOpen(false); }}
            >
              Login
            </button>
          )}
        </div>
      </div>

      {logoutError && <p className="logout-error" role="alert">{logoutError}</p>}

      {/* Backdrop */}
      {menuOpen && (
        <div className="menu-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      <LoginModal    isOpen={isLoginOpen}    onClose={closeLoginModal} />
      <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} />
    </>
  );
};

export default TopNav;
