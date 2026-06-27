import { useState } from 'react';
import { Mail, ArrowLeft, KeyRound, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { forgotPassword } from '../services/api';
import './ForgotPasswordPage.css';

export default function ForgotPasswordPage({ onNavigate }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [etherealUrl, setEtherealUrl] = useState('');
  const [fallbackLink, setFallbackLink] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }

    setLoading(true);
    try {
      const data = await forgotPassword(email);
      toast.success(data.message || 'If that account exists, a reset link was generated.');
      setSubmitted(true);
      if (data.previewUrl) {
        setEtherealUrl(data.previewUrl);
      }
      if (data.resetLink) {
        setFallbackLink(data.resetLink);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container animate-fadeInUp">
      <div className="login-card glass-card">
        <div className="login-header">
          <div className="login-logo">
            <KeyRound size={24} className="neon-cyan" />
          </div>
          <h2>Reset Password</h2>
          <p>We will generate a secure validation link for your account</p>
        </div>

        {!submitted ? (
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="reset-email">Email Address</label>
              <div className="input-wrapper">
                <Mail size={16} className="input-icon" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered email"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full btn-login" disabled={loading}>
              {loading ? 'Generating Link...' : 'Send Reset Link'}
            </button>
          </form>
        ) : (
          <div className="reset-success-state">
            <div className="success-icon-wrapper">
              <Mail size={40} className="neon-green" />
            </div>
            <h3>Check Your Email</h3>
            <p className="success-description">
              If an account with email <strong>{email}</strong> exists, a password reset URL was generated.
            </p>

            {etherealUrl && (
              <div className="dev-link-container glass-card">
                <span className="dev-tag">Developer Ethereal Inbox</span>
                <p>Since we are in local development, Ethereal Mail captured the reset message!</p>
                <a href={etherealUrl} target="_blank" rel="noreferrer" className="btn btn-secondary dev-link-btn">
                  Open Ethereal Mail Box <ExternalLink size={14} />
                </a>
              </div>
            )}

            {fallbackLink && (
              <div className="dev-link-container glass-card">
                <span className="dev-tag">Local Developer Link</span>
                <p>Nodemailer offline: click below to follow the generated link directly:</p>
                <a href={fallbackLink} className="btn btn-secondary dev-link-btn">
                  Follow Reset Link <ExternalLink size={14} />
                </a>
              </div>
            )}

            <button className="btn btn-secondary w-full reset-done-btn" onClick={() => onNavigate('login')}>
              Back to Sign In
            </button>
          </div>
        )}

        {!submitted && (
          <div className="login-footer">
            <button className="link-btn back-to-login" onClick={() => onNavigate('login')}>
              <ArrowLeft size={14} /> Back to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
