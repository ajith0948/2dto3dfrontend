import { useState, useEffect, useCallback } from 'react';
import { Download, CheckCircle, Loader2, X, Plus, Sparkles, Home } from 'lucide-react';
import toast from 'react-hot-toast';
import ModelViewer from '../components/ModelViewer';
import { getJobStatus, getDownloadUrl } from '../services/api';
import './WorkspacePage.css';

const POLL_INTERVAL = 2000;

export default function WorkspacePage({ jobs, activeJobId, onSelectJob, onCloseJob, onNewConversion }) {
  const [jobStatuses, setJobStatuses] = useState({}); // { jobId: { status, progress, message, url } }
  const [downloadingFormat, setDownloadingFormat] = useState(false);

  // Determine which jobs need polling
  const activeJob = jobs.find(j => j.jobId === activeJobId);

  // Poll all jobs that are not completed or failed
  const pollStatuses = useCallback(async () => {
    const jobsToPoll = jobs.filter(j => {
      const state = jobStatuses[j.jobId];
      // If we don't know the state yet, or it's not finished, poll it
      return !state || (state.status !== 'completed' && state.status !== 'failed');
    });

    for (const job of jobsToPoll) {
      try {
        const data = await getJobStatus(job.jobId);
        setJobStatuses(prev => {
          const newState = { ...prev };
          newState[job.jobId] = {
            status: data.status,
            progress: data.progress || 0,
            message: data.message || '',
            url: data.status === 'completed' ? getDownloadUrl(job.jobId, job.preferredFormat || 'glb') : null
          };
          
          // Notify if just completed
          if (data.status === 'completed' && (!prev[job.jobId] || prev[job.jobId].status !== 'completed')) {
            toast.success(`Model ready!`);
          } else if (data.status === 'failed' && (!prev[job.jobId] || prev[job.jobId].status !== 'failed')) {
            toast.error(`Conversion failed: ${data.error || 'Unknown error'}`);
          }
          
          return newState;
        });
      } catch (err) {
        console.error(`Poll error for ${job.jobId}:`, err.message);
      }
    }
  }, [jobs, jobStatuses]);

  useEffect(() => {
    pollStatuses(); // Immediate first call
    const timer = setInterval(pollStatuses, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [pollStatuses]);

  const handleDownload = (job, format) => {
    setDownloadingFormat(true);
    const id = toast.loading(`Converting & downloading .${format.toUpperCase()}...`);
    try {
      const dlUrl = getDownloadUrl(job.jobId, format);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `model_${job.jobId}.${format}`;
      a.click();
      toast.success(`Downloading .${format.toUpperCase()} file!`, { id });
    } catch (err) {
      toast.error('Download failed: ' + err.message, { id });
    } finally {
      setDownloadingFormat(false);
    }
  };

  if (!activeJob) return null;

  const activeState = jobStatuses[activeJob.jobId] || { status: 'queued', progress: 0, message: 'Loading...' };

  return (
    <div className="workspace-page animate-fadeIn">
      {/* LEFT SIDEBAR - MULTI-FILE MANAGER */}
      <div className="workspace-sidebar glass-panel">
        <div className="sidebar-header">
          <div className="sidebar-brand" onClick={() => onNewConversion()} style={{cursor: 'pointer'}}>
            <Sparkles size={18} className="neon-cyan" />
            <h3>3D Workspace</h3>
          </div>
        </div>

        <div className="sidebar-jobs">
          {jobs.map((job) => {
            const state = jobStatuses[job.jobId] || { status: 'queued' };
            const isActive = job.jobId === activeJobId;
            return (
              <div 
                key={job.jobId} 
                className={`job-tab ${isActive ? 'active' : ''} ${state.status}`}
                onClick={() => onSelectJob(job.jobId)}
              >
                <div className="job-tab-icon">
                  {state.status === 'completed' ? <CheckCircle size={16} className="text-success" /> :
                   state.status === 'failed' ? <X size={16} className="text-error" /> :
                   <Loader2 size={16} className="spin text-info" />}
                </div>
                <div className="job-tab-info">
                  <span className="job-name">{job.inputFileName || `Model ${job.jobId.slice(0,6)}`}</span>
                  <span className="job-format">{job.preferredFormat?.toUpperCase() || 'GLB'}</span>
                </div>
                <button 
                  className="job-close-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseJob(job.jobId);
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <button className="btn btn-secondary w-full" onClick={onNewConversion}>
            <Plus size={16} /> New Model
          </button>
          <button className="btn btn-ghost w-full" onClick={() => window.location.href = '/'}>
            <Home size={16} /> Home
          </button>
        </div>
      </div>

      {/* MAIN FULL-SCREEN VIEWER */}
      <div className="workspace-main">
        {activeState.status === 'completed' && activeState.url ? (
          <div className="viewer-container">
            <ModelViewer modelUrl={activeState.url} />
            
            {/* Floating Action Panel */}
            <div className="floating-action-panel glass-card animate-slideUp">
              <div className="panel-info">
                <h3>{activeJob.inputFileName || 'Generated Model'}</h3>
                <span className="badge badge-success">Ready</span>
              </div>
              <div className="panel-actions">
                <button 
                  className="btn btn-primary"
                  onClick={() => handleDownload(activeJob, activeJob.preferredFormat || 'glb')}
                  disabled={downloadingFormat}
                >
                  <Download size={16} /> 
                  Download {activeJob.preferredFormat?.toUpperCase() || 'GLB'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="workspace-loading-state">
            <div className="loading-card glass-card">
              <Loader2 size={48} className="spin neon-cyan mb-4" />
              <h2>Generating 3D Model</h2>
              <p className="loading-message">{activeState.message}</p>
              
              <div className="progress-bar-container mt-4">
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${activeState.progress}%` }} />
                </div>
                <div className="progress-text">{activeState.progress}%</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
