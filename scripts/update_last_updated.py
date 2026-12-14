#!/usr/bin/env python3
"""Write last-updated.json for the home page.

The server asks GitHub for the dates, so visitors' browsers never contact GitHub.
Run it once a day with cron. It needs only Python 3, no extra packages.

The repositories come from the data-repo attributes in index.html, so a new
simulator card is picked up automatically. If GitHub cannot be reached, the
previous date is kept.
"""
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
OUTPUT = SITE / "last-updated.json"


def last_update(repo):
    """Date of the newest commit that is not marked [skip-update]."""
    request = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/commits?per_page=30",
        headers={"Accept": "application/vnd.github+json", "User-Agent": "last-updated-script"},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        commits = json.load(response)
    real = [c for c in commits if "[skip-update]" not in c["commit"]["message"]]
    return (real or commits)[0]["commit"]["committer"]["date"]


def main():
    repos = re.findall(r'data-repo="([\w.-]+/[\w.-]+)"', (SITE / "index.html").read_text(encoding="utf-8"))
    try:
        previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previous = {}

    dates, failed = {}, False
    for repo in dict.fromkeys(repos):
        try:
            dates[repo] = last_update(repo)
        except Exception as error:  # keep the old date and carry on with the others
            failed = True
            print(f"{repo}: {error}", file=sys.stderr)
            if repo in previous:
                dates[repo] = previous[repo]

    # Replace the file in one step, so visitors never see a half-written one.
    temporary = OUTPUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(dates, indent=2) + "\n", encoding="utf-8")
    os.chmod(temporary, 0o644)
    os.replace(temporary, OUTPUT)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
