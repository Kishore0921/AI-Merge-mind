import './RepoInput.css';

export default function RepoInput({ onSubmit, isLoading }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    onSubmit({
      repo_url: form.get('repo_url'),
      source_branch: form.get('source_branch'),
      target_branch: form.get('target_branch'),
    });
  };

  return (
    <form className="repo-input glass-card" onSubmit={handleSubmit} id="repo-input-form">
      <div className="repo-input-header">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/>
          <path d="M9 18c-4.51 2-5-2-7-2"/>
        </svg>
        <h3>Repository Analysis</h3>
      </div>
      <div className="repo-input-fields">
        <div className="input-group input-group-full">
          <label htmlFor="repo-url">Repository URL or Local Path</label>
          <input
            type="text"
            id="repo-url"
            name="repo_url"
            placeholder="https://github.com/user/repo.git or C:\path\to\repo"
            required
            disabled={isLoading}
          />
        </div>
        <div className="input-row">
          <div className="input-group">
            <label htmlFor="source-branch">Source Branch</label>
            <input
              type="text"
              id="source-branch"
              name="source_branch"
              placeholder="feature-branch"
              required
              disabled={isLoading}
            />
          </div>
          <div className="input-group">
            <label htmlFor="target-branch">Target Branch</label>
            <input
              type="text"
              id="target-branch"
              name="target_branch"
              placeholder="main"
              required
              disabled={isLoading}
            />
          </div>
        </div>
      </div>
      <button type="submit" className="analyze-btn" disabled={isLoading} id="analyze-btn">
        {isLoading ? (
          <>
            <span className="btn-spinner"></span>
            Analyzing...
          </>
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            Analyze Conflicts
          </>
        )}
      </button>
    </form>
  );
}
