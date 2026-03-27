# MergeMind AI - Architecture & Design Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Web Browser (React)                        │
│              http://localhost:5173                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │  RepoInput      │  │  Dashboard   │  │  Visualizations │   │
│  │  Component      │  │  Manager     │  │  (D3.js)        │   │
│  └──────┬──────────┘  └──────┬───────┘  └────────┬────────┘   │
│         │                    │                   │              │
│         └────────┬───────────┴───────────────────┘              │
│                  │                                              │
│          Axios HTTP Client                                      │
└──────────────────┼──────────────────────────────────────────────┘
                   │
                   │ REST API (JSON)
                   │
┌──────────────────▼──────────────────────────────────────────────┐
│                  FastAPI Backend                                │
│           http://localhost:8000                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─ Analysis Router ────────────────────────────────────────┐   │
│  │  POST /api/analyze                                       │   │
│  │  GET  /api/analysis/{id}                                 │   │
│  │  GET  /api/health                                        │   │
│  └─ Cache: In-memory dict[analysis_id] ────────────────────┘   │
│                                                                 │
│  ┌─ Conflict Analysis Pipeline ─────────────────────────────┐   │
│  │                                                          │   │
│  │  1. Repository Service                                   │   │
│  │     ├─ clone_or_open(repo_url)                           │   │
│  │     ├─ resolve_branch(repo, branch)                      │   │
│  │     ├─ get_divergence_info(repo, src, tgt)               │   │
│  │     └─ get_branch_commits(repo, branch)                  │   │
│  │                                                          │   │
│  │  2. Diff Analysis Service                                │   │
│  │     ├─ get_modified_files(repo, base, branch)            │   │
│  │     ├─ find_overlapping_files(src, tgt)                  │   │
│  │     ├─ get_line_diffs(repo, base, branch, file)          │   │
│  │     ├─ find_line_overlaps(src_ranges, tgt_ranges)        │   │
│  │     ├─ detect_functions_in_range(content, ranges)        │   │
│  │     └─ get_full_file_diff(repo, merge_base, src, tgt)    │   │
│  │                                                          │   │
│  │  3. Conflict Service                                     │   │
│  │     ├─ compute_file_risk_score(diff, div_days, path)     │   │
│  │     ├─ compute_overall_risk(file_scores)                 │   │
│  │     ├─ generate_root_cause(file, diff_info)              │   │
│  │     └─ build_conflict_map(repo, src, tgt)                │   │
│  │                                                          │   │
│  │  4. Suggestion Service                                   │   │
│  │     ├─ get_merge_strategy(risk, conflicts)               │   │
│  │     ├─ get_refactoring_suggestions(conflicts)            │   │
│  │     ├─ get_sync_recommendations(div_days, risk)          │   │
│  │     ├─ get_resolution_steps(conflicts)                   │   │
│  │     └─ generate_all_suggestions()                        │   │
│  │                                                          │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                 │
└──────────────────┬──────────────────────────────────────────────┘
                   │
                   │ Git Operations (GitPython + Temp Dirs)
                   │
        ┌──────────┴──────────┐
        │                     │
        │    Local Clone →    │
        │    Temp Directory   │
        │    (/tmp or %tmp%)  │
        │                     │
        └──────────┬──────────┘
                   │
    ┌──────────────┴──────────────┐
    │                             │
 Remote Git Repo          Local Git Repo
 (GitHub, GitLab)          (User's system)
```

---

## Data Flow

### 1. User Submits Analysis
```
Frontend (React) 
  → Form Input (repo_url, source_branch, target_branch)
  → LoadingOverlay shows progress
  → Axios POST /api/analyze
```

### 2. Backend Processes Request
```
API Router (/analyze)
  1. Validate input (Pydantic)
  2. Clone/open repository (repo_service)
  3. Build conflict map (conflict_service)
     - Get modified files
     - Find overlapping files
     - Analyze line-level diffs
     - Detect function-level conflicts
     - Compute risk scores
  4. Generate suggestions (suggestion_service)
  5. Cache results with UUID
  6. Return JSON response
```

### 3. Frontend Displays Results
```
Dashboard Component
  ├─ RiskScore: Render circular gauge (D3.js)
  ├─ FileList: Show affected files with badges
  ├─ ConflictMap: Treemap visualization (D3.js)
  ├─ Timeline: Branch timeline (D3.js)
  ├─ Heatmap: Risk distribution (D3.js)
  ├─ ConflictDetail: Selected file details
  ├─ RootCause: Root cause analysis
  └─ Suggestions: Merge strategies & recommendations
```

---

## Risk Scoring Algorithm

### File-Level Risk Score

```
FILE_RISK = 
  (overlap_severity × 0.40) +
  (line_breadth × 0.20) +
  (function_conflicts × 0.20) +
  (divergence_time × 0.20)

Where:
  overlap_severity = min(overlap_count × 15, 40)
  line_breadth = min((src_changes + tgt_changes) × 4, 20)
  function_conflicts = min(func_conflict_count × 10, 20)
  divergence_time = min(divergence_days × 1.5, 20)

Result: 0-100 scale capped at 100
```

### Repository-Level Risk Score

```
REPO_RISK = 
  (max_file_score × 0.60) +
  (avg_file_score × 0.40) +
  multiplier

multiplier:
  - if files >= 5: × 1.15
  - if files >= 3: × 1.08
  - else: × 1.00

Result: 0-100 scale capped at 100
```

### Risk Labels

| Risk Score | Label | Color | Action |
|-----------|-------|-------|--------|
| 75-100 | Critical | 🔴 #ff3366 | Immediate attention required |
| 50-74 | High | 🟠 #ff6b35 | Careful planning needed |
| 25-49 | Medium | 🟡 #ffb400 | Manageable with review |
| 0-24 | Low | 🟢 #00e676 | Minimal risk |

---

## Key Algorithms

### 1. Line-Level Conflict Detection

Uses Python's `difflib.SequenceMatcher` to find:
- **Replace**: Lines changed in both branches
- **Insert**: New lines in both branches
- **Delete**: Lines removed in both branches

```python
# Find overlapping line ranges
for source_range in source_line_ranges:
    for target_range in target_line_ranges:
        if ranges_overlap(source_range, target_range):
            mark_as_conflict()
```

### 2. Function-Level Conflict Detection

Language-specific regex patterns:
- **Python**: `^\s*def\s+(\w+)\s*\(`
- **JavaScript**: `^\s*(async\s+)?function\s+(\w+)\s*\(`
- **Java/C#**: `^\s*(public|private|protected)?\s*\w+\s+(\w+)\s*\(`
- **Go**: `^\s*func\s+(\w+)\s*\(`

```python
# Detect which functions are modified in both branches
source_functions = set(extract_functions(source_content, source_ranges))
target_functions = set(extract_functions(target_content, target_ranges))
conflicting_functions = source_functions & target_functions
```

### 3. Branch Divergence Analysis

```python
merge_base = repo.merge_base(source_branch, target_branch)
source_ahead = count_commits(merge_base + ".." + source_branch)
target_ahead = count_commits(merge_base + ".." + target_branch)
divergence_days = (now - merge_base.commit_date).days
```

---

## Component Hierarchy

```
App
├─ Header
│  └─ MergeMind AI Logo + Status
│
└─ Dashboard
   ├─ RepoInput
   │  └─ Form (repo_url, source_branch, target_branch)
   │
   ├─ LoadingOverlay (conditional)
   │  └─ Animated progress indication
   │
   ├─ Error Card (conditional)
   │  └─ Error message display
   │
   └─ Results Section (conditional)
      ├─ Summary Bar
      │  └─ Stats (files analyzed, conflicts, duration, ID)
      │
      ├─ RiskScore (D3.js circular gauge)
      │  └─ Large visual indicator
      │
      ├─ FileList
      │  └─ Scrollable list of conflicting files
      │
      ├─ ConflictMap (D3.js treemap)
      │  └─ File risk distribution visualization
      │
      ├─ ConflictDetail
      │  ├─ Root cause explanation
      │  ├─ Line overlaps
      │  ├─ Function conflicts
      │  └─ Source vs. target changes
      │
      ├─ Timeline (D3.js)
      │  └─ Branch divergence history
      │
      ├─ Heatmap (D3.js)
      │  └─ Risk distribution by directory
      │
      ├─ RootCause
      │  └─ List of root cause analyses
      │
      └─ Suggestions
         └─ Expandable list of recommendations
```

---

## Technology Choices & Rationale

### Backend: FastAPI
- **Why**: Modern, fast, automatic API documentation
- **Async support**: For future job queue integration
- **Pydantic validation**: Type-safe request/response models
- **Built-in error handling**: Consistent error responses

### Python with GitPython
- **Why**: GitPython is the de-facto Git library for Python
- **Regex-based parsing**: Simple, performant for function detection
- **difflib**: Python standard library for diff analysis
- **No need for heavyweight tools**: Avoids subprocess calls to Git

### React + Vite
- **Why**: Fast HMR dev experience, small bundle size
- **Component-based**: Reusable UI components
- **Hooks**: Modern React pattern for state management
- **Simple setup**: Minimal configuration needed

### D3.js for Visualizations
- **Why**: Maximum flexibility and performance
- **Treemap**: Perfect for showing file risk distribution
- **Transitions**: Smooth animations for UX
- **Binding**: Direct DOM manipulation for complex charts

### CSS Grid + Flexbox
- **Why**: Modern, responsive layout system
- **No external dependencies**: All CSS in modules
- **Dark theme**: Tech-forward aesthetic
- **Accessibility**: Semantic HTML + ARIA ready

---

## Performance Characteristics

### Time Complexity

```
Analysis Pipeline:
  1. Clone repo: O(n) where n = repo size (disk I/O bound)
  2. Get commits: O(c) where c = commit count
  3. Modified files: O(f) where f = files in branches
  4. Line-level diff: O(l) where l = lines per file
  5. Function detection: O(l × p) where p = regex patterns
  6. Risk scoring: O(files × ranges)

Total: O(n + c + f + l + p)
  - Network I/O dominates for remote repos
  - Local repos are fast (< 100ms for small repos)
  - Large repos may take 10-30 seconds
```

### Space Complexity

```
Memory Usage:
  - Clone cache: O(repo_size)
  - Diff analysis: O(files × lines)
  - Risk scores: O(files)
  - Suggestions: O(files × suggestions)

Mitigation:
  - Local temp directories limit disk space
  - In-memory cache only stores recent analyses
  - Results are serializable (can add MongoDB later)
```

### Scalability

```
Current Limitations:
  - Single-threaded analysis per request
  - In-memory caching (no persistence)
  - Temp directory cleanup could be better managed

Potential Improvements:
  - Add job queue (Celery + Redis)
  - MongoDB for persistent caching
  - Incremental analysis (only re-analyze changed files)
  - Distributed analysis for very large repos
```

---

## Error Handling Strategy

```
Layer 1: Input Validation (Pydantic)
  └─ Returns 400 Bad Request with field errors

Layer 2: Git Operations
  └─ ValueError → 400 Bad Request
  └─ GitCommandError → 502 Bad Gateway

Layer 3: Diff Analysis
  └─ FileNotFound → Log warning, continue
  └─ Encoding errors → Graceful fallback (replace char)

Layer 4: General Exception
  └─ HTTPException (status_code=500, detail=...)
  └─ Logged for debugging
  └─ Safe error message to client
```

---

## Security Considerations

### Current (Development)
- ✅ No authentication (localhost only)
- ✅ Input validation via Pydantic
- ✅ Git operations in isolated temp directories

### For Production
- ⚠️ Add API key authentication
- ⚠️ Rate limiting (10 req/min per IP)
- ⚠️ Request timeout (30 seconds)
- ⚠️ Sanitize URLs to prevent injection
- ⚠️ Use environment variables for secrets
- ⚠️ CORS policy more restrictive
- ⚠️ Add HTTPS/TLS

---

## Testing Strategy

### Unit Tests Needed
- `test_risk_scoring.py` - Verify score calculations
- `test_diff_service.py` - Line/function detection
- `test_conflict_service.py` - Conflict mapping

### Integration Tests
- End-to-end analysis on test repositories
- Verify API responses match schema

### Load Testing
- Test with large repositories (100k+ commits)
- Concurrent analysis requests

---

## Future Enhancements

1. **Persistence Layer**
   - MongoDB for historical analysis storage
   - Trend analysis over time

2. **Advanced Features**
   - Merge conflict simulation
   - Commit history analysis
   - Developer collaboration patterns

3. **IDE Integration**
   - VSCode extension
   - JetBrains plugin

4. **Asynchronous Support**
   - Job queue for long-running analyses
   - WebSocket for real-time updates

5. **Machine Learning**
   - Predict conflicts based on historical data
   - Learn team-specific patterns
   - Suggest optimal merge times

6. **Git Integration**
   - GitHub/GitLab webhooks
   - PR auto-analysis
   - Comment suggestions in review

---

## Deployment Checklist

- [ ] Python 3.10+ installed
- [ ] Node.js 18+ installed
- [ ] Git installed and on PATH
- [ ] Backend dependencies: `pip install -r requirements.txt`
- [ ] Frontend dependencies: `npm install`
- [ ] Database (optional): MongoDB setup
- [ ] Environment variables configured
- [ ] Security: API keys, CORS, rate limiting
- [ ] Logging: Centralized log aggregation
- [ ] Monitoring: Health checks, error tracking
- [ ] Documentation: API docs deployed
- [ ] SSL/TLS certificates configured
- [ ] Backup strategy for cached analyses

---

## Conclusion

MergeMind AI combines Git's powerful analysis capabilities with modern web interfaces and visualizations to provide **proactive conflict detection and prevention**. The modular architecture allows for easy extension and integration with existing developer workflows.
