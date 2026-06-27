import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  FileUp, Info, RefreshCw, Layers, Eye, EyeOff, Trash2, Plus, 
  ChevronLeft, ChevronRight, FileText, Cpu, Box 
} from 'lucide-react';
import toast from 'react-hot-toast';
import ModelViewer from '../components/ModelViewer';
import './StandaloneViewer.css';

const generateId = () => Math.random().toString(36).substr(2, 9);

export default function StandaloneViewer() {
  const [loadedFiles, setLoadedFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('test') === 'true') {
      setLoadedFiles([
        {
          id: 'test-cup',
          name: 'B89C6D21_output.glb',
          size: 1548290,
          fileType: 'glb',
          blobUrl: 'http://localhost:5000/api/convert/download/B89C6D21?format=glb',
          visible: true,
          stats: null
        }
      ]);
      setActiveFileId('test-cup');
    }
  }, []);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      toast.error('Some formats were not supported. Load GLB, GLTF, OBJ, or STL.');
    }
    
    if (acceptedFiles.length === 0) return;

    const newFiles = acceptedFiles.map(file => {
      const ext = file.name.split('.').pop().toLowerCase();
      return {
        id: generateId(),
        name: file.name,
        size: file.size,
        fileType: ext === 'gltf' ? 'glb' : ext,
        blobUrl: URL.createObjectURL(file),
        visible: true,
        stats: null // populated by ModelViewer onLoaded
      };
    });

    setLoadedFiles(prev => {
      const updated = [...prev, ...newFiles];
      // Set the first newly added file as active
      setActiveFileId(newFiles[0].id);
      return updated;
    });

    toast.success(`Loaded ${newFiles.length} file(s) successfully!`);
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      'model/gltf-binary': ['.glb'],
      'model/gltf+json': ['.gltf'],
      'text/plain': ['.obj'],
      'application/octet-stream': ['.stl', '.obj'],
    },
    multiple: true,
    noClick: loadedFiles.length > 0,
  });

  const handleUpdateFileStats = useCallback((id, stats) => {
    setLoadedFiles(prev => prev.map(f => {
      if (f.id === id) {
        return { ...f, stats };
      }
      return f;
    }));
  }, []);

  const handleDeleteFile = (id, e) => {
    e.stopPropagation();
    setLoadedFiles(prev => {
      const fileToDelete = prev.find(f => f.id === id);
      if (fileToDelete?.blobUrl) {
        URL.revokeObjectURL(fileToDelete.blobUrl);
      }
      const filtered = prev.filter(f => f.id !== id);
      if (activeFileId === id) {
        setActiveFileId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
    toast.success('Model unloaded');
  };

  const handleToggleVisible = (id, e) => {
    e.stopPropagation();
    setLoadedFiles(prev => prev.map(f => {
      if (f.id === id) {
        return { ...f, visible: !f.visible };
      }
      return f;
    }));
  };

  const handleClearAll = () => {
    loadedFiles.forEach(f => {
      if (f.blobUrl) {
        URL.revokeObjectURL(f.blobUrl);
      }
    });
    setLoadedFiles([]);
    setActiveFileId(null);
    toast.success('Cleared all models');
  };

  const getFriendlySize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const activeFile = loadedFiles.find(f => f.id === activeFileId);

  return (
    <div 
      {...getRootProps()} 
      className={`standalone-page ${loadedFiles.length > 0 ? 'has-files' : ''} animate-fadeInUp`}
    >
      <input {...getInputProps()} />

      {loadedFiles.length === 0 ? (
        // Standard Upload State
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
          <div className="standalone-header">
            <h1 className="standalone-title">3D File Viewer</h1>
            <p className="standalone-sub">Inspect any 3D model locally on your device instantly</p>
          </div>

          <div className="standalone-layout">
            <div className="viewer-pane glass-card">
              <div 
                className={`standalone-dropzone ${isDragActive ? 'dragover' : ''}`}
                onClick={open}
              >
                <div className="dropzone-large-icon">
                  <FileUp size={40} />
                </div>
                <div className="dropzone-large-title">
                  {isDragActive ? 'Drop models here' : 'Select 3D Files'}
                </div>
                <div className="dropzone-large-sub">
                  Drag & drop or browse your local files (multiple allowed)
                </div>
                
                <div className="supported-badge-row">
                  <span className="format-badge-pill">.GLB</span>
                  <span className="format-badge-pill">.GLTF</span>
                  <span className="format-badge-pill">.OBJ</span>
                  <span className="format-badge-pill">.STL</span>
                </div>
              </div>
            </div>

            <div className="standalone-sidebar">
              <div className="detail-card glass-card">
                <h3 className="detail-title">Model Attributes</h3>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', padding: '20px 0' }}>
                  Drop 3D files to see statistics
                </div>
              </div>

              <div className="glass-card tip-card" style={{ padding: '16px' }}>
                <div className="tip-header" style={{ marginBottom: '8px' }}>
                  <Layers size={14} />
                  WebGL Studio Helpers
                </div>
                <p className="tip-text" style={{ fontSize: '0.8rem', lineHeight: '1.5' }}>
                  Use the built-in floating studio toolbar to adjust shading modes (Wireframe, Solid, Point Cloud), toggle lighting presets, snap the camera axes, or toggle helpers like the grid overlay.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // Full-Screen CAD Studio Layout
        <div className="cad-studio-layout">
          
          {/* Main 3D Viewer canvas */}
          <div className="viewer-pane full-screen-pane">
            <ModelViewer 
              loadedFiles={loadedFiles} 
              activeFileId={activeFileId}
              onUpdateFileStats={handleUpdateFileStats}
              className="viewer-canvas" 
            />
          </div>

          {/* Left Sidebar: Loaded Models List */}
          <div className={`files-sidebar glass-panel ${leftOpen ? 'open' : 'collapsed'}`}>
            <div className="panel-header">
              <div className="panel-title-row">
                <Box size={16} color="#6378ff" />
                <h3>Loaded Models</h3>
              </div>
              <span className="file-count-badge">{loadedFiles.length}</span>
            </div>

            <div className="sidebar-scroll-content">
              <div className="file-list">
                {loadedFiles.map(file => (
                  <div 
                    key={file.id} 
                    className={`file-list-item ${file.id === activeFileId ? 'active' : ''}`}
                    onClick={() => setActiveFileId(file.id)}
                  >
                    <span className="file-badge">{file.fileType.toUpperCase()}</span>
                    <span className="file-name-text" title={file.name}>{file.name}</span>
                    
                    <div className="item-actions">
                      <button 
                        className={`action-btn eye-btn ${file.visible ? 'visible' : 'hidden'}`}
                        onClick={(e) => handleToggleVisible(file.id, e)}
                        title={file.visible ? 'Hide from scene' : 'Show in scene'}
                      >
                        {file.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      <button 
                        className="action-btn delete-btn"
                        onClick={(e) => handleDeleteFile(file.id, e)}
                        title="Remove model"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel-footer">
              <button className="btn btn-primary add-model-btn" onClick={open}>
                <Plus size={14} />
                Add Models
              </button>
              <button className="btn btn-ghost clear-all-btn" onClick={handleClearAll}>
                Unload All
              </button>
            </div>

          </div>
          {/* Collapse toggle button */}
          <button className={`toggle-handle left-toggle ${leftOpen ? 'open' : 'collapsed'}`} onClick={() => setLeftOpen(!leftOpen)}>
            {leftOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>

          {/* Right Sidebar: CAD Attributes Details */}
          <div className={`details-sidebar glass-panel ${rightOpen ? 'open' : 'collapsed'}`}>
            <div className="panel-header">
              <div className="panel-title-row">
                <FileText size={16} color="#a855f7" />
                <h3>CAD Details</h3>
              </div>
            </div>

            {activeFile ? (
              <div className="sidebar-scroll-content">
                {/* Meta details */}
                <div className="details-section">
                  <h4 className="section-subtitle">File Properties</h4>
                  <div className="details-grid">
                    <div className="detail-field">
                      <span className="field-label">File Name</span>
                      <span className="field-val" title={activeFile.name}>{activeFile.name}</span>
                    </div>
                    <div className="detail-field">
                      <span className="field-label">File Size</span>
                      <span className="field-val">{getFriendlySize(activeFile.size)}</span>
                    </div>
                    <div className="detail-field">
                      <span className="field-label">Format Type</span>
                      <span className="field-val text-cyan">.{activeFile.fileType.toUpperCase()}</span>
                    </div>
                  </div>
                </div>

                {/* Mesh structure stats */}
                <div className="details-section">
                  <h4 className="section-subtitle">Mesh Statistics</h4>
                  {activeFile.stats ? (
                    <div className="details-grid">
                      <div className="detail-field">
                        <span className="field-label">Vertices</span>
                        <span className="field-val mono">{activeFile.stats.vertices.toLocaleString()}</span>
                      </div>
                      <div className="detail-field">
                        <span className="field-label">Faces</span>
                        <span className="field-val mono">{activeFile.stats.faces.toLocaleString()}</span>
                      </div>
                      <div className="detail-field">
                        <span className="field-label">Triangles</span>
                        <span className="field-val mono">{(activeFile.stats.faces).toLocaleString()}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="details-loading-state">
                      <RefreshCw size={14} className="animate-spin text-purple" />
                      <span>Computing structure...</span>
                    </div>
                  )}
                </div>

                {/* Bounding box dimensions (Size X, Y, Z) */}
                <div className="details-section">
                  <h4 className="section-subtitle">Bounding Box (Size)</h4>
                  {activeFile.stats ? (
                    <div className="details-grid">
                      <div className="detail-field">
                        <span className="field-label">Width (X-axis)</span>
                        <span className="field-val mono">{activeFile.stats.sizeX ? activeFile.stats.sizeX.toFixed(4) : '—'}</span>
                      </div>
                      <div className="detail-field">
                        <span className="field-label">Height (Y-axis)</span>
                        <span className="field-val mono">{activeFile.stats.sizeY ? activeFile.stats.sizeY.toFixed(4) : '—'}</span>
                      </div>
                      <div className="detail-field">
                        <span className="field-label">Depth (Z-axis)</span>
                        <span className="field-val mono">{activeFile.stats.sizeZ ? activeFile.stats.sizeZ.toFixed(4) : '—'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="details-loading-state">
                      <Cpu size={14} className="animate-spin text-cyan" />
                      <span>Measuring dimensions...</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="no-active-state">
                <Box size={24} style={{ opacity: 0.3, marginBottom: '8px' }} />
                <span>Select a model from the list to view its metrics</span>
              </div>
            )}

          </div>
          {/* Collapse toggle button */}
          <button className={`toggle-handle right-toggle ${rightOpen ? 'open' : 'collapsed'}`} onClick={() => setRightOpen(!rightOpen)}>
            {rightOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          
        </div>
      )}
    </div>
  );
}
