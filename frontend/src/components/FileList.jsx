import './FileList.css';

export default function FileList({ fileConflicts = [], selectedFile, onFileSelect }) {
  if (fileConflicts.length === 0) return null;

  return (
    <div className="file-list glass-card" id="file-list-panel">
      <div className="file-list-header">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        <h3>Affected Files</h3>
        <span className="file-count">{fileConflicts.length}</span>
      </div>
      <div className="file-list-items">
        {fileConflicts.map((f, i) => (
          <div
            key={f.file_path}
            className={`file-item ${selectedFile?.file_path === f.file_path ? 'selected' : ''}`}
            style={{ animationDelay: `${i * 60}ms` }}
            onClick={() => onFileSelect(f)}
          >
            <div className="file-item-main">
              <span className="file-icon">
                {f.risk_level === 'critical' ? '🔴' : f.risk_level === 'high' ? '🟠' : f.risk_level === 'medium' ? '🟡' : '🟢'}
              </span>
              <div className="file-info">
                <span className="file-name">{f.file_path.split('/').pop()}</span>
                <span className="file-path">{f.file_path}</span>
              </div>
            </div>
            <div className="file-item-meta">
              <span className={`badge badge-${f.risk_level}`}>{f.risk_level}</span>
              <span className="file-score">{f.risk_score}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
