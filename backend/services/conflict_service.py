"""Conflict prediction service – risk scoring, conflict mapping, root cause analysis."""

from __future__ import annotations

from git import Repo
from services.repo_service import resolve_branch, get_divergence_info, get_branch_commits
from services.diff_service import (
    get_modified_files,
    find_overlapping_files,
    get_full_file_diff,
)
from utils.logger import get_logger

log = get_logger(__name__)


def _risk_label(score: float) -> str:
    if score >= 75:
        return "critical"
    if score >= 50:
        return "high"
    if score >= 25:
        return "medium"
    return "low"


def compute_file_risk_score(
    diff_info: dict,
    divergence_days: float,
    file_path: str,
) -> float:
    """
    Compute risk score (0-100) for a single file based on:
      - Overlap severity (40%)
      - Line-range breadth  (20%)
      - Function conflicts  (20%)
      - Divergence duration  (20%)
    """
    overlap_count = len(diff_info.get("overlapping_ranges", []))
    func_conflict_count = len(diff_info.get("function_conflicts", []))
    source_change_count = len(diff_info.get("source_changes", []))
    target_change_count = len(diff_info.get("target_changes", []))

    # 1. Overlap severity (0-40)
    overlap_score = min(overlap_count * 15, 40)

    # 2. Line-range breadth (0-20)
    total_changed = source_change_count + target_change_count
    breadth_score = min(total_changed * 4, 20)

    # 3. Function conflicts (0-20)
    func_score = min(func_conflict_count * 10, 20)

    # 4. Divergence duration (0-20) – risk increases with time
    div_score = min(divergence_days * 1.5, 20)

    total = overlap_score + breadth_score + func_score + div_score
    return round(min(total, 100), 1)


def compute_overall_risk(file_scores: list[float]) -> float:
    """Aggregate file-level scores into an overall repository risk score."""
    if not file_scores:
        return 0.0
    # Weighted: max file score contributes 60%, average contributes 40%
    max_score = max(file_scores)
    avg_score = sum(file_scores) / len(file_scores)
    overall = max_score * 0.6 + avg_score * 0.4
    # Boost if many files are conflicting
    if len(file_scores) >= 5:
        overall = min(overall * 1.15, 100)
    elif len(file_scores) >= 3:
        overall = min(overall * 1.08, 100)
    return round(overall, 1)


def generate_root_cause(file_path: str, diff_info: dict) -> str:
    """Generate a human-readable root cause explanation for a file conflict."""
    parts = []
    overlaps = diff_info.get("overlapping_ranges", [])
    func_conflicts = diff_info.get("function_conflicts", [])
    source_changes = diff_info.get("source_changes", [])
    target_changes = diff_info.get("target_changes", [])

    if overlaps:
        ranges_str = ", ".join(f"lines {o['start']}-{o['end']}" for o in overlaps[:3])
        parts.append(f"Both branches modify overlapping regions in `{file_path}` ({ranges_str}).")

    if func_conflicts:
        func_names = ", ".join(f"`{f['name']}()`" for f in func_conflicts[:3])
        parts.append(f"Function-level conflicts detected in: {func_names}.")

    if not overlaps and source_changes and target_changes:
        parts.append(
            f"`{file_path}` is modified in both branches with {len(source_changes)} source "
            f"change(s) and {len(target_changes)} target change(s), but no direct line overlaps."
        )

    if not parts:
        parts.append(f"`{file_path}` is modified in both branches.")

    return " ".join(parts)


def build_conflict_map(repo: Repo, source: str, target: str) -> dict:
    """
    Run the full conflict analysis pipeline and return structured results.

    Returns dict compatible with AnalysisResponse fields.
    """
    log.info("Building conflict map: %s vs %s", source, target)

    # Resolve branches
    src_ref = resolve_branch(repo, source)
    tgt_ref = resolve_branch(repo, target)

    # Divergence info
    div_info = get_divergence_info(repo, source, target)
    merge_base = div_info.get("merge_base")

    if merge_base is None:
        return {
            "file_conflicts": [],
            "overall_risk_score": 0,
            "risk_label": "low",
            "total_files_analyzed": 0,
            "conflicting_files_count": 0,
            "timeline": div_info,
            "summary": "Could not determine a common ancestor between the branches.",
        }

    mb_hexsha = merge_base.hexsha

    # Modified files
    source_files = get_modified_files(repo, merge_base, src_ref)
    target_files = get_modified_files(repo, merge_base, tgt_ref)
    overlapping_paths = find_overlapping_files(source_files, target_files)

    total_files = len(set(f["path"] for f in source_files) | set(f["path"] for f in target_files))

    log.info(
        "Found %d overlapping files out of %d total modified",
        len(overlapping_paths),
        total_files,
    )

    # Analyze each overlapping file
    file_conflicts = []
    file_scores = []

    for fpath in overlapping_paths:
        diff_info = get_full_file_diff(repo, mb_hexsha, src_ref, tgt_ref, fpath)
        risk = compute_file_risk_score(diff_info, div_info.get("divergence_days", 0), fpath)
        root_cause = generate_root_cause(fpath, diff_info)

        file_scores.append(risk)
        file_conflicts.append({
            "file_path": fpath,
            "risk_level": _risk_label(risk),
            "risk_score": risk,
            "conflict_detail": diff_info,
            "root_cause": root_cause,
            "modified_in_source": True,
            "modified_in_target": True,
        })

    # Sort by risk descending
    file_conflicts.sort(key=lambda x: x["risk_score"], reverse=True)

    overall_risk = compute_overall_risk(file_scores)

    # Timeline data
    source_commits = get_branch_commits(repo, source, limit=20)
    target_commits = get_branch_commits(repo, target, limit=20)

    timeline = {
        "merge_base_hash": div_info.get("merge_base_hash", ""),
        "merge_base_date": div_info.get("merge_base_date", ""),
        "source_commits": source_commits,
        "target_commits": target_commits,
        "divergence_days": div_info.get("divergence_days", 0),
    }

    # Summary
    if overall_risk >= 75:
        summary = f"⚠️ Critical merge conflict risk ({overall_risk}/100). {len(overlapping_paths)} file(s) have overlapping changes that will likely cause merge conflicts."
    elif overall_risk >= 50:
        summary = f"🔶 High merge conflict risk ({overall_risk}/100). Several files have overlapping modifications that may cause conflicts."
    elif overall_risk >= 25:
        summary = f"🔵 Moderate merge conflict risk ({overall_risk}/100). Some overlapping changes detected but conflicts may be resolvable."
    else:
        summary = f"✅ Low merge conflict risk ({overall_risk}/100). Minimal overlapping changes detected."

    return {
        "file_conflicts": file_conflicts,
        "overall_risk_score": overall_risk,
        "risk_label": _risk_label(overall_risk),
        "total_files_analyzed": total_files,
        "conflicting_files_count": len(overlapping_paths),
        "timeline": timeline,
        "summary": summary,
    }
