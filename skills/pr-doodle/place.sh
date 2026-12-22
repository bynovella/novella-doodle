#!/usr/bin/env bash
# Usage:
#   place.sh find <owner/repo> <pr>                         -> "where=body|comment|none sha=<drawn-at sha or empty> mode=comic|gif" then the alt text
#   place.sh put  <owner/repo> <pr> <url> <alt> [body|auto] [drawn-sha] -> puts the doodle on the PR, replacing any existing one in place
# put re-fetches the body right before its PATCH and changes only the doodle line, so it never drops
# edits made meanwhile. "body" inserts it after the what/why paragraph when absent;
# "auto" replaces it where it already is, else posts or edits the doodle comment.
# The line records the sha it was drawn at (<!-- pr-doodle sha=... -->) for the big-change check: drawn-sha,
# else the current PR head. Pass drawn-sha, or a push that lands while the doodle is drawn is never checked.
set -euo pipefail
cmd=$1 repo=$2 pr=$3
R="repos/$repo"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

gh api "$R/pulls/$pr" --jq .body >"$tmp/body"
gh api --paginate "$R/issues/$pr/comments" --jq '.[] | select(.body | contains("### 🖼️ This PR, roughly")) | .id' | head -1 >"$tmp/cid"
cid=$(cat "$tmp/cid")
[[ -n $cid ]] && gh api "$R/issues/comments/$cid" --jq .body >"$tmp/comment" || : >"$tmp/comment"

doodle_py='
import re, sys
repo = sys.argv[1]
pat = re.compile(r"^.*(<!-- pr-doodle\b|!\[[^\]]*\]\(https://github\.com/" + re.escape(repo) + r"/raw/[0-9a-f]{40}/[^)]*\.(?:png|gif)\)).*$", re.M)
'

if [[ $cmd == find ]]; then
  python3 -I - "$repo" "$tmp/body" "$tmp/comment" <<EOF
$doodle_py
for where, path in (("body", sys.argv[2]), ("comment", sys.argv[3])):
    m = pat.search(open(path).read())
    if m:
        line = m.group(0)
        sha = re.search(r"pr-doodle sha=([0-9a-f]+)", line)
        alt = re.search(r"!\[([^\]]*)\]", line)
        mode = "gif" if re.search(r"\]\(https://[^)\s]*\.gif\)", line) else "comic"
        print(f"where={where} sha={sha.group(1) if sha else ''} mode={mode}")
        print(alt.group(1) if alt else "")
        break
else:
    print("where=none sha= mode=")
EOF
  exit 0
fi

[[ $cmd == put ]] || { echo "place.sh: unknown command $cmd" >&2; exit 1; }
url=$4 alt=$5 mode=${6:-auto} drawn=${7:-}
head=${drawn:-$(gh api "$R/pulls/$pr" --jq .head.sha)}
alt=$(printf %s "$alt" | tr -d '[]')
line="![${alt}](${url}) <!-- pr-doodle sha=${head} -->"

# Re-fetch: anything above may be seconds old and other agents edit the body too.
gh api "$R/pulls/$pr" --jq .body >"$tmp/body"
target=$(python3 -I - "$repo" "$tmp/body" "$mode" "$line" "$tmp/new" <<EOF
$doodle_py
body, mode, line, out = open(sys.argv[2]).read(), sys.argv[3], sys.argv[4], sys.argv[5]
if pat.search(body):
    open(out, "w").write(pat.sub(lambda _: line, body, count=1)); print("body")
elif mode == "body":
    parts = body.strip("\n").split("\n\n", 1)
    head = parts[0] + "\n\n" if parts[0] else ""
    open(out, "w").write(head + line + ("\n\n" + parts[1] if len(parts) > 1 else "\n")); print("body")
else:
    print("comment")
EOF
)

if [[ $target == body ]]; then
  gh api -X PATCH "$R/pulls/$pr" -F "body=@$tmp/new" >/dev/null
else
  printf '### 🖼️ This PR, roughly\n\n%s\n\n<sub>Drawn by /pr-doodle</sub>\n' "$line" >"$tmp/new"
  if [[ -n $cid ]]; then
    gh api -X PATCH "$R/issues/comments/$cid" -F "body=@$tmp/new" >/dev/null
  else
    gh api "$R/issues/$pr/comments" -F "body=@$tmp/new" >/dev/null
  fi
fi
echo "placed in $target at ${head:0:7}"
