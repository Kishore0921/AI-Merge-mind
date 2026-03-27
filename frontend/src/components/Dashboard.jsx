import { useState } from 'react';
import { analyzeRepo } from '../api/client';
import RepoInput from './RepoInput';
import LoadingOverlay from './LoadingOverlay';
import RiskScore from './RiskScore';
import ConflictMap from './ConflictMap';
import Timeline from './Timeline';
import Heatmap from './Heatmap';
import FileList from './FileList';
import ConflictDetail from './ConflictDetail';
import RootCause from './RootCause';
import Suggestions from './Suggestions';
import './Dashboard.css';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const handleAnalyze = async (request) => {
    setLoading(true);
    setError(null);
    setData(null);
    setSelectedFile(null);

    try {
      const result = await analyzeRepo(request);
      setData(result);
      if (result.file_conflicts && result.file_conflicts.length > 0) {
        setSelectedFile(result.file_conflicts[0]);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Analysis failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="dashboard">
      {loading && <LoadingOverlay />}

      <div className="dashboard-inner">
        {/* Input Section */}
        <section className="dash-section input-section">
          <RepoInput onSubmit={handleAnalyze} isLoading={loading} />
        </section>

        {/* Error */}
        {error && (
          <section className="dash-section">
            <div className="error-card glass-card">
              <span className="error-icon">⚠️</span>
              <div>
                <h4>Analysis Failed</h4>
                <p>{error}</p>
              </div>
            </div>
          </section>
        )}

        {/* Results */}
        {data && (
          <>
            {/* Summary Bar */}
            <section className="dash-section">
              <div className="summary-bar glass-card">
                <p className="summary-text">{data.summary}</p>
                <div className="summary-stats">
                  <div className="stat">
                    <span className="stat-value">{data.total_files_analyzed}</span>
                    <span className="stat-label">Files Analyzed</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{data.conflicting_files_count}</span>
                    <span className="stat-label">Conflicts Found</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{data.analysis_duration_seconds}s</span>
                    <span className="stat-label">Duration</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{data.analysis_id}</span>
                    <span className="stat-label">Analysis ID</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Top Row: Risk + File List */}
            <section className="dash-section dash-grid-top">
              <RiskScore score={data.overall_risk_score} label={data.risk_label} />
              <FileList
                fileConflicts={data.file_conflicts}
                selectedFile={selectedFile}
                onFileSelect={setSelectedFile}
              />
            </section>

            {/* Conflict Map */}
            {data.file_conflicts.length > 0 && (
              <section className="dash-section">
                <ConflictMap
                  fileConflicts={data.file_conflicts}
                  onFileSelect={setSelectedFile}
                />
              </section>
            )}

            {/* Conflict Detail */}
            <section className="dash-section">
              <ConflictDetail file={selectedFile} />
            </section>

            {/* Timeline */}
            <section className="dash-section">
              <Timeline timeline={data.timeline} />
            </section>

            {/* Heatmap */}
            {data.file_conflicts.length > 0 && (
              <section className="dash-section">
                <Heatmap fileConflicts={data.file_conflicts} />
              </section>
            )}

            {/* Root Cause */}
            <section className="dash-section">
              <RootCause fileConflicts={data.file_conflicts} />
            </section>

            {/* Suggestions */}
            <section className="dash-section">
              <Suggestions suggestions={data.suggestions} />
            </section>
          </>
        )}

        {/* Empty State */}
        {!data && !loading && !error && (
          <section className="dash-section">
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.2">
                  <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/>
                  <path d="M9 18c-4.51 2-5-2-7-2"/>
                </svg>
              </div>
              <h3 className="glow-text">Ready to Analyze</h3>
              <p>Enter a repository URL and branch names above to predict merge conflicts</p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
