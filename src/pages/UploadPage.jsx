import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, ImageIcon, X, Sparkles, ArrowRight, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { convertImage } from '../services/api';
import './UploadPage.css';

const TIPS = [
  "Use images with a clear, single object on a plain background for best results",
  "Product photos, character art, and everyday objects work great",
  "Higher resolution images (512px+) produce better 3D detail",
  "Remove backgrounds before uploading for sharper edges",
  "Front-facing or slightly angled views work best",
];

export default function UploadPage({ onConversionStarted }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentTip, setCurrentTip] = useState(0);
  const [targetFormat, setTargetFormat] = useState('glb');

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      toast.error('Invalid file. Use JPG, PNG, or WebP under 20MB.');
      return;
    }
    const f = acceptedFiles[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    // Cycle tip
    setCurrentTip(prev => (prev + 1) % TIPS.length);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': [], 'image/png': [], 'image/webp': [] },
    maxSize: 20 * 1024 * 1024,
    multiple: false,
  });

  const clearFile = (e) => {
    e.stopPropagation();
    setFile(null);
    setPreview(null);
  };

  const handleConvert = async () => {
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);

    try {
      toast.loading('Sending to AI service...', { id: 'upload' });
      const result = await convertImage(file, setUploadProgress);
      toast.success('Conversion started!', { id: 'upload' });
      onConversionStarted(result, targetFormat);
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      if (msg.includes('AI service is not running')) {
        toast.error('AI service offline. Start it first!', { id: 'upload', duration: 6000 });
      } else {
        toast.error(msg || 'Upload failed', { id: 'upload' });
      }
      setUploading(false);
    }
  };

  return (
    <div className="upload-page animate-fadeInUp">
      {/* Hero */}
      <div className="upload-hero">
        <div className="hero-badge">
          <Sparkles size={12} />
          Powered by InstantMesh AI
        </div>
        <h1 className="hero-title">
          Turn Any 2D Image Into
          <br />
          <span className="gradient-text">a Real 3D Model</span>
        </h1>
        <p className="hero-subtitle">
          Upload a photo, get a downloadable 3D model in seconds.
          Runs 100% locally on your GPU — no cloud, no cost.
        </p>
      </div>

      <div className="upload-layout">
        {/* Left: Drop Zone */}
        <div className="upload-left">
          <div
            {...getRootProps()}
            className={`dropzone glass-card ${isDragActive ? 'dragover' : ''} ${file ? 'has-file' : ''}`}
            id="dropzone"
          >
            <input {...getInputProps()} id="file-input" />

            {!file ? (
              <div className="dropzone-empty">
                <div className={`dropzone-icon ${isDragActive ? 'animate-float' : ''}`}>
                  <Upload size={36} />
                </div>
                <p className="dropzone-title">
                  {isDragActive ? 'Drop it here!' : 'Drop your image here'}
                </p>
                <p className="dropzone-sub">or click to browse</p>
                <div className="dropzone-formats">
                  <span>JPG</span><span>PNG</span><span>WebP</span>
                  <span>Max 20MB</span>
                </div>
              </div>
            ) : (
              <div className="dropzone-preview">
                <img src={preview} alt="Preview" className="preview-img" />
                <div className="preview-overlay">
                  <button className="preview-clear" onClick={clearFile} id="btn-clear-image">
                    <X size={16} />
                  </button>
                  <div className="preview-info">
                    <ImageIcon size={14} />
                    <span>{file.name}</span>
                    <span className="preview-size">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Target Format Preference */}
          <div className="glass-card format-preference-card animate-fadeIn" style={{ marginTop: '16px', padding: '16px' }}>
            <h3 className="info-title" style={{ fontSize: '0.8rem', marginBottom: '12px' }}>Choose Target 3D Format</h3>
            <div className="upload-format-selector" style={{ display: 'flex', gap: '10px' }}>
              {[
                { id: 'glb', ext: 'GLB', desc: 'Binary GLTF' },
                { id: 'obj', ext: 'OBJ', desc: 'Wavefront OBJ' },
                { id: 'stl', ext: 'STL', desc: '3D Printing' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  className={`format-pref-btn ${targetFormat === fmt.id ? 'active' : ''}`}
                  onClick={() => setTargetFormat(fmt.id)}
                  type="button"
                  style={{
                    flex: 1,
                    padding: '12px 8px',
                    background: targetFormat === fmt.id ? 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)' : 'rgba(255, 255, 255, 0.03)',
                    border: targetFormat === fmt.id ? '1px solid #a855f7' : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '10px',
                    color: targetFormat === fmt.id ? 'white' : '#94a3b8',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{fmt.ext}</span>
                  <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>{fmt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Free Server Queue Notice */}
          <div className="glass-card queue-notice" style={{ marginTop: '16px', padding: '12px', borderLeft: '4px solid #f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.05)', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Info size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={{ fontSize: '0.85rem', color: '#cbd5e1', margin: 0, lineHeight: '1.4' }}>
                <strong style={{ color: '#f59e0b' }}>Notice:</strong> This web app runs on a free server. When you generate a 3D model, it will be queued. Please wait until a developer manually runs the AI conversion on their local laptop.
              </p>
            </div>
          </div>

          {/* Convert button */}
          <button
            className={`btn btn-primary convert-btn ${uploading ? 'loading' : ''}`}
            onClick={handleConvert}
            disabled={!file || uploading}
            id="btn-convert"
          >
            {uploading ? (
              <>
                <span className="spinner" />
                Uploading... {uploadProgress}%
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Generate 3D Model
                <ArrowRight size={16} />
              </>
            )}
          </button>

          {uploading && (
            <div className="progress-bar" style={{ marginTop: '12px' }}>
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}
        </div>

        {/* Right: Tips & How It Works */}
        <div className="upload-right">
          {/* How it works */}
          <div className="glass-card info-card">
            <h3 className="info-title">How It Works</h3>
            <div className="steps">
              {[
                { n: 1, title: 'Background Removal', desc: 'AI isolates your object using rembg' },
                { n: 2, title: 'Multi-View Generation', desc: 'InstantMesh imagines 6 camera angles' },
                { n: 3, title: '3D Reconstruction', desc: 'Neural network builds the 3D mesh' },
                { n: 4, title: 'GLB Export', desc: 'Download your model, use anywhere' },
              ].map(step => (
                <div key={step.n} className="step">
                  <div className="step-num">{step.n}</div>
                  <div>
                    <div className="step-title">{step.title}</div>
                    <div className="step-desc">{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tip */}
          <div className="glass-card tip-card">
            <div className="tip-header">
              <Info size={14} />
              Pro Tip
            </div>
            <p className="tip-text">{TIPS[currentTip]}</p>
          </div>

          {/* Works best with */}
          <div className="glass-card categories-card">
            <h3 className="info-title">Works Best With</h3>
            <div className="categories">
              {['👟 Shoes & Products', '🚗 Vehicles', '🪑 Furniture', '🎭 Characters', '🏺 Objects', '🧸 Toys'].map(c => (
                <span key={c} className="category-tag">{c}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
