#!/usr/bin/env bash
# Usage: upload.sh <owner/repo> <pr-number> <image.gif|png>
# Commits the image to branch pr-assets/<pr> (orphan on first use) via the GitHub API,
# without touching the local checkout. Prints a raw URL pinned to the new commit.
set -euo pipefail
repo=$1 pr=$2 img=$3
R="repos/$repo" name=$(basename "$img") tmp=$(mktemp)
printf '{"encoding":"base64","content":"%s"}' "$(base64 -i "$img" | tr -d '\n')" > "$tmp"
blob=$(gh api "$R/git/blobs" --input "$tmp" -q .sha); rm -f "$tmp"
if parent=$(gh api "$R/git/refs/heads/pr-assets/$pr" -q .object.sha 2>/dev/null); then
  base=$(gh api "$R/git/commits/$parent" -q .tree.sha)
  tree=$(gh api "$R/git/trees" -f base_tree="$base" -f "tree[][path]=$name" -f "tree[][mode]=100644" -f "tree[][type]=blob" -f "tree[][sha]=$blob" -q .sha)
  commit=$(gh api "$R/git/commits" -f message="PR #$pr doodle" -f tree="$tree" -f "parents[]=$parent" -q .sha)
  gh api -X PATCH "$R/git/refs/heads/pr-assets/$pr" -f sha="$commit" >/dev/null
else
  tree=$(gh api "$R/git/trees" -f "tree[][path]=$name" -f "tree[][mode]=100644" -f "tree[][type]=blob" -f "tree[][sha]=$blob" -q .sha)
  commit=$(gh api "$R/git/commits" -f message="PR #$pr doodle" -f tree="$tree" -q .sha)
  gh api "$R/git/refs" -f ref="refs/heads/pr-assets/$pr" -f sha="$commit" >/dev/null
fi
echo "https://github.com/$repo/raw/$commit/$name"
