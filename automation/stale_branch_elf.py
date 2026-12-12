#!/usr/bin/env python3
"""Stale Branch Elf for 12 Days of Guildmas (Stop D).

Lists git branches with their last commit date and author, flags branches
older than a threshold as 'naughty', and writes STALE_BRANCH_REPORT.md.
"""

from __future__ import annotations

import argparse
import datetime as dt
import subprocess
from pathlib import Path


def list_branches(repo: Path) -> list[dict]:
    fmt = "%(refname:short)\t%(committerdate:unix)\t%(authorname)\t%(subject)"
    res = subprocess.run(
        ["git", "-C", str(repo), "for-each-ref", "--sort=committerdate",
         f"--format={fmt}", "refs/heads", "refs/remotes"],
        capture_output=True, text=True,
    )
    if res.returncode != 0:
        return []
    rows = []
    for line in res.stdout.splitlines():
        parts = line.split("\t", 3)
        if len(parts) < 4 or parts[0].endswith("/HEAD"):
            continue
        rows.append({"name": parts[0], "ts": int(parts[1]), "author": parts[2], "subject": parts[3]})
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description="Guildmas Stale Branch Elf")
    parser.add_argument("--repo", default=".", help="Repository root")
    parser.add_argument("--days", type=int, default=30, help="Days before a branch is stale")
    parser.add_argument("--out", default="STALE_BRANCH_REPORT.md", help="Output markdown path")
    args = parser.parse_args()

    repo = Path(args.repo).resolve()
    now = dt.datetime.now(dt.timezone.utc)
    branches = list_branches(repo)

    stale, fresh = [], []
    for b in branches:
        age = (now - dt.datetime.fromtimestamp(b["ts"], dt.timezone.utc)).days
        line = f"- `{b['name']}` — {age}d old, last by {b['author']}: {b['subject'][:60]}"
        (stale if age >= args.days else fresh).append(line)

    lines = [
        "# Guildmas Stale Branch Elf Report",
        "",
        f"- **Repository**: `{repo.name}`",
        f"- **Generated**: {now.strftime('%Y-%m-%d %H:%M UTC')}",
        f"- **Branches Checked**: {len(branches)}",
        f"- **Stale Threshold**: {args.days} days",
        "",
        "## Naughty List (Stale Branches)",
        *(stale or ["- None! Every branch is on the Nice List."]),
        "",
        "## Nice List (Active Branches)",
        *(fresh or ["- No active branches found."]),
        "",
    ]
    report = "\n".join(lines)
    out = Path(args.out)
    if not out.is_absolute():
        out = repo / out
    out.write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()
