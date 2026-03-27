"""Suggestion service – merge strategies, refactoring tips, sync & resolution advice."""

from __future__ import annotations

from utils.logger import get_logger

log = get_logger(__name__)


def get_merge_strategy(risk_score: float, file_conflicts: list[dict]) -> dict:
    """Recommend a merge strategy based on risk analysis."""
    conflict_count = len(file_conflicts)
    high_risk_count = sum(1 for f in file_conflicts if f.get("risk_level") in ("high", "critical"))

    if risk_score < 15 and conflict_count == 0:
        return {
            "category": "strategy",
            "title": "Fast-Forward Merge Recommended",
            "description": "No conflicting changes detected. A fast-forward merge should apply cleanly.",
            "priority": "low",
            "steps": [
                "Run `git checkout <target_branch>`",
                "Run `git merge <source_branch> --ff-only`",
                "Verify the merge succeeded with `git log --oneline -5`",
            ],
        }
    elif risk_score < 40 and high_risk_count == 0:
        return {
            "category": "strategy",
            "title": "Standard Merge with Review",
            "description": f"Low-to-moderate risk with {conflict_count} overlapping file(s). A standard merge should work with minor manual resolution.",
            "priority": "medium",
            "steps": [
                "Run `git checkout <target_branch>`",
                "Run `git merge <source_branch>`",
                "If conflicts appear, resolve them in your editor",
                "Run `git add .` and `git commit` to finalize",
                "Review the merged code for logical consistency",
            ],
        }
    elif risk_score < 70:
        return {
            "category": "strategy",
            "title": "Rebase Before Merging",
            "description": f"Moderate risk ({risk_score}/100) with {high_risk_count} high-risk file(s). Rebase the source branch first to minimize conflict complexity.",
            "priority": "high",
            "steps": [
                "Run `git checkout <source_branch>`",
                "Run `git rebase <target_branch>` to replay commits",
                "Resolve any conflicts commit-by-commit (smaller, more manageable)",
                "After rebase completes, run `git checkout <target_branch>`",
                "Run `git merge <source_branch> --ff-only`",
                "Run tests to ensure nothing is broken",
            ],
        }
    else:
        return {
            "category": "strategy",
            "title": "Interactive Rebase + Squash Recommended",
            "description": f"High risk ({risk_score}/100) with {high_risk_count} high-risk file(s). Use interactive rebase to squash related commits and reduce conflict surface.",
            "priority": "critical",
            "steps": [
                "Run `git checkout <source_branch>`",
                "Run `git rebase -i <merge_base_commit>` to squash related commits",
                "Group changes to conflicting files into single commits where possible",
                "Run `git rebase <target_branch>` to replay squashed commits",
                "Resolve conflicts carefully, paying special attention to high-risk files",
                "Run the full test suite after resolution",
                "Consider having a teammate review the resolved conflicts",
            ],
        }


def get_refactoring_suggestions(file_conflicts: list[dict]) -> list[dict]:
    """Suggest refactoring opportunities to reduce future conflicts."""
    suggestions = []

    # Check for large files with many conflicts
    high_conflict_files = [f for f in file_conflicts if f.get("risk_score", 0) >= 50]
    if high_conflict_files:
        file_names = ", ".join(f"`{f['file_path']}`" for f in high_conflict_files[:3])
        suggestions.append({
            "category": "refactor",
            "title": "Split High-Conflict Files",
            "description": f"Consider splitting {file_names} into smaller, more focused modules. Large files with many responsibilities are merge-conflict hotspots.",
            "priority": "high",
            "steps": [
                "Identify distinct responsibilities within each file",
                "Extract related functions/classes into separate modules",
                "Update imports throughout the codebase",
                "Run tests to verify the refactoring didn't break anything",
            ],
        })

    # Check for function-level conflicts
    func_conflict_files = [
        f for f in file_conflicts
        if f.get("conflict_detail", {}).get("function_conflicts", [])
    ]
    if func_conflict_files:
        suggestions.append({
            "category": "refactor",
            "title": "Extract Shared Functions",
            "description": "Multiple branches modify the same functions. Extract shared logic into utility functions or base classes to reduce overlap.",
            "priority": "medium",
            "steps": [
                "Identify functions modified in both branches",
                "Extract common logic into shared utility modules",
                "Have both branches import from the shared module",
                "Apply the Single Responsibility Principle to keep functions focused",
            ],
        })

    if not suggestions:
        suggestions.append({
            "category": "refactor",
            "title": "Code Structure is Clean",
            "description": "No immediate refactoring needed. The current file structure minimizes merge conflicts.",
            "priority": "low",
            "steps": [],
        })

    return suggestions


