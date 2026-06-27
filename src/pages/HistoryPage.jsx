import { useState, useEffect } from 'react';
import { Clock, CheckCircle, XCircle, Download, Eye, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getHistory, getDownloadUrl, deleteHistoryItem } from '../services/api';
import './HistoryPage.css';

export default function HistoryPage({ onViewModel }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, successful: 0, failed: 0 });

  useEffect(() => {
    getHistory(50)
      .then(data => {
        setHistory(data.conversions || []);
        setStats({
          total: data.total || data.totalFromDataTxt || 0,
          successful: data.conversions?.filter(c => c.status === 'completed').length || 0,
          failed: data.conversions?.filter(c => c.status === 'failed').length || 0,
        });
      })
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (jobId) => {
    const params = new URLSearchParams(window.location.search);
    const bypassConfirm = params.get('test') === 'true';

    if (!bypassConfirm && !window.confirm(`Are you sure you want to delete job ${jobId} from history? This will also remove the files from disk.`)) {
      return;
    }

    try {
      await deleteHistoryItem(jobId);
      toast.success(`Job ${jobId} deleted successfully`);
      
      setHistory(prev => {
        const updated = prev.filter(c => c.jobId !== jobId);
        setStats({
          total: Math.max(0, stats.total - 1),
          successful: updated.filter(c => c.status === 'completed').length,
          failed: updated.filter(c => c.status === 'failed').length,
        });
        return updated;
      });
    } catch (err) {
      toast.error('Failed to delete history item: ' + err.message);
    }
  };

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="history-page animate-fadeInUp">
      <div className="history-header">
        <h1 className="history-title">Conversion History</h1>
        <p className="history-sub">All past 2D → 3D conversions, logged in data.txt and MongoDB</p>
      </div>

      {/* Stats */}
      <div className="stats-row">
        {[
          { label: 'Total', value: stats.total, color: '#6378ff' },
          { label: 'Successful', value: stats.successful, color: '#10b981' },
          { label: 'Failed', value: stats.failed, color: '#ef4444' },
        ].map(s => (
          <div key={s.label} className="stat-card glass-card">
            <div className="stat-val" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="history-loading">
          {[1,2,3].map(i => (
            <div key={i} className="shimmer history-skeleton" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="history-empty glass-card">
          <Clock size={40} color="#4a5568" />
          <p>No conversions yet</p>
          <span>Your 3D generations will appear here</span>
        </div>
      ) : (
        <div className="history-table glass-card">
          <table>
            <thead>
              <tr>
                <th>Job ID</th>
                <th>File</th>
                <th>Model</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map(conv => (
                <tr key={conv.jobId || conv._id}>
                  <td className="mono">{conv.jobId}</td>
                  <td className="file-cell">{conv.inputFileName}</td>
                  <td>{conv.modelUsed || 'InstantMesh'}</td>
                  <td>
                    {conv.status === 'completed' ? (
                      <span className="badge badge-success badge-dot">Done</span>
                    ) : conv.status === 'failed' ? (
                      <span className="badge badge-error badge-dot">Failed</span>
                    ) : (
                      <span className="badge badge-warning badge-dot">{conv.status}</span>
                    )}
                  </td>
                  <td className="date-cell">{formatDate(conv.createdAt)}</td>
                  <td>
                    <div className="action-btns">
                      {conv.status === 'completed' && (
                        <>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => onViewModel(conv)}
                            id={`btn-view-${conv.jobId}`}
                          >
                            <Eye size={14} /> View
                          </button>
                          <a
                            href={getDownloadUrl(conv.jobId)}
                            download={`model_${conv.jobId}.glb`}
                            className="btn btn-secondary btn-sm"
                            id={`btn-dl-${conv.jobId}`}
                          >
                            <Download size={14} /> .glb
                          </a>
                        </>
                      )}
                      <button
                        className="btn btn-ghost btn-sm btn-delete"
                        onClick={() => handleDelete(conv.jobId)}
                        id={`btn-delete-${conv.jobId}`}
                        title="Delete from history"
                        style={{ color: '#ef4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
