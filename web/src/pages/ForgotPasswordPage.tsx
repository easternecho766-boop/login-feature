import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';

// Placeholder only. The password-reset flow is a separate feature (out of scope).
export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <h1>Forgot password</h1>
      <p className="subtitle">Password reset is coming soon.</p>
      <div className="notice" role="status">
        This page is a placeholder. The reset flow is a separate feature.
      </div>
      <Link to="/login" className="back-link">
        ← Back to log in
      </Link>
    </AuthLayout>
  );
}
