import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI, getFriendlyApiError } from '../../services/api';
import './PasswordReset.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    const normalizedEmail = email.trim();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authAPI.forgotPassword(normalizedEmail);
      setMessage(response.data.message);
    } catch (requestError) {
      setError(getFriendlyApiError(requestError, 'Unable to send a reset link right now.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="password-reset-page">
      <section className="password-reset-card" aria-labelledby="forgot-password-title">
        <h1 id="forgot-password-title">Forgot Password?</h1>
        <p>Enter the email address linked to your BOYC account and we’ll send a reset link if it’s registered.</p>
        {error && <div className="password-reset-message error" role="alert">{error}</div>}
        {message && <div className="password-reset-message success" role="status">{message}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="forgot-email">Email address</label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            maxLength={254}
            required
            disabled={isSubmitting || Boolean(message)}
          />
          <button type="submit" className="password-reset-submit" disabled={isSubmitting || Boolean(message)}>
            {isSubmitting ? 'Sending…' : 'Send Reset Link'}
          </button>
        </form>
        <button
          type="button"
          className="password-reset-back"
          onClick={() => navigate('/', { state: { openLogin: true } })}
        >
          Return to Sign In
        </button>
        <Link className="password-reset-home" to="/">Back to BOYC</Link>
      </section>
    </main>
  );
};

export default ForgotPassword;
