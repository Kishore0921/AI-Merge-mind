# MergeMind AI - Complete Setup & Usage Guide

## System Overview

MergeMind AI is a full-stack Git merge conflict prediction and visualization system that analyzes branches and provides actionable recommendations **before conflicts occur**.

### Technology Stack

- **Backend**: Python 3.10+ with FastAPI
- **Frontend**: React 19 with Vite
- **Analysis Engine**: GitPython + difflib
- **Visualizations**: D3.js for interactive conflict maps and heatmaps
- **Client API**: Axios

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- Git
- npm

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Backend runs at**: `http://localhost:8000`
**API Docs**: `http://localhost:8000/docs`
**Health Check**: `http://localhost:8000/api/health`

### 2. Frontend Setup

```bash
cd frontend
npm install
npx vite --port 5173
```

**Frontend runs at**: `http://localhost:5173`

---

## Core Features

### 1. File-Level Conflict Detection
- Identifies which files are modified in both branches
- Computes overlap severity

### 2. Line-Level Analysis
- Pinpoints exact line ranges with conflicts
- Shows code snippets for context

### 3. Function-Level Conflicts
- Detects when the same functions are modified
- Identifies function-level overlaps

### 4. Risk Scoring (0-100)
- **Critical (75+)**: Immediate action required
- **High (50-74)**: Careful merge planning needed
- **Medium (25-49)**: Manageable with review
- **Low (0-24)**: Minimal conflict risk

### 5. Root Cause Analysis
- Human-readable explanations for each conflict
- Identifies specific functions and ranges

### 6. Actionable Recommendations
- Merge strategy suggestions (fast-forward, rebase, squash)
- Refactoring opportunities
- Sync timing recommendations
- Per-file resolution steps

### 7. Interactive Visualizations
- **Conflict Map**: Treemap showing file risk distribution
- **Risk Heatmap**: Directory-based heat visualization
- **Branch Timeline**: Commit history with divergence point
- **Real-time Status**: Live analysis progress

---

## API Endpoints

### POST `/api/analyze`
Run full conflict analysis on a repository.

**Request**:
```json
{
  "repo_url": "https://github.com/user/repo.git",
  "source_branch": "feature/new-api",
  "target_branch": "main"
}
```

**Response**:
```json
{
  "analysis_id": "a1b2c3d4",
  "overall_risk_score": 65.3,
  "risk_label": "high",
  "total_files_analyzed": 42,
  "conflicting_files_count": 5,
  "file_conflicts": [
    {
      "file_path": "src/auth.py",
      "risk_score": 85.2,
      "risk_level": "critical",
      "root_cause": "Both branches modify lines 45-52...",
      "conflict_detail": { ... }
    }
  ],
  "timeline": { ... },
  "suggestions": [ ... ],
  "summary": "⚠️ Critical merge conflict risk...",
  "analysis_duration_seconds": 3.2
}
```

### GET `/api/health`
Health check endpoint.

### GET `/api/analysis/{analysis_id}`
Retrieve cached analysis result.

---

## Usage Examples

### Example 1: Analyze a Public Repository

1. Open `http://localhost:5173`
2. Enter:
   - **Repository URL**: `https://github.com/facebook/react.git`
   - **Source Branch**: `main`
   - **Target Branch**: `experimental`
3. Click **Analyze Merge Conflicts**
4. View results in the dashboard

### Example 2: Analyze a Local Repository

1. Enter local path:
   - **Repository URL**: `C:/path/to/your/repo`
   - **Source Branch**: `feature-branch`
   - **Target Branch**: `develop`
2. Analyze and review conflicts

---

## Dashboard Layout

The analysis results are displayed in a comprehensive dashboard:

1. **Risk Score** (Left): Large visual indicator with D3.js circular gauge
2. **File List** (Right): Sorted list of conflicting files with inline badges
3. **Conflict Map**: Treemap visualization of file risk distribution
4. **Conflict Detail**: Detailed view of selected file with line ranges and functions
5. **Branch Timeline**: Visual timeline showing commits and divergence point
6. **Risk Heatmap**: Directory-based heat visualization
7. **Root Cause**: Analysis of why conflicts will occur
8. **Recom mendations**: Actionable merge strategies and refactoring suggestions

---

