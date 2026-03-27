import './Suggestions.css';

export default function Suggestions({ suggestions = [] }) {
  if (suggestions.length === 0) return null;

  const priorityIcon = (p) => {
    if (p === 'critical') return '🔴';
    if (p === 'high') return '🟠';
    if (p === 'medium') return '🟡';
    return '🟢';
  };

  const categoryIcon = (c) => {
    if (c === 'strategy') return '🎯';
    if (c === 'refactor') return '🔧';
    if (c === 'sync') return '🔄';
    if (c === 'resolution') return '📝';
    return '💡';
  };

  return (
    <div className="suggestions glass-card" id="suggestions-panel">
      <div className="sug-header">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
        </svg>
        <h3>Recommendations</h3>
        <span className="sug-count">{suggestions.length}</span>
      </div>
      <div className="sug-list">
        {suggestions.map((s, i) => (
          <details key={i} className="sug-item" style={{ animationDelay: `${i * 60}ms` }}>
            <summary className="sug-summary">
              <span className="sug-icons">
                <span>{categoryIcon(s.category)}</span>
                <span>{priorityIcon(s.priority)}</span>
              </span>
              <div className="sug-title-block">
                <span className="sug-title">{s.title}</span>
                <span className="sug-category">{s.category}</span>
              </div>
            </summary>
            <div className="sug-body">
              <p className="sug-desc">{s.description}</p>
              {s.steps && s.steps.length > 0 && (
                <ol className="sug-steps">
                  {s.steps.map((step, si) => (
                    <li key={si}>{step}</li>
                  ))}
                </ol>
              )}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
