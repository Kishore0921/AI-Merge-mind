"""Diff analysis service – file, line, and function-level diff detection."""

from __future__ import annotations

import difflib
import re
from typing import Optional

from git import Repo
from utils.logger import get_logger

log = get_logger(__name__)

# Regex patterns for common function/method definitions
FUNC_PATTERNS = [
    re.compile(r"^\s*def\s+(\w+)\s*\("),            # Python
    re.compile(r"^\s*(async\s+)?function\s+(\w+)\s*\("),  # JavaScript
    re.compile(r"^\s*(export\s+)?(const|let|var)\s+(\w+)\s*=\s*(async\s+)?\("),  # JS arrow
    re.compile(r"^\s*(public|private|protected)?\s*\w+\s+(\w+)\s*\("),  # Java/C#
    re.compile(r"^\s*func\s+(\w+)\s*\("),            # Go
]


def get_modified_files(repo: Repo, merge_base, branch_ref: str) -> list[dict]:
    """Return files modified between merge_base and branch_ref with change stats."""
    diffs = merge_base.diff(branch_ref)
    files = []
    for d in diffs:
        path = d.b_path or d.a_path
        files.append({
            "path": path,
            "change_type": d.change_type,  # A, D, M, R
        })
    return files


def find_overlapping_files(source_files: list[dict], target_files: list[dict]) -> list[str]:
    """Return file paths modified in both branches."""
    source_paths = {f["path"] for f in source_files}
    target_paths = {f["path"] for f in target_files}
    return sorted(source_paths & target_paths)


def _get_file_content(repo: Repo, ref: str, file_path: str) -> Optional[str]:
    """Retrieve file content at a specific ref."""
    try:
        blob = repo.commit(ref).tree / file_path
        return blob.data_stream.read().decode("utf-8", errors="replace")
    except (KeyError, TypeError):
        return None


def get_line_diffs(repo: Repo, base_ref: str, branch_ref: str, file_path: str) -> list[dict]:
    """Return changed line ranges between base and branch for a file."""
    base_content = _get_file_content(repo, base_ref, file_path)
    branch_content = _get_file_content(repo, branch_ref, file_path)

    if base_content is None or branch_content is None:
        # File was added or deleted entirely
        return [{"start": 1, "end": 999, "content": "(entire file)"}]

    base_lines = base_content.splitlines(keepends=True)
    branch_lines = branch_content.splitlines(keepends=True)

    changed_ranges = []
    matcher = difflib.SequenceMatcher(None, base_lines, branch_lines)

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag in ("replace", "insert", "delete"):
            start = j1 + 1 if tag != "delete" else i1 + 1
            end = j2 if tag != "delete" else i2
            snippet_lines = branch_lines[j1:j2] if tag != "delete" else base_lines[i1:i2]
            snippet = "".join(snippet_lines[:5])
            changed_ranges.append({
                "start": start,
                "end": max(end, start),
                "content": snippet.strip()[:200],
            })

    return changed_ranges


def find_line_overlaps(source_ranges: list[dict], target_ranges: list[dict]) -> list[dict]:
    """Find overlapping line regions between source and target changes."""
    overlaps = []
    for sr in source_ranges:
        for tr in target_ranges:
            overlap_start = max(sr["start"], tr["start"])
            overlap_end = min(sr["end"], tr["end"])
            if overlap_start <= overlap_end:
                overlaps.append({
                    "start": overlap_start,
                    "end": overlap_end,
                    "content": f"Lines {overlap_start}-{overlap_end} modified in both branches",
                })
    return overlaps


def _extract_function_name(pattern_match) -> str:
    """Extract function name from a regex match."""
    groups = pattern_match.groups()
    for g in reversed(groups):
        if g and g not in ("async", "export", "const", "let", "var", "public", "private", "protected"):
            return g
    return groups[-1] or "unknown"


def detect_functions_in_range(content: str, line_ranges: list[dict]) -> list[dict]:
    """Detect function definitions within the given line ranges."""
    if not content:
        return []

    lines = content.splitlines()
    functions = []

    for lr in line_ranges:
        start = max(0, lr["start"] - 1)
        end = min(len(lines), lr["end"])

        # Also look a few lines before the range for function headers
        context_start = max(0, start - 5)

        for i in range(context_start, end):
            line = lines[i] if i < len(lines) else ""
            for pattern in FUNC_PATTERNS:
                match = pattern.match(line)
                if match:
                    func_name = _extract_function_name(match)
                    functions.append({
                        "name": func_name,
                        "line": i + 1,
                        "range_start": lr["start"],
                        "range_end": lr["end"],
                    })
                    break

    return functions


def get_full_file_diff(repo: Repo, base_ref: str, source_ref: str, target_ref: str, file_path: str) -> dict:
    """Get comprehensive diff info for a single file across both branches."""
    source_ranges = get_line_diffs(repo, base_ref, source_ref, file_path)
    target_ranges = get_line_diffs(repo, base_ref, target_ref, file_path)
    overlaps = find_line_overlaps(source_ranges, target_ranges)

    # Function-level analysis
    source_content = _get_file_content(repo, source_ref, file_path) or ""
    target_content = _get_file_content(repo, target_ref, file_path) or ""

    source_funcs = detect_functions_in_range(source_content, source_ranges)
    target_funcs = detect_functions_in_range(target_content, target_ranges)

    # Find function-level conflicts (same function modified in both)
    source_func_names = {f["name"] for f in source_funcs}
    target_func_names = {f["name"] for f in target_funcs}
    conflicting_func_names = source_func_names & target_func_names

    function_conflicts = []
    for fname in conflicting_func_names:
        sf = next(f for f in source_funcs if f["name"] == fname)
        tf = next(f for f in target_funcs if f["name"] == fname)
        function_conflicts.append({
            "name": fname,
            "source_lines": {"start": sf["range_start"], "end": sf["range_end"], "content": ""},
            "target_lines": {"start": tf["range_start"], "end": tf["range_end"], "content": ""},
            "severity": "high" if fname in [o.get("name", "") for o in overlaps] else "medium",
        })

    # Snippets
    source_snippet = ""
    target_snippet = ""
    if source_ranges:
        source_snippet = source_ranges[0].get("content", "")[:300]
    if target_ranges:
        target_snippet = target_ranges[0].get("content", "")[:300]

    return {
        "source_changes": source_ranges,
        "target_changes": target_ranges,
        "overlapping_ranges": overlaps,
        "function_conflicts": function_conflicts,
        "source_snippet": source_snippet,
        "target_snippet": target_snippet,
    }
