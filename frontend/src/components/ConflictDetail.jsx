import './ConflictDetail.css';

export default function ConflictDetail({ file }) {
  if (!file) {
    return (
      <div className="conflict-detail glass-card" id="conflict-detail-panel">
        <div className="detail-empty">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          <p>Select a file to view conflict details</p>
        </div>
      </div>
    );
  }

  const detail = file.conflict_detail || {};
  const overlaps = detail.overlapping_ranges || [];
  const funcConflicts = detail.function_conflicts || [];
  const sourceChanges = detail.source_changes || [];
  const targetChanges = detail.target_changes || [];

  return (
    <div className="conflict-detail glass-card" id="conflict-detail-panel">
      <div className="detail-header">
        <h3>{file.file_path.split('/').pop()}</h3>
        <span className={`badge badge-${file.risk_level}`}>{file.risk_level} — {file.risk_score}</span>
      </div>
      <p className="detail-path">{file.file_path}</p>

      {/* Root Cause */}
      <div className="detail-section">
        <h4>📋 Root Cause</h4>
        <p className="root-cause-text">{file.root_cause || 'No root cause information available.'}</p>
      </div>

      {/* Line Overlaps */}
      {overlaps.length > 0 && (
        <div className="detail-section">
          <h4>⚡ Overlapping Line Regions</h4>
          <div className="line-ranges">
            {overlaps.map((o, i) => (
              <div key={i} className="line-range overlap">
                <span className="range-badge">L{o.start}–{o.end}</span>
                <span className="range-desc">{o.content}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Function Conflicts */}
      {funcConflicts.length > 0 && (
        <div className="detail-section">
          <h4>🔧 Function-Level Conflicts</h4>
          <div className="func-conflicts">
            {funcConflicts.map((fn, i) => (
              <div key={i} className="func-item">
                <code>{fn.name}()</code>
                <span className={`badge badge-${fn.severity}`}>{fn.severity}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Source vs Target */}
      <div className="detail-changes">
        <div className="change-col">
          <h4 className="change-title source-title">Source Changes ({sourceChanges.length})</h4>
          {sourceChanges.slice(0, 5).map((c, i) => (
            <div key={i} className="line-range source">
              <span className="range-badge">L{c.start}–{c.end}</span>
              {c.content && <pre className="snippet">{c.content}</pre>}
            </div>
          ))}
        </div>
        <div className="change-col">
          <h4 className="change-title target-title">Target Changes ({targetChanges.length})</h4>
          {targetChanges.slice(0, 5).map((c, i) => (
            <div key={i} className="line-range target">
              <span className="range-badge">L{c.start}–{c.end}</span>
              {c.content && <pre className="snippet">{c.content}</pre>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
