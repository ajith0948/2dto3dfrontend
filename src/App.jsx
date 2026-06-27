import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import Header from './components/Header';
import UploadPage from './pages/UploadPage';
import ViewerPage from './pages/ViewerPage';
import WorkspacePage from './pages/WorkspacePage';
import HistoryPage from './pages/HistoryPage';
import StandaloneViewer from './pages/StandaloneViewer';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import StatusBar from './components/StatusBar';
import { getCurrentUser, logoutUser } from './services/api';
import './App.css';

export default function App() {
  const [currentPage, setCurrentPage] = useState('upload'); // 'upload' | 'workspace' | 'history' | 'standalone-viewer' | 'login' | 'register' | 'forgot-password' | 'reset-password'
  
  // Workspace State (Multi-file tabs)
  const [workspaceJobs, setWorkspaceJobs] = useState([]); 
  const [activeJobId, setActiveJobId] = useState(null);

  // Authentication State
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Initialize auth state and check if already logged in
  useEffect(() => {
    const fetchUser = async () => {
      const accessToken = localStorage.getItem('accessToken');
      if (accessToken) {
        try {
          const userData = await getCurrentUser();
          setUser(userData);
        } catch (err) {
          console.warn('Auto-login token check failed:', err.message);
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
        }
      }
      setCheckingAuth(false);
    };

    fetchUser();

    // Listen for global logout events (from API request intercepts or manual triggers)
    const handleLogoutEvent = () => {
      setUser(null);
      setCurrentPage('login');
    };

    window.addEventListener('auth-logout', handleLogoutEvent);
    return () => window.removeEventListener('auth-logout', handleLogoutEvent);
  }, []);

  // Parse page parameter from search URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page = params.get('page');
    if (page) {
      setCurrentPage(page);
    }
  }, []);

  // Prevent blank screen if user lands on workspace with no jobs
  useEffect(() => {
    if (currentPage === 'workspace' && workspaceJobs.length === 0) {
      setCurrentPage('upload');
    }
  }, [currentPage, workspaceJobs.length]);

  // Auth Routing Guards
  const isPublicPage = ['standalone-viewer', 'login', 'register', 'forgot-password', 'reset-password'].includes(currentPage);

  useEffect(() => {
    if (!checkingAuth) {
      if (!user && !isPublicPage) {
        setCurrentPage('login');
      } else if (user && ['login', 'register', 'forgot-password', 'reset-password'].includes(currentPage)) {
        setCurrentPage('upload');
      }
    }
  }, [user, currentPage, checkingAuth, isPublicPage]);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setCurrentPage('upload');
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setCurrentPage('login');
  };

  const handleConversionStarted = (jobData, format = 'glb') => {
    const newJob = { ...jobData, preferredFormat: format };
    setWorkspaceJobs(prev => {
      // Avoid duplicate job IDs
      if (prev.find(j => j.jobId === newJob.jobId)) return prev;
      return [...prev, newJob];
    });
    setActiveJobId(newJob.jobId);
    setCurrentPage('workspace');
  };

  const handleOpenJobInWorkspace = (jobData) => {
    setWorkspaceJobs(prev => {
      if (prev.find(j => j.jobId === jobData.jobId)) return prev;
      return [...prev, { ...jobData, preferredFormat: 'glb' }];
    });
    setActiveJobId(jobData.jobId);
    setCurrentPage('workspace');
  };

  const handleNewConversion = () => {
    setCurrentPage('upload');
  };

  return (
    <div className="app">
      {/* Ambient background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />
      <div className="bg-orb bg-orb-3" />

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#111827',
            color: '#f0f4ff',
            border: '1px solid rgba(99,120,255,0.2)',
            borderRadius: '12px',
          },
        }}
      />

      {/* Hide Header in Workspace mode for maximum immersion */}
      {currentPage !== 'workspace' && (
        <Header
          currentPage={currentPage}
          onNavigate={setCurrentPage}
          onNewConversion={handleNewConversion}
          user={user}
          onLogout={handleLogout}
        />
      )}

      <main className="main-content">
        {checkingAuth ? (
          <div className="app-loader">
            <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '3px' }}></div>
            <p style={{ marginTop: '16px', color: '#94a3b8', fontSize: '0.9rem' }}>Loading authentication...</p>
          </div>
        ) : (
          <>
            {currentPage === 'login' && (
              <LoginPage onLoginSuccess={handleLoginSuccess} onNavigate={setCurrentPage} />
            )}
            {currentPage === 'register' && (
              <RegisterPage onLoginSuccess={handleLoginSuccess} onNavigate={setCurrentPage} />
            )}
            {currentPage === 'forgot-password' && (
              <ForgotPasswordPage onNavigate={setCurrentPage} />
            )}
            {currentPage === 'reset-password' && (
              <ResetPasswordPage onNavigate={setCurrentPage} />
            )}
            {currentPage === 'upload' && (
              <UploadPage onConversionStarted={handleConversionStarted} />
            )}
            {currentPage === 'workspace' && (
              <WorkspacePage
                jobs={workspaceJobs}
                activeJobId={activeJobId}
                onSelectJob={setActiveJobId}
                onCloseJob={(jobId) => {
                  setWorkspaceJobs(prev => {
                    const newJobs = prev.filter(j => j.jobId !== jobId);
                    if (newJobs.length === 0) setCurrentPage('upload');
                    else if (activeJobId === jobId) setActiveJobId(newJobs[newJobs.length - 1].jobId);
                    return newJobs;
                  });
                }}
                onNewConversion={handleNewConversion}
              />
            )}
            {currentPage === 'standalone-viewer' && (
              <StandaloneViewer />
            )}
            {currentPage === 'history' && (
              <HistoryPage onViewModel={handleOpenJobInWorkspace} />
            )}
          </>
        )}
      </main>

      <StatusBar />
    </div>
  );
}
