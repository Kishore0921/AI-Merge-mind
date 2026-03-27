# MergeMind AI

**Predict, visualize, and resolve Git merge conflicts before they occur.**

MergeMind AI analyzes multiple Git branches, detects merge conflicts at file, line, and function levels, computes conflict risk scores, explains root causes, and provides actionable prevention and resolution strategies.

---

## Quick Start

### Prerequisites
- **Python 3.10+** with `pip`
- **Node.js 18+** with `npm`
- **Git** installed and on PATH

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Backend runs at `http://localhost:8000`. Health check: `GET /api/health`.

### 2. Frontend

```bash
cd frontend
npm install
npx vite --port 5173
```

Open `http://localhost:5173` in your browser.

---

## Architecture

```
backend/
├── main.py                 # FastAPI app with CORS
├── routers/analysis.py     # REST API endpoints
├── services/
│   ├── repo_service.py     # GitPython clone/open/branch analysis
│   ├── diff_service.py     # difflib-based file/line/function diff
│   ├── conflict_service.py # Risk scoring & conflict prediction
│   └── suggestion_service.py # Merge strategies & recommendations
├── models/schemas.py       # Pydantic request/response models
└── utils/logger.py         # Structured logging

frontend/src/
├── App.jsx                 # Root component
├── api/client.js           # Axios API client
└── components/
    ├── Dashboard.jsx       # Main orchestrator
    ├── Header.jsx          # App branding
    ├── RepoInput.jsx       # Repository input form
    ├── LoadingOverlay.jsx  # Analysis progress overlay
    ├── RiskScore.jsx       # D3 animated risk gauge
    ├── ConflictMap.jsx     # D3 treemap of file conflicts
    ├── Timeline.jsx        # D3 branch divergence timeline
    ├── Heatmap.jsx         # D3 risk heatmap by directory
    ├── FileList.jsx        # Affected files with risk badges
    ├── ConflictDetail.jsx  # Line/function-level conflict view
    ├── RootCause.jsx       # Human-readable explanations
    └── Suggestions.jsx     # Prevention & resolution panel
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/analyze` | Run conflict analysis (body: `repo_url`, `source_branch`, `target_branch`) |
| `GET` | `/api/analysis/{id}` | Retrieve cached analysis result |
| `GET` | `/api/health` | Health check |

## Risk Scoring

Scores are computed on a 0-100 scale per file using:
- **Overlap severity** (40%) — number of overlapping changed line ranges
- **Change breadth** (20%) — total changed regions across both branches
- **Function conflicts** (20%) — same functions modified in both branches
- **Divergence duration** (20%) — days since branches diverged

Overall score: weighted combination of max file score (60%) + average (40%) with a bonus for many conflicting files.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, GitPython, difflib, Pydantic |
| Frontend | React 19, Vite 8, D3.js 7 |
| Design | Custom CSS with glassmorphism, Inter + JetBrains Mono |

## License

MIT