## Architecture

```
backend/
├── main.py                # FastAPI entry point
├── routers/analysis.py    # API endpoints
├── services/
│   ├── repo_service.py    # Git operations (clone, branch analysis)
│   ├── diff_service.py    # Line & function-level diff detection
│   ├── conflict_service.py # Risk scoring & conflict mapping
│   └── suggestion_service.py # Recommendations generation
├── models/schemas.py      # Pydantic request/response models
└── utils/logger.py        # Structured logging

frontend/
├── src/
│   ├── App.jsx            # Main app component
│   ├── api/client.js      # Axios API client
│   ├── components/
│   │   ├── Dashboard.jsx  # Main dashboard
│   │   ├── RepoInput.jsx  # Input form
│   │   ├── RiskScore.jsx  # Risk gauge visualization
│   │   ├── ConflictMap.jsx # Treemap visualization
│   │   ├── Heatmap.jsx    # Risk heatmap
│   │   ├── Timeline.jsx   # Branch divergence timeline
│   │   ├── FileList.jsx   # File conflict list
│   │   ├── ConflictDetail.jsx # Detailed file view
│   │   ├── RootCause.jsx  # Root cause analysis
│   │   ├── Suggestions.jsx # Recommendations
│   │   ├── Header.jsx     # Header
│   │   └── LoadingOverlay.jsx # Loading animation
│   └── styles/            # CSS modules
├── package.json
└── vite.config.js
```

---

## Key Algorithms

### Risk Score Calculation

For each file:
```
Overall Risk (0-100) = 
  (Overlap Severity × 0.40) +    # Number & range of overlaps
  (Line Range Breadth × 0.20) +  # Total lines changed
  (Function Conflicts × 0.20) +  # Same functions modified
  (Divergence Time × 0.20)       # Days branches diverged
```

Repository risk aggregates using:
```
Repository Risk = 
  (Max File Score × 0.60) +  # Highlight worst conflicts
  (Avg File Score × 0.40) +  # Reflects overall state
  Multiplier(# conflicting files)  # Scale for file count
```

### Branch Divergence Analysis

1. Find merge base (last common commit)
2. Count commits ahead on each branch
3. Calculate days since divergence
4. Impact risk scoring

### Function Detection

Uses language-specific regex patterns to identify functions in:
- Python (def)
- JavaScript (function, const/let arrow)
- Java/C# (public/private methods)
- Go (func)

---

## Performance Characteristics

- **Small repos** (<1000 commits): ~1-2 seconds
- **Medium repos** (<10,000 commits): ~3-5 seconds
- **Large repos** (<50,000 commits): ~5-15 seconds
- **Very large repos**: Caching + incremental analysis

---

## Troubleshooting

### Backend Issues

**"Failed to clone repository"**
- Verify Git is installed and on PATH
- Check repo URL is accessible
- For private repos, ensure credentials are configured

**"Branch not found"**
- Verify branch names are correct
- Ensure branches exist locally or in remote
- Check for typos in branch names

### Frontend Issues

**"Cannot connect to backend"**
- Verify backend is running on `http://localhost:8000`
- Check CORS settings (should allow localhost:5173)
- Clear browser cache

**"Analysis stuck on loading"**
- Check browser console for errors
- Verify backend logs for exceptions
- Restart backend if needed

---

## Deployment

### Production Backend

```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

### Production Frontend

```bash
npm run build
# Serve dist/ folder with a static server
```

### Docker Deployment (Optional)

Create `Dockerfile`:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install -r requirements.txt
COPY backend/ .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0"]
```

---

## Future Enhancements

- [ ] MongoDB persistence for historical analysis
- [ ] GitHub/GitLab webhook integration
- [ ] IDE plugin support (VSCode, JetBrains)
- [ ] Asynchronous analysis with job queue
- [ ] Merge conflict simulation
- [ ] Team collaboration annotations
- [ ] Custom risk scoring rules
- [ ] Machine learning-based optimization

---

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Ensure tests pass
5. Submit a pull request

---

## License

MIT License - See LICENSE file for details

---

## Support

For issues, questions, or suggestions, please open an issue on GitHub or contact the development team.

**Created for the Ideathon Challenge**  
*Predicting and preventing merge conflicts before they happen.*
