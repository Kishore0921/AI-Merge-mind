"""API router – analysis endpoints for MergeMind AI."""

from __future__ import annotations

import time
import uuid

from fastapi import APIRouter, HTTPException
from models.schemas import AnalysisRequest, AnalysisResponse
from services.repo_service import clone_or_open
from services.conflict_service import build_conflict_map
from services.suggestion_service import generate_all_suggestions
from utils.logger import get_logger

log = get_logger(__name__)

router = APIRouter(prefix="/api", tags=["analysis"])

# In-memory cache for recent analyses
_analysis_cache: dict[str, dict] = {}


@router.get("/health")
def health_check():
    return {"status": "healthy", "service": "MergeMind AI"}


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_repository(request: AnalysisRequest):
    """Run full conflict analysis on a repository."""
    log.info(
        "Starting analysis: %s (%s vs %s)",
        request.repo_url,
        request.source_branch,
        request.target_branch,
    )
    start = time.time()

    try:
        # 1. Clone or open repo
        repo = clone_or_open(request.repo_url)

        # 2. Build conflict map
        result = build_conflict_map(repo, request.source_branch, request.target_branch)

        # 3. Generate suggestions
        suggestions = generate_all_suggestions(
            risk_score=result["overall_risk_score"],
            file_conflicts=result["file_conflicts"],
            divergence_days=result.get("timeline", {}).get("divergence_days", 0),
        )

        duration = round(time.time() - start, 2)
        analysis_id = str(uuid.uuid4())[:8]

        response_data = {
            "analysis_id": analysis_id,
            "repo_url": request.repo_url,
            "source_branch": request.source_branch,
            "target_branch": request.target_branch,
            "overall_risk_score": result["overall_risk_score"],
            "risk_label": result["risk_label"],
            "total_files_analyzed": result["total_files_analyzed"],
            "conflicting_files_count": result["conflicting_files_count"],
            "file_conflicts": result["file_conflicts"],
            "timeline": result["timeline"],
            "suggestions": suggestions,
            "summary": result["summary"],
            "analysis_duration_seconds": duration,
        }

        # Cache the result
        _analysis_cache[analysis_id] = response_data
        log.info("Analysis complete in %.2fs – risk: %s", duration, result["risk_label"])

        return AnalysisResponse(**response_data)

    except ValueError as exc:
        log.error("Validation error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        log.error("Runtime error: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception as exc:
        log.exception("Unexpected error during analysis")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(exc)}")


@router.get("/analysis/{analysis_id}", response_model=AnalysisResponse)
def get_analysis(analysis_id: str):
    """Retrieve a cached analysis result by ID."""
    if analysis_id not in _analysis_cache:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return AnalysisResponse(**_analysis_cache[analysis_id])
