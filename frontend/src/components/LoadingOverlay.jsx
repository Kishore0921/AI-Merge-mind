import './LoadingOverlay.css';

export default function LoadingOverlay() {
  return (
    <div className="loading-overlay" id="loading-overlay">
      <div className="loading-content">
        <div className="loading-rings">
          <div className="ring ring-1"></div>
          <div className="ring ring-2"></div>
          <div className="ring ring-3"></div>
          <div className="loading-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/>
              <path d="M9 18c-4.51 2-5-2-7-2"/>
            </svg>
          </div>
        </div>
        <h3 className="loading-title glow-text">Analyzing Repository</h3>
        <p className="loading-subtitle">Scanning branches, computing diffs, and predicting conflicts...</p>
        <div className="loading-steps">
          <div className="step active">
            <span className="step-dot"></span>
            <span>Cloning repository</span>
          </div>
          <div className="step">
            <span className="step-dot"></span>
            <span>Analyzing branch divergence</span>
          </div>
          <div className="step">
            <span className="step-dot"></span>
            <span>Computing diff overlaps</span>
          </div>
          <div className="step">
            <span className="step-dot"></span>
            <span>Generating predictions</span>
          </div>
        </div>
      </div>
    </div>
  );
}
