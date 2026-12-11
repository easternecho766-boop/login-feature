import { Link } from 'react-router-dom';

// Placeholder only. The password-reset flow is a separate feature (out of scope).
export default function ForgotPasswordPage() {
  return (
    <main className="page">
      <div className="card">
        <h1>Forgot password</h1>
        <p>Password reset is coming soon.</p>
        <p className="muted">This page is a placeholder. The reset flow is a separate feature.</p>
        <Link to="/login">Back to log in</Link>
      </div>
    </main>
  );
}
