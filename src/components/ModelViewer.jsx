import { useEffect, useRef, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Loader2, Sun, Grid as GridIcon, Compass, Eye, Activity, RotateCw } from 'lucide-react';
import './ModelViewer.css';

// ── Dynamic Loader for GLB, OBJ, STL ─────────────────────────────────
function Model3D({ url, fileType = 'glb', shadingMode = 'solid', onLoaded, onError }) {
  const [object, setObject] = useState(null);

  useEffect(() => {
    if (!url) return;
    
    let loader;
    const type = fileType.toLowerCase();
    
    if (type === 'obj') {
      loader = new OBJLoader();
    } else if (type === 'stl') {
      loader = new STLLoader();
    } else {
      loader = new GLTFLoader();
    }
    
    setObject(null);
    onLoaded?.(null); // Clear previous stats while loading
    
    loader.load(
      url,
      (loaded) => {
        let obj;
        if (type === 'obj') {
          obj = loaded; // Group
        } else if (type === 'stl') {
          // STL gives geometry, create a mesh
          const material = new THREE.MeshStandardMaterial({ 
            color: 0xe0e0e0, 
            roughness: 0.25, 
            metalness: 0.1 
          });
          obj = new THREE.Mesh(loaded, material);
        } else {
          obj = loaded.scene; // GLTF
        }
        
        // Normalize scale and center bounds
        const box = new THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2.0 / (maxDim || 1.0);
        obj.scale.setScalar(scale);
        obj.position.sub(center.multiplyScalar(scale));
        
        // Traverse to set shadow states
        obj.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        
        setObject(obj);
        
        // Calculate model statistics
        const vCount = countVertices(obj);
        const fCount = countFaces(obj);
        onLoaded?.({ 
          vertices: vCount, 
          faces: fCount,
          sizeX: size.x,
          sizeY: size.y,
          sizeZ: size.z
        });
      },
      undefined,
      (err) => {
        console.error('[ModelViewer] Load failed:', err);
        onError?.(err);
      }
    );
  }, [url, fileType]);

  // Handle Shading Adjustments
  useEffect(() => {
    if (!object) return;
    
    object.traverse((child) => {
      if (child.isMesh && child.material) {
        if (shadingMode === 'wireframe') {
          child.material.wireframe = true;
        } else {
          child.material.wireframe = false;
        }
      }
    });
  }, [object, shadingMode]);

  if (!object) return null;

  // Point Cloud Shader Mode
  if (shadingMode === 'points') {
    const pointsArray = [];
    object.traverse((child) => {
      if (child.isMesh && child.geometry) {
        let color = 0x6378ff;
        if (child.material && child.material.color) {
          color = child.material.color;
        }
        const material = new THREE.PointsMaterial({ size: 0.02, color: color });
        const points = new THREE.Points(child.geometry.clone(), material);
        points.scale.copy(child.scale);
        points.position.copy(child.position);
        points.rotation.copy(child.rotation);
        pointsArray.push(points);
      }
    });
    return (
      <group>
        {pointsArray.map((pts, idx) => (
          <primitive key={idx} object={pts} />
        ))}
      </group>
    );
  }

  return <primitive object={object} />;
}

// Helper methods to traverse and count geometry attributes
function countVertices(object) {
  let count = 0;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      count += child.geometry.attributes.position.count;
    }
  });
  return count;
}

function countFaces(object) {
  let count = 0;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      if (child.geometry.index) {
        count += child.geometry.index.count / 3;
      } else {
        count += child.geometry.attributes.position.count / 3;
      }
    }
  });
  return Math.round(count);
}

// ── Interactive Camera Snap Helper ────────────────────────────────────
function CameraHandler({ preset, onResetPreset }) {
  const { camera } = useThree();

  useEffect(() => {
    if (!preset) return;
    
    if (preset === 'front') {
      camera.position.set(0, 0, 4);
    } else if (preset === 'top') {
      camera.position.set(0, 4, 0);
    } else if (preset === 'side') {
      camera.position.set(4, 0, 0);
    } else if (preset === 'reset') {
      camera.position.set(0, 1, 4);
    }
    
    camera.lookAt(0, 0, 0);
    onResetPreset?.();
  }, [preset, camera, onResetPreset]);

  return null;
}

