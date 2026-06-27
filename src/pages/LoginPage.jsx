import { useState, useEffect } from 'react';
import { Mail, Lock, LogIn, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginUser, loginWithGoogle } from '../services/api';
import './LoginPage.css';

export default function LoginPage({ onLoginSuccess, onNavigate }) {
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Dynamic load of Google GIS client script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      try {
        if (window.google) {
          window.google.accounts.id.initialize({
            // Use the client ID from environment variables
            client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
            callback: handleGoogleCredentialResponse,
          });
          window.google.accounts.id.renderButton(
            document.getElementById('google-btn-container'),
            {
              theme: 'filled_blue',
              size: 'large',
              width: '100%',
              text: 'signin_with',
              shape: 'rectangular',
            }
          );
        }
      } catch (err) {
        console.warn('Google Identity Services failed to initialize:', err.message);
      }
    };

    return () => {
      try {
        document.body.removeChild(script);
      } catch (e) {}
    };
  }, []);

  const handleGoogleCredentialResponse = async (response) => {
    setLoading(true);
    try {
      const data = await loginWithGoogle(response.credential);
      toast.success('Successfully logged in with Google!');
      onLoginSuccess(data.user, data.accessToken);
    } catch (err) {
      toast.error('Google Sign-In failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emailOrUsername || !password) {
      toast.error('Please enter email/username and password');
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser(emailOrUsername, password);
      toast.success('Welcome back, ' + data.user.username + '!');
      onLoginSuccess(data.user, data.accessToken);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container animate-fadeInUp">
      <div className="login-card glass-card">
        <div className="login-header">
          <div className="login-logo">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', background: 'conic-gradient(from -45deg, #ea4335 110deg, #4285f4 90deg 180deg, #34a853 180deg 270deg, #fbbc05 270deg) 73% 55%/150% 150% no-repeat', position: 'relative' }}>
              <div style={{ position: 'absolute', width: '8px', height: '8px', background: 'white', borderRadius: '50%' }}></div>
            </div>
          </div>
          <h2>Access Your 3D Studio</h2>
          <p>Sign in to isolate and manage your generated models</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="emailOrUsername">Email or Username</label>
            <div className="input-wrapper">
              <Mail size={16} className="input-icon" />
              <input
                id="emailOrUsername"
                type="text"
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="Enter email or username"
                required
              />
            </div>
          </div>

          <div className="input-group">
            <div className="label-row">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="link-btn text-sm"
                onClick={() => onNavigate('forgot-password')}
              >
                Forgot Password?
              </button>
            </div>
            <div className="input-wrapper">
              <Lock size={16} className="input-icon" />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full btn-login" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'} <ArrowRight size={16} />
          </button>
        </form>

        <div className="login-divider">
          <span>or continue with</span>
        </div>

        <div className="oauth-buttons">
          {/* Google container rendered dynamically */}
          <div id="google-btn-container" style={{ width: '100%' }}></div>
        </div>

        <div className="login-footer">
          <p>Don't have an account?</p>
          <button className="link-btn font-bold" onClick={() => onNavigate('register')}>
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}
