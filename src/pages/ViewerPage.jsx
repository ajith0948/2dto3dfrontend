import { useState, useEffect, useCallback } from 'react';
import { Download, RefreshCw, CheckCircle, AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import ModelViewer from '../components/ModelViewer';
import { getJobStatus, getDownloadUrl } from '../services/api';
import './ViewerPage.css';

const POLL_INTERVAL = 2000; // poll every 2 seconds

const STAGE_MESSAGES = {
  queued:     { icon: '⏳', label: 'Queued',      color: '#f59e0b' },
  processing: { icon: '⚡', label: 'Processing',  color: '#6378ff' },
  completed:  { icon: '✅', label: 'Complete',    color: '#10b981' },
  failed:     { icon: '❌', label: 'Failed',      color: '#ef4444' },
};

export default function ViewerPage({ job, onModelReady, onNewConversion, defaultFormat = 'glb' }) {
  const [status, setStatus] = useState(job?.status || 'queued');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('Starting conversion...');
  const [modelUrl, setModelUrl] = useState(null);
  const [error, setError] = useState(null);
  const [polling, setPolling] = useState(true);
  const [selectedFormat, setSelectedFormat] = useState(defaultFormat);
  const [downloadingFormat, setDownloadingFormat] = useState(false);

  const pollStatus = useCallback(async () => {
    if (!job?.jobId) return;
    try {
      const data = await getJobStatus(job.jobId);
      setStatus(data.status);
      setProgress(data.progress || 0);
      setMessage(data.message || '');

      if (data.status === 'completed') {
        setPolling(false);
        const dlUrl = getDownloadUrl(job.jobId, 'glb');
        setModelUrl(dlUrl);
        onModelReady?.({ jobId: job.jobId, url: dlUrl });
        toast.success('3D model ready! 🎉');
      } else if (data.status === 'failed') {
        setPolling(false);
        setError(data.error || 'Conversion failed');
        toast.error('Conversion failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Poll error:', err.message);
    }
  }, [job?.jobId, onModelReady]);

  useEffect(() => {
    if (!polling || !job?.jobId) return;
    pollStatus(); // immediate first call
    const timer = setInterval(pollStatus, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [polling, pollStatus, job?.jobId]);

  const stage = STAGE_MESSAGES[status] || STAGE_MESSAGES.queued;

  const handleDownload = () => {
    if (!job?.jobId) return;
    setDownloadingFormat(true);
    const id = toast.loading(`Converting & downloading .${selectedFormat.toUpperCase()}...`);
    try {
      const dlUrl = getDownloadUrl(job.jobId, selectedFormat);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `model_${job.jobId}.${selectedFormat}`;
      a.click();
      toast.success(`Downloading .${selectedFormat.toUpperCase()} file!`, { id });
    } catch (err) {
      toast.error('Download failed: ' + err.message, { id });
    } finally {
      setDownloadingFormat(false);
    }
  };

  return (
    <div className="viewer-page animate-fadeIn">
      <div className="viewer-layout">
        {/* Left: 3D Viewer */}
        <div className="viewer-main">
          <div className="viewer-header">
            <div className="viewer-title-row">
              <h2 className="viewer-title">
                {status === 'completed' ? '3D Model Studio' : 'Generating Model...'}
              </h2>
              {status === 'completed' && (
                <span className="badge badge-success badge-dot">Ready</span>
              )}
              {status === 'processing' && (
                <span className="badge badge-info badge-dot">Generating</span>
              )}
              {status === 'failed' && (
                <span className="badge badge-error badge-dot">Failed</span>
              )}
            </div>
            {status === 'completed' && (
              <p className="viewer-hint">Interactive 3D workspace. Use sliders and toggles to inspect.</p>
            )}
          </div>

          {/* Canvas */}
          <div className={`viewer-canvas-wrap glass-card ${status === 'completed' ? 'animate-pulse-glow' : ''}`}>
            
            {status === 'completed' ? (
              <ModelViewer
                modelUrl={modelUrl}
                fileType="glb"
                isLoading={false}
                className="viewer-canvas"
              />
            ) : status === 'failed' ? (
              <div className="processing-overlay error-overlay">
                <div className="processing-content">
                  <AlertCircle size={48} color="#ef4444" />
                  <div className="error-title">Conversion Failed</div>
                  <div className="error-msg">{error}</div>
                  <button className="btn btn-primary" onClick={onNewConversion} id="btn-try-again">
                    <RotateCcw size={16} />
                    Try Again
                  </button>
                </div>
              </div>
            ) : (
              <div className="processing-overlay">
                <div className="processing-content">
                  <div className="processing-icon">
                    <Loader2 size={40} className="animate-spin" />
                  </div>
                  <div className="processing-stage">{stage.icon} {stage.label}</div>
                  <div className="processing-msg">{message}</div>
                  <div className="progress-bar processing-progress">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="processing-pct">{progress}%</div>
                </div>
              </div>
            )}
          </div>

          {/* Controls bar */}
          <div className="viewer-controls">
            {status === 'completed' && (
              <>
                <button 
                  className="btn btn-primary" 
                  onClick={handleDownload} 
                  disabled={downloadingFormat}
                  id="btn-download"
                >
                  <Download size={16} />
                  Download Model
                </button>
                <button className="btn btn-ghost" onClick={onNewConversion} id="btn-new-conversion">
                  <RefreshCw size={16} />
                  New Conversion
                </button>
              </>
            )}
            {status !== 'completed' && status !== 'failed' && (
              <div className="processing-info">
                <Loader2 size={14} className="animate-spin" />
                <span>Your GPU is working on it... This takes ~1-2 minutes</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Job Info */}
        <div className="viewer-sidebar">
          
          {/* Job Details */}
          <div className="glass-card sidebar-card">
            <h3 className="sidebar-title">Job Details</h3>
            <div className="job-details">
              <div className="job-row">
                <span className="job-label">Job ID</span>
                <span className="job-val mono">{job?.jobId || '—'}</span>
              </div>
              <div className="job-row">
                <span className="job-label">Model</span>
                <span className="job-val">{job?.model || 'InstantMesh'}</span>
              </div>
              <div className="job-row">
                <span className="job-label">Status</span>
                <span className="job-val" style={{ color: stage.color }}>{stage.label}</span>
              </div>
              <div className="job-row">
                <span className="job-label">Progress</span>
                <span className="job-val">{progress}%</span>
              </div>
            </div>
          </div>

          {/* Format Selection Card */}
          {status === 'completed' && (
            <div className="glass-card sidebar-card">
              <h3 className="sidebar-title">Export Format</h3>
              <div className="download-format-options">
                {[
                  { id: 'glb', ext: 'GLB', name: 'Binary GLTF (Standard)', desc: 'Best for web & real-time engines' },
                  { id: 'obj', ext: 'OBJ', name: 'Wavefront OBJ', desc: 'Standard mesh compatibility' },
                  { id: 'stl', ext: 'STL', name: 'Stereolithography', desc: 'Best for 3D Printing exports' },
                ].map((fmt) => (
                  <div 
                    key={fmt.id} 
                    className={`download-option-row ${selectedFormat === fmt.id ? 'active' : ''}`}
                    onClick={() => setSelectedFormat(fmt.id)}
                  >
                    <div className="format-circle">{fmt.ext}</div>
                    <div className="format-meta">
                      <span className="format-name">{fmt.name}</span>
                      <span className="format-usage">{fmt.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Progress steps */}
          <div className="glass-card sidebar-card">
            <h3 className="sidebar-title">Pipeline</h3>
            <div className="pipeline-steps">
              {[
                { label: 'Upload',              pct: 10 },
                { label: 'Background Removal',  pct: 30 },
                { label: 'Multi-View Gen',       pct: 60 },
                { label: '3D Reconstruction',   pct: 90 },
                { label: 'GLB Export',           pct: 100 },
              ].map((step) => {
                const done = progress >= step.pct;
                const active = progress >= step.pct - 25 && progress < step.pct;
                return (
                  <div key={step.label} className={`pipeline-step ${done ? 'done' : active ? 'active' : ''}`}>
                    <div className="pipeline-dot" />
                    <span>{step.label}</span>
                    {done && <CheckCircle size={14} style={{ marginLeft: 'auto', color: '#10b981' }} />}
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
