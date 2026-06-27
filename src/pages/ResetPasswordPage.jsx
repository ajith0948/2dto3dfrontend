import { useState, useEffect } from 'react';
import { Lock, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { resetPassword } from '../services/api';
import './ResetPasswordPage.css';

export default function ResetPasswordPage({ onNavigate }) {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    if (tokenParam) {
      setToken(tokenParam);
    } else {
      toast.error('Reset token is missing in the URL');
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Token is missing. Cannot reset password.');
      return;
    }

    if (!password || !confirmPassword) {
      toast.error('Please enter and confirm your password');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, password);
      toast.success('Password reset successfully!');
      setSuccess(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container animate-fadeInUp">
      <div className="login-card glass-card">
        <div className="login-header">
          <div className="login-logo">
            <Lock size={24} className="neon-cyan" />
          </div>
          <h2>Create New Password</h2>
          <p>Please enter your secure new password below</p>
        </div>

        {!token && (
          <div className="reset-error-state glass-card">
            <ShieldAlert size={36} color="#ef4444" />
            <p><strong>Invalid Reset URL</strong></p>
            <span>The password reset token is missing. Please check your email and click the correct link.</span>
          </div>
        )}

        {token && !success && (
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="new-password">New Password</label>
              <div className="input-wrapper">
                <Lock size={16} className="input-icon" />
                <input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="confirm-new-password">Confirm Password</label>
              <div className="input-wrapper">
                <Lock size={16} className="input-icon" />
                <input
                  id="confirm-new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full btn-login" disabled={loading}>
              {loading ? 'Updating Password...' : 'Save Password'} <ArrowRight size={16} />
            </button>
          </form>
        )}

        {success && (
          <div className="reset-success-state animate-fadeInUp">
            <div className="success-icon-wrapper">
              <CheckCircle2 size={40} className="neon-green" />
            </div>
            <h3>Password Updated</h3>
            <p className="success-description">
              Your password has been successfully updated. You can now log in with your new credentials.
            </p>
            <button className="btn btn-primary w-full reset-done-btn" onClick={() => onNavigate('login')}>
              Proceed to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
