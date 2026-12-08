import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authAPI, getFriendlyApiError } from '../../services/api';
import './PasswordReset.css';

const meetsPasswordRules = (password) =>
  password.length >= 8 && password.length <= 128 &&
  /[a-z]/.test(password) && /[A-Z]/.test(password) && /[0-9]/.test(password);

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);
  const [isValidToken, setIsValidToken] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!token) {
      setIsChecking(false);
      setError('This password reset link is invalid or has expired.');
      return () => { active = false; };
    }
    authAPI.validateResetToken(token)
      .then(() => {
        if (active) setIsValidToken(true);
      })
      .catch((requestError) => {
        if (active) {
          setError(getFriendlyApiError(requestError, 'Unable to validate this reset link.'));
        }
      })
      .finally(() => {
        if (active) setIsChecking(false);
      });
    return () => { active = false; };
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!meetsPasswordRules(password)) {
      setError('Use 8–128 characters, including an uppercase letter, a lowercase letter, and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      await authAPI.resetPassword({ token, password, confirmPassword });
      navigate('/password-reset-success', { replace: true });
    } catch (requestError) {
      setError(getFriendlyApiError(requestError, 'Unable to update your password.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="password-reset-page">
      <section className="password-reset-card" aria-labelledby="reset-password-title">
        <h1 id="reset-password-title">Reset Password</h1>
        {isChecking ? (
          <p role="status">Checking your reset link…</p>
        ) : isValidToken ? (
          <>
            <p>Choose a new password for your BOYC account.</p>
            {error && <div className="password-reset-message error" role="alert">{error}</div>}
            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor="reset-password">New password</label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                maxLength={128}
                required
                disabled={isSubmitting}
              />
              <span className="password-reset-hint">At least 8 characters with uppercase, lowercase, and a number.</span>
              <label htmlFor="reset-confirm-password">Confirm password</label>
              <input
                id="reset-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                maxLength={128}
                required
                disabled={isSubmitting}
              />
              <button type="submit" className="password-reset-submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </>
        ) : (
          <>
            {error && <div className="password-reset-message error" role="alert">{error}</div>}
            <Link className="password-reset-back-link" to="/forgot-password">Request a new reset link</Link>
          </>
        )}
      </section>
    </main>
  );
};

export default ResetPassword;
