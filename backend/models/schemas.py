"""Pydantic models for MergeMind AI request/response schemas."""

from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field


# ── Request Models ──────────────────────────────────────────────────────────

class AnalysisRequest(BaseModel):
    repo_url: str = Field(..., description="Git repository URL or local path")
    source_branch: str = Field(..., description="Source branch name")
    target_branch: str = Field(..., description="Target branch name")


# ── Response Sub-Models ─────────────────────────────────────────────────────

class LineDiff(BaseModel):
    start: int
    end: int
    content: str = ""

class FunctionConflict(BaseModel):
    name: str
    source_lines: LineDiff
    target_lines: LineDiff
    severity: str = "medium"

class ConflictDetail(BaseModel):
    source_changes: list[LineDiff] = []
    target_changes: list[LineDiff] = []
    overlapping_ranges: list[LineDiff] = []
    function_conflicts: list[FunctionConflict] = []
    source_snippet: str = ""
    target_snippet: str = ""

class FileConflict(BaseModel):
    file_path: str
    risk_level: str = "low"              # low | medium | high | critical
    risk_score: float = 0.0
    conflict_detail: ConflictDetail = ConflictDetail()
    root_cause: str = ""
    modified_in_source: bool = False
    modified_in_target: bool = False

class CommitInfo(BaseModel):
    hash: str
    message: str
    author: str
    date: str
    branch: str

class TimelineData(BaseModel):
    merge_base_hash: str = ""
    merge_base_date: str = ""
    source_commits: list[CommitInfo] = []
    target_commits: list[CommitInfo] = []
    divergence_days: float = 0.0

class Suggestion(BaseModel):
    category: str          # strategy | refactor | sync | resolution
    title: str
    description: str
    priority: str = "medium"
    steps: list[str] = []

class AnalysisResponse(BaseModel):
    analysis_id: str
    repo_url: str
    source_branch: str
    target_branch: str
    overall_risk_score: float = 0.0
    risk_label: str = "low"
    total_files_analyzed: int = 0
    conflicting_files_count: int = 0
    file_conflicts: list[FileConflict] = []
    timeline: TimelineData = TimelineData()
    suggestions: list[Suggestion] = []
    summary: str = ""
    analysis_duration_seconds: float = 0.0