// ── Main Glassmorphic 3D Studio Viewer ──────────────────────────────────
export default function ModelViewer({ 
  modelUrl, 
  fileType = 'glb', 
  loadedFiles = [],
  activeFileId = null,
  onUpdateFileStats = null,
  isLoading = false, 
  className = '' 
}) {
  // Stats
  const [stats, setStats] = useState(null);

  const activeFile = loadedFiles?.find(f => f.id === activeFileId) || loadedFiles?.[0];
  const currentStats = activeFile ? activeFile.stats : stats;
  const currentFileType = activeFile ? activeFile.fileType : fileType;
  const hasModel = modelUrl || (loadedFiles && loadedFiles.some(f => f.visible));
  
  // Custom Controls States
  const [shadingMode, setShadingMode] = useState('solid'); // 'solid' | 'wireframe' | 'points'
  const [lightingPreset, setLightingPreset] = useState('studio'); // 'studio' | 'warm' | 'neon' | 'ambient'
  const [autoRotate, setAutoRotate] = useState(true);
  const [rotationSpeed, setRotationSpeed] = useState(1.5);
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(false);
  const [cameraPreset, setCameraPreset] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Clear states when loading a new model
  useEffect(() => {
    if (modelUrl) {
      setStats(null);
      setErrorMsg(null);
    }
  }, [modelUrl]);

  const handleStatsLoaded = (modelStats) => {
    setStats(modelStats);
  };

  const handleLoadError = () => {
    setErrorMsg('Failed to parse 3D file structure');
  };

  return (
    <div className={`model-viewer-container ${className}`}>
      
      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [0, 1, 4], fov: 45 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
        shadows
        className="model-viewer-canvas"
      >
        {/* Lights according to Preset */}
        {lightingPreset === 'studio' && (
          <>
            <ambientLight intensity={0.5} />
            <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
            <directionalLight position={[-5, 5, -5]} intensity={0.5} />
          </>
        )}
        {lightingPreset === 'warm' && (
          <>
            <ambientLight intensity={0.3} color="#ffe4e6" />
            <directionalLight position={[8, 12, 4]} intensity={2.0} color="#fbbf24" castShadow />
            <directionalLight position={[-8, -5, -4]} intensity={0.5} color="#ea580c" />
          </>
        )}
        {lightingPreset === 'neon' && (
          <>
            <ambientLight intensity={0.1} />
            <pointLight position={[5, 5, 5]} intensity={2.5} color="#22d3ee" />
            <pointLight position={[-5, 5, -5]} intensity={2.5} color="#d946ef" />
            <directionalLight position={[0, 10, 0]} intensity={0.5} color="#a855f7" />
          </>
        )}
        {lightingPreset === 'ambient' && (
          <ambientLight intensity={1.5} />
        )}

        {/* Environment Presets */}
        <Environment preset="city" />

        {/* Helpers */}
        {showAxes && <axesHelper args={[2]} />}
        
        {showGrid && (
          <Grid
            position={[0, -1.2, 0]}
            args={[20, 20]}
            cellColor="#1a2040"
            sectionColor="#6378ff"
            sectionThickness={0.5}
            cellThickness={0.3}
            fadeDistance={10}
            fadeStrength={1}
          />
        )}

        {/* Render Model or Loading State */}
        {isLoading ? null : (
          loadedFiles && loadedFiles.length > 0 ? (
            loadedFiles.map(file => file.visible && (
              <Model3D 
                key={file.id}
                url={file.blobUrl} 
                fileType={file.fileType}
                shadingMode={shadingMode}
                onLoaded={(stats) => onUpdateFileStats?.(file.id, stats)}
                onError={handleLoadError}
              />
            ))
          ) : (
            modelUrl && (
              <Model3D 
                url={modelUrl} 
                fileType={fileType}
                shadingMode={shadingMode}
                onLoaded={handleStatsLoaded}
                onError={handleLoadError}
              />
            )
          )
        )}

        {/* Orbit Camera Controls */}
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          autoRotate={autoRotate && !!currentStats}
          autoRotateSpeed={rotationSpeed}
          minDistance={1}
          maxDistance={15}
          makeDefault
        />

        {/* Snap camera position hook */}
        <CameraHandler preset={cameraPreset} onResetPreset={() => setCameraPreset(null)} />
      </Canvas>

      {/* Loading Overlay */}
      {(isLoading || (hasModel && !currentStats && !errorMsg)) && (
        <div className="viewer-loading-overlay">
          <div className="viewer-loading-content">
            <Loader2 size={48} className="animate-spin viewer-loading-spinner" />
            <div className="viewer-loading-title">Parsing 3D Geometry</div>
            <div className="viewer-loading-sub">Loading file structure into Three.js canvas...</div>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {errorMsg && (
        <div className="viewer-loading-overlay">
          <div className="viewer-loading-content" style={{ color: '#ef4444' }}>
            <Activity size={48} />
            <div className="viewer-loading-title">Rendering Error</div>
            <div className="viewer-loading-sub" style={{ color: 'rgba(239,68,68,0.8)' }}>
              {errorMsg}. Make sure it is a valid {fileType.toUpperCase()} file.
            </div>
          </div>
        </div>
      )}

      {/* Floating 3D Studio HUD overlay */}
      {hasModel && currentStats && (
        <div className="viewer-ui-overlay">
          {/* Top Panel: Stats & Camera snaps */}
          <div className="viewer-top-bar" style={{ justifyContent: (!loadedFiles || loadedFiles.length === 0) ? 'space-between' : 'flex-end' }}>
            {/* Info panel */}
            {(!loadedFiles || loadedFiles.length === 0) && (
              <div className="viewer-stats-panel">
                <div className="stat-item">
                  <span>Format</span>
                  <span style={{ color: '#22d3ee' }}>{currentFileType.toUpperCase()}</span>
                </div>
                <div className="stat-item">
                  <span>Vertices</span>
                  <span>{currentStats.vertices.toLocaleString()}</span>
                </div>
                <div className="stat-item">
                  <span>Faces</span>
                  <span>{currentStats.faces.toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Camera snaps */}
            <div className="viewer-camera-snaps">
              <button className="snap-btn" onClick={() => setCameraPreset('front')}>Front</button>
              <button className="snap-btn" onClick={() => setCameraPreset('top')}>Top</button>
              <button className="snap-btn" onClick={() => setCameraPreset('side')}>Side</button>
              <button className="snap-btn" onClick={() => setCameraPreset('reset')}>Reset</button>
            </div>
          </div>

          {/* Sidebar Panel: Controls */}
          <div className="viewer-sidebar-controls">
            
            {/* Group 1: Shading */}
            <div className="control-group-card">
              <div className="group-title">
                <Eye size={12} />
                Shading
              </div>
              <div className="option-btn-grid">
                <button 
                  className={`opt-btn ${shadingMode === 'solid' ? 'active' : ''}`}
                  onClick={() => setShadingMode('solid')}
                >
                  Solid
                </button>
                <button 
                  className={`opt-btn ${shadingMode === 'wireframe' ? 'active' : ''}`}
                  onClick={() => setShadingMode('wireframe')}
                >
                  Wire
                </button>
                <button 
                  className={`opt-btn-full ${shadingMode === 'points' ? 'active' : ''}`}
                  onClick={() => setShadingMode('points')}
                  style={{ gridColumn: 'span 2' }}
                >
                  Points
                </button>
              </div>
            </div>

            {/* Group 2: Lighting Presets */}
            <div className="control-group-card">
              <div className="group-title">
                <Sun size={12} />
                Lighting
              </div>
              <div className="option-btn-grid">
                <button 
                  className={`opt-btn ${lightingPreset === 'studio' ? 'active' : ''}`}
                  onClick={() => setLightingPreset('studio')}
                >
                  Studio
                </button>
                <button 
                  className={`opt-btn ${lightingPreset === 'warm' ? 'active' : ''}`}
                  onClick={() => setLightingPreset('warm')}
                >
                  Warm
                </button>
                <button 
                  className={`opt-btn ${lightingPreset === 'neon' ? 'active' : ''}`}
                  onClick={() => setLightingPreset('neon')}
                >
                  Neon
                </button>
                <button 
                  className={`opt-btn ${lightingPreset === 'ambient' ? 'active' : ''}`}
                  onClick={() => setLightingPreset('ambient')}
                >
                  Flat
                </button>
              </div>
            </div>

            {/* Group 3: View Helpers */}
            <div className="control-group-card">
              <div className="group-title">
                <GridIcon size={12} />
                Helpers
              </div>
              <button 
                className={`opt-btn-full ${showGrid ? 'active' : ''}`}
                onClick={() => setShowGrid(!showGrid)}
              >
                Grid Floor
              </button>
              <button 
                className={`opt-btn-full ${showAxes ? 'active' : ''}`}
                onClick={() => setShowAxes(!showAxes)}
                style={{ marginTop: '4px' }}
              >
                Axes Guide
              </button>
            </div>

            {/* Group 4: Rotation */}
            <div className="control-group-card">
              <div className="group-title">
                <RotateCw size={12} />
                Rotation
              </div>
              <button 
                className={`opt-btn-full ${autoRotate ? 'active' : ''}`}
                onClick={() => setAutoRotate(!autoRotate)}
              >
                {autoRotate ? 'Auto Spin: ON' : 'Auto Spin: OFF'}
              </button>
              {autoRotate && (
                <div className="slider-container" style={{ marginTop: '8px' }}>
                  <div className="slider-label-row">
                    <span>Speed</span>
                    <span>{rotationSpeed.toFixed(1)}x</span>
                  </div>
                  <input 
                    type="range" 
                    min="0.2" 
                    max="6" 
                    step="0.2" 
                    value={rotationSpeed} 
                    onChange={(e) => setRotationSpeed(parseFloat(e.target.value))}
                    className="viewer-slider"
                  />
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
