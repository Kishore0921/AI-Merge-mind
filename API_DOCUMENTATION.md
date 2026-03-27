# MergeMind AI API Documentation

## Base URL
```
http://localhost:8000/api
```

## Auto-Generated OpenAPI Docs
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

---

## Authentication
Currently, the API is open (no authentication required). For production, add API key or OAuth2.

---

## Endpoints

### 1. Health Check
Check if the backend is online.

**Endpoint**: `GET /api/health`

**Response**: 
```json
{
  "status": "healthy",
  "service": "MergeMind AI"
}
```

**Status Codes**:
- `200 OK` - Service is healthy

---

### 2. Analyze Repository
Run complete conflict analysis on a repository.

**Endpoint**: `POST /api/analyze`

**Request Body**:
```json
{
  "repo_url": "https://github.com/user/repo.git",
  "source_branch": "feature/my-feature",
  "target_branch": "main"
}
```

**Parameters**:
| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `repo_url` | string | Git repository URL or local path | `https://github.com/facebook/react.git` or `C:\my-repo` |
| `source_branch` | string | Branch to merge FROM | `feature/new-api` |
| `target_branch` | string | Branch to merge INTO | `main` or `develop` |

**Response**:
```json
{
  "analysis_id": "8a4f2b9",
  "repo_url": "https://github.com/user/repo.git",
  "source_branch": "feature/new-api",
  "target_branch": "main",
  "overall_risk_score": 67.5,
  "risk_label": "high",
  "total_files_analyzed": 28,
  "conflicting_files_count": 4,
  "file_conflicts": [
    {
      "file_path": "src/services/auth.py",
      "risk_level": "critical",
      "risk_score": 89.2,
      "root_cause": "Both branches modify overlapping regions in `src/services/auth.py` (lines 45-52, lines 78-85). Function-level conflicts detected in: `authenticate()`, `validate_token()`.",
      "modified_in_source": true,
      "modified_in_target": true,
      "conflict_detail": {
        "source_changes": [
          {
            "start": 40,
            "end": 55,
            "content": "def authenticate(username, password):\n    ..."
          }
        ],
        "target_changes": [
          {
            "start": 40,
            "end": 60,
            "content": "def authenticate(username, password, mfa=False):\n    ..."
          }
        ],
        "overlapping_ranges": [
          {
            "start": 45,
            "end": 52,
            "content": "Lines 45-52 modified in both branches"
          }
        ],
        "function_conflicts": [
          {
            "name": "authenticate",
            "severity": "high",
            "source_lines": { "start": 40, "end": 55 },
            "target_lines": { "start": 40, "end": 60 }
          }
        ],
        "source_snippet": "def authenticate(username, password):",
        "target_snippet": "def authenticate(username, password, mfa=False):"
      }
    }
  ],
  "timeline": {
    "merge_base_hash": "a1b2c3d",
    "merge_base_date": "2026-03-15T10:30:00",
    "divergence_days": 5.2,
    "source_commits": [
      {
        "hash": "xyz1234",
        "message": "Add MFA support",
        "author": "Alice <alice@example.com>",
        "date": "2026-03-25T14:20:00",
        "branch": "feature/new-api"
      }
    ],
    "target_commits": [
      {
        "hash": "abc5678",
        "message": "Refactor auth module",
        "author": "Bob <bob@example.com>",
        "date": "2026-03-24T09:15:00",
        "branch": "main"
      }
    ]
  },
  "suggestions": [
    {
      "category": "strategy",
      "title": "Rebase Before Merging",
      "description": "Moderate-to-high risk with 1 critical file. Rebase the source branch first to minimize conflict complexity.",
      "priority": "high",
      "steps": [
        "Run `git checkout feature/new-api`",
        "Run `git rebase main` to replay commits",
        "Resolve any conflicts commit-by-commit",
        "...more steps..."
      ]
    },
    {
      "category": "sync",
      "title": "Consider Regular Sync",
      "description": "Branches diverged 5 days ago. A routine sync would help keep conflicts minimal.",
      "priority": "medium",
      "steps": [ ... ]
    },
    {
      "category": "refactor",
      "title": "Split High-Conflict Files",
      "description": "Consider splitting `src/services/auth.py` into smaller, more focused modules.",
      "priority": "high",
      "steps": [ ... ]
    },
    {
      "category": "resolution",
      "title": "Resolve Conflicts in `src/services/auth.py`",
      "description": "Both branches modify overlapping regions in `src/services/auth.py`...",
      "priority": "critical",
      "steps": [
        "Open `src/services/auth.py` in your editor",
        "Navigate to lines 45-52 – both branches modify this region",
        "Compare the source and target versions",
        "...more steps..."
      ]
    }
  ],
  "summary": "🔶 High merge conflict risk (67.5/100). Several files have overlapping modifications that may cause conflicts.",
  "analysis_duration_seconds": 4.23
}
```

**Response Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `analysis_id` | string | Unique ID for caching |
| `overall_risk_score` | float | Repository-level risk (0-100) |
| `risk_label` | string | `critical`, `high`, `medium`, `low` |
| `total_files_analyzed` | int | Total files modified in both branches |
| `conflicting_files_count` | int | Files with overlapping changes |
| `file_conflicts` | array | List of file conflict objects |
| `timeline` | object | Branch divergence info |
| `suggestions` | array | Actionable recommendations |
| `summary` | string | Human-readable summary with emoji |
| `analysis_duration_seconds` | float | Time taken to analyze |

