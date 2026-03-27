"""Repository operations service – clone, open, branch & divergence analysis."""

from __future__ import annotations

import os
import shutil
import tempfile
from datetime import datetime, timezone

from git import Repo, GitCommandError
from utils.logger import get_logger

log = get_logger(__name__)

TEMP_ROOT = os.path.join(tempfile.gettempdir(), "mergemind_repos")


def _ensure_temp_root():
    os.makedirs(TEMP_ROOT, exist_ok=True)


def clone_or_open(repo_url: str) -> Repo:
    """Clone a remote repo to a temp directory, or open a local path."""
    _ensure_temp_root()

    # Local path
    if os.path.isdir(repo_url):
        log.info("Opening local repository: %s", repo_url)
        return Repo(repo_url)

    # Remote – derive a stable folder name from the URL
    repo_name = repo_url.rstrip("/").split("/")[-1].replace(".git", "")
    dest = os.path.join(TEMP_ROOT, repo_name)

    if os.path.isdir(dest):
        log.info("Repo already cloned at %s – pulling latest", dest)
        try:
            repo = Repo(dest)
            repo.remotes.origin.fetch()
            return repo
        except Exception:
            log.warning("Existing clone is broken, re-cloning")
            shutil.rmtree(dest, ignore_errors=True)

    log.info("Cloning %s → %s", repo_url, dest)
    try:
        repo = Repo.clone_from(repo_url, dest)
        return repo
    except GitCommandError as exc:
        log.error("Clone failed: %s", exc)
        raise RuntimeError(f"Failed to clone repository: {exc}") from exc


def get_branch_commits(repo: Repo, branch: str, limit: int = 50) -> list[dict]:
    """Return recent commits for *branch* as plain dicts."""
    try:
        commits = list(repo.iter_commits(branch, max_count=limit))
    except GitCommandError:
        # Try as remote branch
        commits = list(repo.iter_commits(f"origin/{branch}", max_count=limit))

    result = []
    for c in commits:
        result.append(
            {
                "hash": c.hexsha[:8],
                "message": c.message.strip().split("\n")[0],
                "author": str(c.author),
                "date": datetime.fromtimestamp(c.committed_date, tz=timezone.utc).isoformat(),
                "branch": branch,
            }
        )
    return result


def resolve_branch(repo: Repo, branch: str) -> str:
    """Return the correct ref string, checking local then remote."""
    if branch in [h.name for h in repo.heads]:
        return branch
    remote_ref = f"origin/{branch}"
    if remote_ref in [r.name for r in repo.remotes.origin.refs]:
        return remote_ref
    raise ValueError(f"Branch '{branch}' not found locally or in remote.")


def get_divergence_info(repo: Repo, source: str, target: str) -> dict:
    """Compute merge-base and divergence stats between two branches."""
    src_ref = resolve_branch(repo, source)
    tgt_ref = resolve_branch(repo, target)

    try:
        merge_base_list = repo.merge_base(src_ref, tgt_ref)
        if not merge_base_list:
            raise ValueError("No common ancestor found")
        merge_base = merge_base_list[0]
    except Exception as exc:
        log.warning("merge_base failed: %s", exc)
        return {
            "merge_base": None,
            "merge_base_date": "",
            "source_ahead": 0,
            "target_ahead": 0,
            "divergence_days": 0,
        }

    mb_date = datetime.fromtimestamp(merge_base.committed_date, tz=timezone.utc)
    now = datetime.now(timezone.utc)
    divergence_days = (now - mb_date).total_seconds() / 86400

    source_ahead = len(list(repo.iter_commits(f"{merge_base.hexsha}..{src_ref}")))
    target_ahead = len(list(repo.iter_commits(f"{merge_base.hexsha}..{tgt_ref}")))

    return {
        "merge_base": merge_base,
        "merge_base_hash": merge_base.hexsha[:8],
        "merge_base_date": mb_date.isoformat(),
        "source_ahead": source_ahead,
        "target_ahead": target_ahead,
        "divergence_days": round(divergence_days, 1),
    }
