import { Link } from 'react-router-dom';
import './PasswordReset.css';

const PasswordResetSuccess = () => (
  <main className="password-reset-page">
    <section className="password-reset-card" aria-labelledby="password-reset-success-title">
      <h1 id="password-reset-success-title">Password Updated</h1>
      <p>Your password has been changed. You can now sign in with your new password.</p>
      <Link className="password-reset-submit password-reset-signin" to="/" state={{ openLogin: true }}>
        Return to Sign In
      </Link>
    </section>
  </main>
);

export default PasswordResetSuccess;
