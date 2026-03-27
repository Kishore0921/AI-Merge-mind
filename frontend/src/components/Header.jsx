import './Header.css';

export default function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="header-logo">
            <svg viewBox="0 0 40 40" width="36" height="36">
              <defs>
                <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00d4ff" />
                  <stop offset="100%" stopColor="#7b61ff" />
                </linearGradient>
              </defs>
              <circle cx="14" cy="14" r="8" fill="none" stroke="url(#logoGrad)" strokeWidth="2.5" opacity="0.8"/>
              <circle cx="26" cy="26" r="8" fill="none" stroke="url(#logoGrad)" strokeWidth="2.5" opacity="0.8"/>
              <path d="M18 18 L22 22" stroke="url(#logoGrad)" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="14" cy="14" r="3" fill="url(#logoGrad)" className="logo-dot"/>
              <circle cx="26" cy="26" r="3" fill="url(#logoGrad)" className="logo-dot-2"/>
            </svg>
          </div>
          <div className="header-text">
            <h1 className="header-title">
              <span className="glow-text">MergeMind</span>
              <span className="header-ai">AI</span>
            </h1>
            <p className="header-tagline">Predict & Resolve Merge Conflicts Before They Happen</p>
          </div>
        </div>
        <div className="header-status">
          <span className="status-dot"></span>
          <span className="status-text">System Online</span>
        </div>
      </div>
    </header>
  );
}
