import { useState, useEffect } from 'react';
import { Server, Database, Cpu, Activity } from 'lucide-react';
import { getStats } from '../services/api';
import './StatusBar.css';

export default function StatusBar() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = () => {
      getStats()
        .then(d => setStats(d.stats))
        .catch(() => setStats(null));
    };
    fetchStats();
    const timer = setInterval(fetchStats, 10000); // refresh every 10s
    return () => clearInterval(timer);
  }, []);

  const dot = (status) => {
    if (status === 'running' || status === 'connected' || status === 'ready') return 'green';
    if (status === 'stopped' || status === 'disconnected') return 'red';
    return 'yellow';
  };

  return (
    <div className="status-bar">
      <div className="status-inner">
        <div className="status-item">
          <span className={`status-led ${dot(stats?.aiServiceStatus)}`} />
          <Cpu size={12} />
          <span>AI Service: {stats?.aiServiceStatus || 'checking...'}</span>
        </div>
        <div className="status-item">
          <span className={`status-led ${dot(stats?.mongodbStatus)}`} />
          <Database size={12} />
          <span>MongoDB: {stats?.mongodbStatus || 'checking...'}</span>
        </div>
        <div className="status-item">
          <Activity size={12} />
          <span>Conversions: {stats?.total || 0}</span>
        </div>
        <div className="status-item">
          <span>data.txt ✓ active</span>
        </div>
      </div>
    </div>
  );
}
