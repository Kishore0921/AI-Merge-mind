import './RootCause.css';

export default function RootCause({ fileConflicts = [] }) {
  const causes = fileConflicts.filter(f => f.root_cause);

  if (causes.length === 0) return null;

  return (
    <div className="root-cause glass-card" id="root-cause-panel">
      <div className="rc-header">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 16v-4"/><path d="M12 8h.01"/>
        </svg>
        <h3>Root Cause Analysis</h3>
      </div>
      <div className="rc-cards">
        {causes.map((f, i) => (
          <div key={f.file_path} className="rc-card" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="rc-card-header">
              <span className="rc-file">{f.file_path.split('/').pop()}</span>
              <span className={`badge badge-${f.risk_level}`}>{f.risk_level}</span>
            </div>
            <p className="rc-text">{f.root_cause}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
