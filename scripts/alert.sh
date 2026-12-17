#!/usr/bin/env bash
# One open GitHub issue per kind of problem (needs GH_TOKEN). The daily phone alert reads the open issues with these labels.
#   scripts/alert.sh <label> "<title>" <file with the details>     opens the issue, or adds a comment when it is already open
#   scripts/alert.sh <label> ok                                     closes it: the problem is gone
set -u
label="$1"
n=$(gh issue list --label "$label" --state open --json number -q '.[0].number' 2>/dev/null || true)
if [ "$2" = ok ]; then [ -n "$n" ] && gh issue close "$n" -c "תקין שוב ✓"; exit 0; fi
gh label create "$label" --color B60205 -f >/dev/null 2>&1 || true
body="$(head -c 6000 "${3:-/dev/null}" 2>/dev/null)"; [ -z "$body" ] && body="(אין פירוט, ראו את הריצה)"
body="$body"$'\n\n'"https://github.com/${GITHUB_REPOSITORY:-}/actions/runs/${GITHUB_RUN_ID:-}"
if [ -n "$n" ]; then gh issue comment "$n" -b "$body"; else gh issue create -t "$2" -l "$label" -b "$body"; fi