def get_sync_recommendations(divergence_days: float, risk_score: float) -> dict:
    """Recommend branch synchronization timing."""
    if divergence_days > 14:
        return {
            "category": "sync",
            "title": "Urgent: Sync Branches Immediately",
            "description": f"Branches have diverged for {divergence_days:.0f} days. The longer branches stay apart, the harder conflicts become. Sync now to prevent further drift.",
            "priority": "critical",
            "steps": [
                "Schedule a sync session with your team",
                "Merge the target branch into source branch first to catch up",
                "Resolve any conflicts that arise during sync",
                "Set up a recurring sync schedule (every 2-3 days)",
            ],
        }
    elif divergence_days > 7:
        return {
            "category": "sync",
            "title": "Sync Recommended Soon",
            "description": f"Branches have diverged for {divergence_days:.0f} days. Consider syncing within the next day or two.",
            "priority": "high",
            "steps": [
                "Pull latest changes from the target branch",
                "Run `git merge <target_branch>` into your feature branch",
                "Resolve any conflicts while they're still manageable",
            ],
        }
    elif divergence_days > 3:
        return {
            "category": "sync",
            "title": "Consider Regular Sync",
            "description": f"Branches diverged {divergence_days:.0f} days ago. A routine sync would help keep conflicts minimal.",
            "priority": "medium",
            "steps": [
                "Pull latest from target branch when convenient",
                "Merge or rebase to stay up-to-date",
            ],
        }
    else:
        return {
            "category": "sync",
            "title": "Branches Are Recent",
            "description": f"Branches diverged only {divergence_days:.1f} days ago. No urgent sync needed.",
            "priority": "low",
            "steps": [],
        }


def get_resolution_steps(file_conflicts: list[dict]) -> list[dict]:
    """Generate per-file resolution instructions for high-risk conflicts."""
    resolutions = []

    for fc in file_conflicts:
        if fc.get("risk_score", 0) < 25:
            continue

        file_path = fc["file_path"]
        detail = fc.get("conflict_detail", {})
        overlaps = detail.get("overlapping_ranges", [])
        func_conflicts = detail.get("function_conflicts", [])

        steps = [f"Open `{file_path}` in your editor"]

        if overlaps:
            for ov in overlaps[:3]:
                steps.append(f"Navigate to lines {ov['start']}-{ov['end']} – both branches modify this region")
            steps.append("Compare the source and target versions of each overlap")
            steps.append("Decide which changes to keep, or manually merge both sets of changes")

        if func_conflicts:
            for fn in func_conflicts[:3]:
                steps.append(f"Review function `{fn['name']}()` – modified in both branches")
            steps.append("Ensure the merged function preserves the intent of both branches")

        steps.append("Run relevant tests after resolving")
        steps.append(f"Stage the resolved file: `git add {file_path}`")

        resolutions.append({
            "category": "resolution",
            "title": f"Resolve Conflicts in `{file_path}`",
            "description": fc.get("root_cause", f"Conflicting changes in {file_path}"),
            "priority": fc.get("risk_level", "medium"),
            "steps": steps,
        })

    return resolutions


def generate_all_suggestions(
    risk_score: float,
    file_conflicts: list[dict],
    divergence_days: float,
) -> list[dict]:
    """Generate all suggestion categories and return as a list."""
    suggestions = []

    # 1. Merge strategy
    suggestions.append(get_merge_strategy(risk_score, file_conflicts))

    # 2. Sync recommendation
    suggestions.append(get_sync_recommendations(divergence_days, risk_score))

    # 3. Refactoring suggestions
    suggestions.extend(get_refactoring_suggestions(file_conflicts))

    # 4. Per-file resolution steps
    suggestions.extend(get_resolution_steps(file_conflicts))

    # Sort by priority
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    suggestions.sort(key=lambda s: priority_order.get(s.get("priority", "medium"), 2))

    return suggestions
