import { useState } from 'react';
import { User, Mail, Lock, ArrowRight, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { requestRegistrationOtp, verifyRegistrationOtp } from '../services/api';
import './RegisterPage.css';

export default function RegisterPage({ onLoginSuccess, onNavigate }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('form'); // 'form' or 'otp'
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!username || !email || !password || !confirmPassword) {
      toast.error('Please fill in all fields');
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
      await requestRegistrationOtp(username, email, password);
      toast.success('Verification code sent to your email!');
      setStep('otp');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const data = await verifyRegistrationOtp(email, otp);
      toast.success('Account created successfully! Welcome to the studio.');
      onLoginSuccess(data.user, data.accessToken);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container animate-fadeInUp">
      <div className="login-card glass-card">
        <div className="login-header">
          <div className="login-logo">
            <UserPlus size={24} className="neon-cyan" />
          </div>
          <h2>Create Your Account</h2>
          <p>Get started with local AI 3D model generation</p>
        </div>

        {step === 'form' ? (
          <form className="login-form" onSubmit={handleRequestOtp}>
            <div className="input-group">
              <label htmlFor="reg-username">Username</label>
              <div className="input-wrapper">
                <User size={16} className="input-icon" />
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="reg-email">Email Address</label>
              <div className="input-wrapper">
                <Mail size={16} className="input-icon" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="reg-password">Password</label>
              <div className="input-wrapper">
                <Lock size={16} className="input-icon" />
                <input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="reg-confirm-password">Confirm Password</label>
              <div className="input-wrapper">
                <Lock size={16} className="input-icon" />
                <input
                  id="reg-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full btn-login" disabled={loading}>
              {loading ? 'Sending Code...' : 'Create Account'} <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form className="login-form animate-fadeIn" onSubmit={handleVerifyOtp}>
            <div className="alert alert-info mb-4" style={{ background: 'rgba(99,120,255,0.1)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(99,120,255,0.2)', fontSize: '0.9rem' }}>
              We've sent a 6-digit verification code to <strong>{email}</strong>.
            </div>

            <div className="input-group">
              <label htmlFor="reg-otp">Verification Code</label>
              <div className="input-wrapper">
                <input
                  id="reg-otp"
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '1.2rem', padding: '16px' }}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full btn-login" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify & Complete Setup'} <ArrowRight size={16} />
            </button>
            
            <button 
              type="button" 
              className="btn btn-ghost w-full mt-2" 
              onClick={() => setStep('form')}
              disabled={loading}
            >
              Back to registration
            </button>
          </form>
        )}

        <div className="login-footer">
          <p>Already have an account?</p>
          <button className="link-btn font-bold" onClick={() => onNavigate('login')}>
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