**Status Codes**:
- `200 OK` - Analysis completed successfully
- `400 Bad Request` - Invalid request parameters
- `502 Bad Gateway` - Git operation failed (e.g., repo unreachable)
- `500 Internal Server Error` - Unexpected error

**Error Response Example**:
```json
{
  "detail": "Failed to clone repository: repository not found"
}
```

---

### 3. Get Cached Analysis
Retrieve a previously run analysis by ID.

**Endpoint**: `GET /api/analysis/{analysis_id}`

**Path Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `analysis_id` | string | ID from previous analysis |

**Response**: Same as `/api/analyze` response

**Status Codes**:
- `200 OK` - Analysis found
- `404 Not Found` - Analysis ID not in cache

---

## Data Models

### FileConflict
```typescript
{
  file_path: string;           // e.g., "src/components/App.jsx"
  risk_level: "low" | "medium" | "high" | "critical";
  risk_score: number;          // 0-100
  root_cause: string;          // Human-readable explanation
  modified_in_source: boolean;
  modified_in_target: boolean;
  conflict_detail: ConflictDetail;
}
```

### ConflictDetail
```typescript
{
  source_changes: LineDiff[];       // Changes in source branch
  target_changes: LineDiff[];       // Changes in target branch
  overlapping_ranges: LineDiff[];   // Regions modified in both
  function_conflicts: FunctionConflict[]; // Function-level conflicts
  source_snippet: string;           // Code preview
  target_snippet: string;           // Code preview
}
```

### LineDiff
```typescript
{
  start: number;    // Start line (1-indexed)
  end: number;      // End line (1-indexed)
  content: string;  // Code snippet or description
}
```

### FunctionConflict
```typescript
{
  name: string;                      // Function name
  severity: "medium" | "high";       // Conflict severity
  source_lines: LineDiff;            // Source function location
  target_lines: LineDiff;            // Target function location
}
```

### Suggestion
```typescript
{
  category: "strategy" | "refactor" | "sync" | "resolution";
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "critical";
  steps: string[];
}
```

---

## Usage Examples

### cURL Examples

**1. Health Check**
```bash
curl http://localhost:8000/api/health
```

**2. Analyze Public Repo**
```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "repo_url": "https://github.com/facebook/react.git",
    "source_branch": "main",
    "target_branch": "experimental"
  }'
```

**3. Get Cached Result**
```bash
curl http://localhost:8000/api/analysis/a1b2c3d4
```

### Python Examples

```python
import requests

# Health check
response = requests.get("http://localhost:8000/api/health")
print(response.json())

# Run analysis
analysis_request = {
    "repo_url": "https://github.com/user/repo.git",
    "source_branch": "feature/new",
    "target_branch": "main"
}

response = requests.post(
    "http://localhost:8000/api/analyze",
    json=analysis_request
)
result = response.json()

print(f"Risk Score: {result['overall_risk_score']}")
print(f"Conflicts: {result['conflicting_files_count']} files")

for file_conflict in result['file_conflicts']:
    print(f"  - {file_conflict['file_path']}: {file_conflict['risk_level']} risk")
```

### JavaScript/Node.js Examples

```javascript
// Using Axios (as in frontend)
import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000/api'
});

// Run analysis
const result = await API.post('/analyze', {
  repo_url: 'https://github.com/user/repo.git',
  source_branch: 'feature/new',
  target_branch: 'main'
});

console.log(`Overall Risk: ${result.data.overall_risk_score}/100`);
console.log(`Summary: ${result.data.summary}`);

// Get cached analysis
const cached = await API.get(`/analysis/${result.data.analysis_id}`);
```

---

## Rate Limiting

Currently: **No rate limiting** (add in production)

Recommended:
- 10 requests per minute per IP
- Max 5 concurrent analyses

---

## Error Handling

The API returns standard HTTP status codes with JSON error details:

```json
{
  "detail": "Error message describing what went wrong"
}
```

### Common Errors

| Status | Error | Solution |
|--------|-------|----------|
| 400 | `repo_url is required` | Provide valid repository URL |
| 400 | `source_branch must be provided` | Specify source branch name |
| 502 | `Failed to clone repository` | Check repo URL and network |
| 502 | `Branch not found` | Verify branch names exist |
| 500 | `Analysis failed: ...` | Check server logs |

---

## Best Practices

1. **Validation**: Always validate input before sending
2. **Error Handling**: Implement proper error handling in client
3. **Caching**: Store analysis_id to avoid re-running analysis
4. **Timeout**: Set 30-second timeout for `/analyze` endpoint
5. **Local Repos**: For sensitive repos, use local paths instead of URLs

---

## Version History

- **v1.0.0** (Current) - Initial release with core functionality

---

## Support

For API issues or questions, please:
1. Check server logs for detailed errors
2. Visit `http://localhost:8000/docs` for interactive API testing
3. Review error messages in response body
4. Open an issue on GitHub
