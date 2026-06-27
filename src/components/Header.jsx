import { useState, useEffect } from 'react';
import { Cpu, History, Plus, Zap, Eye, User, LogOut } from 'lucide-react';
import { getModelConfig } from '../services/api';
import './Header.css';

export default function Header({ currentPage, onNavigate, onNewConversion, user, onLogout }) {
  const [modelName, setModelName] = useState('InstantMesh');

  useEffect(() => {
    getModelConfig()
      .then(d => setModelName(d.model?.name || 'InstantMesh'))
      .catch(() => {});
  }, []);

  const handleLogoClick = () => {
    if (user) {
      onNavigate('upload');
    } else {
      onNavigate('login');
    }
  };

  return (
    <header className="header">
      <div className="header-inner">
        {/* Logo */}
        <div className="header-logo" onClick={handleLogoClick} style={{ cursor: 'pointer' }}>
          <div className="logo-icon">
            <Zap size={20} />
          </div>
          <div className="logo-text">
            <span className="logo-title">2D <span className="logo-arrow">→</span> 3D</span>
            <span className="logo-sub">AI Converter</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="header-nav">
          {user ? (
            <>
              <button
                className={`nav-btn ${currentPage === 'upload' ? 'active' : ''}`}
                onClick={() => onNavigate('upload')}
                id="nav-upload"
              >
                <Plus size={16} />
                Convert
              </button>
              <button
                className={`nav-btn ${currentPage === 'standalone-viewer' ? 'active' : ''}`}
                onClick={() => onNavigate('standalone-viewer')}
                id="nav-viewer"
              >
                <Eye size={16} />
                3D Viewer
              </button>
              <button
                className={`nav-btn ${currentPage === 'history' ? 'active' : ''}`}
                onClick={() => onNavigate('history')}
                id="nav-history"
              >
                <History size={16} />
                History
              </button>
            </>
          ) : (
            <button
              className={`nav-btn ${currentPage === 'standalone-viewer' ? 'active' : ''}`}
              onClick={() => onNavigate('standalone-viewer')}
              id="nav-viewer"
            >
              <Eye size={16} />
              3D Viewer
            </button>
          )}
        </nav>

        {/* Action Panel: Model Badge & Profile Info */}
        <div className="header-actions">
          {user ? (
            <>
              {/* Model badge */}
              <div className="header-model">
                <Cpu size={14} />
                <span>{modelName}</span>
                <span className="model-dot" />
              </div>

              {/* User Profile */}
              <div className="header-profile glass-card">
                <div className="user-avatar" title={`Logged in as ${user.email}`}>
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
                <span className="user-name">{user.username}</span>
                <button className="btn-logout" onClick={onLogout} title="Sign Out">
                  <LogOut size={14} />
                </button>
              </div>
            </>
          ) : (
            currentPage !== 'login' && 
            currentPage !== 'register' && (
              <button className="btn btn-secondary btn-sm btn-signin" onClick={() => onNavigate('login')}>
                <User size={14} /> Sign In
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
