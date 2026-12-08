import { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './LoginModal.css';

const LoginModal = ({ isOpen, onClose }) => {
  const [identifier,      setIdentifier]      = useState('');
  const [username,        setUsername]        = useState('');
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email,           setEmail]           = useState('');
  const [isRegistering,   setIsRegistering]   = useState(false);
  const [error,           setError]           = useState(() => {
    if (!isOpen) return '';
    try {
      const notice = sessionStorage.getItem('authNotice');
      if (notice) sessionStorage.removeItem('authNotice');
      return notice || (
        new URLSearchParams(window.location.search).get('session') === 'expired'
          ? 'Your session has expired or is no longer valid. Please sign in again.'
          : ''
      );
    } catch {
      return new URLSearchParams(window.location.search).get('session') === 'expired'
        ? 'Your session has expired or is no longer valid. Please sign in again.'
        : '';
    }
  });
  const [loading,         setLoading]         = useState(false);
  const [showPassword,    setShowPassword]    = useState(false);
  const [showConfirm,     setShowConfirm]     = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const validateForm = () => {
    if (isRegistering && !username.trim()) return setError('Username is required'), false;
    if (isRegistering && username.trim().length < 3) return setError('Username must be at least 3 characters'), false;

    if (isRegistering) {
      if (!email.trim()) return setError('Email is required'), false;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
        return setError('Please enter a valid email address'), false;
    } else {
      if (!identifier.trim()) return setError('Username or email is required'), false;
      if (identifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim()))
        return setError('Please enter a valid email address'), false;
    }

    if (!password) return setError('Password is required'), false;
    if (password.length > 128) return setError('Password must be 128 characters or fewer'), false;

    if (isRegistering) {
      if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
        return setError('Password must be 8–128 characters and include upper-case, lower-case, and a number.'), false;
      }
      if (!confirmPassword) return setError('Please confirm your password'), false;
      if (password !== confirmPassword) return setError('Passwords do not match'), false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = isRegistering
        ? await register({ username: username.trim(), email: email.trim(), password, confirmPassword })
        : await login({ identifier: identifier.trim(), password });

      setLoading(false);

      if (result.success) {
        // Reset form
        setIdentifier(''); setUsername(''); setPassword(''); setConfirmPassword('');
        setEmail(''); setIsRegistering(false);
        setShowPassword(false); setShowConfirm(false);
        onClose();
      } else {
        setError(result.error || 'An error occurred. Please try again.');
      }
    } catch {
      setLoading(false);
      setError('Unable to reach the BOYC backend. Check that the server is running and try again.');
    }
  };

  const toggleMode = () => {
    setIsRegistering((v) => !v);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="login-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="login-modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="login-modal-close" onClick={onClose} aria-label="Close">×</button>

        <h2 id="login-modal-title" className="login-modal-title">
          {isRegistering ? 'Register for BOYC' : 'Login to BOYC'}
        </h2>

        {error && <div className="error-message" role="alert">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          {isRegistering ? (
            <div className="form-group">
              <label htmlFor="lm-username">Username</label>
              <input
                id="lm-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your username"
                autoFocus
                disabled={loading}
                autoComplete="username"
                maxLength={40}
              />
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="lm-identifier">Username or email</label>
              <input
                id="lm-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Your username or email"
                autoFocus
                disabled={loading}
                autoComplete="username"
              />
            </div>
          )}

          {/* Email (register only) */}
          {isRegistering && (
            <div className="form-group">
              <label htmlFor="lm-email">Email</label>
              <input
                id="lm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                disabled={loading}
                autoComplete="email"
              />
            </div>
          )}

          {/* Password */}
          <div className="form-group">
            <label htmlFor="lm-password">Password</label>
            <div className="password-input-wrapper">
              <input
                id="lm-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                disabled={loading}
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((v) => !v)}
                disabled={loading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            {!isRegistering && (
              <button
                type="button"
                className="forgot-password-link"
                onClick={() => {
                  onClose();
                  navigate('/forgot-password');
                }}
              >
                Forgot Password?
              </button>
            )}
          </div>

          {/* Confirm password (register only) */}
          {isRegistering && (
            <div className="form-group">
              <label htmlFor="lm-confirm">Confirm Password</label>
              <div className="password-input-wrapper">
                <input
                  id="lm-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  disabled={loading}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirm((v) => !v)}
                  disabled={loading}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
          )}

          <button type="submit" className="login-submit-btn" disabled={loading}>
            {loading
              ? isRegistering ? 'Registering...' : 'Logging in...'
              : isRegistering ? 'Register' : 'Login'}
          </button>

          <button type="button" className="toggle-mode-btn" onClick={toggleMode} disabled={loading}>
            {isRegistering
              ? 'Already have an account? Login'
              : "Don't have an account? Register"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginModal;
