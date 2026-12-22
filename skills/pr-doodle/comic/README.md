# pr-doodle comic strips

A PR doodle by default is one still image: a comic strip of 1 to 6 panels in the pr-doodle hand-drawn style with comic sound words (`THEME=comic` for the colorful comic book, only when asked), built from the same pieces as the GIFs (`../gif/pieces.js`; their options are in `../gif/README.md` → Pieces). Only the pieces are used; moves and timing are GIF-only.

```bash
<skill>/comic/render-comic.sh <scene.js> <out.png> <panels>   # 1–6, default 4
```

1–3 panels sit in one row (900, 1200 or 1500 × 500); 4 is a 2×2 grid (1200×900); 5 and 6 are three wide on 1500×900, the short second row of 5 centered. It renders the scene once at t=0 (a few seconds, ~110–190 KB). Each panel carries its number at the bottom center (`THEME=comic`: a badge in the top-right corner): keep stamps and bursts clear of it. Examples: `examples/quiet-alarms.js` (4 panels), `examples/go-electric.js` (a custom 1080×1350 canvas for a social post: `W=1080 H=1350`).

## 1. Panel sheet first

Write one line per panel before any code. Panels are read in comic order: left → right along the top row, then the bottom row. Each panel is one beat, caused by the one before it. **Pick the count from the story's beats, not a habit:** one panel per beat the reader needs, so a small fix may take 1 and a PR with a twist takes 6. Never cram two beats into one panel or drop a beat to save space, and never add a panel the story doesn't need:

- **1 panel**: the change is one picture (a small fix, a new button, a renamed thing): show it acting, with a BEFORE → AFTER pair inside the panel if it needs one.
- **2 panels**: before → after.
- **3 panels**: the pain → what the PR does → the payoff.
- **4 panels** (most PRs): setup (the pain) → consequence → action (what the PR does) → payoff.
- **5 panels**: a 4-panel story with one more beat that won't fold into the others (a second party reacting, a follow-on effect).
- **6 panels**: a PR with a second case or a twist: pain → consequence → fix, then twist → its pain → its fix.

## 2. Scene file

Plain JS, everything global. `strip(title)` draws the title, always a conventional-commit subject (`type(scope): few words`, the type and scope colored for you; the PR title's own type and scope when it has them), and returns `P(i, headline)`, which draws panel `i` (numbered in its footer) and returns its box. Place pieces at panel-relative coords with `box.at(dx, dy)` (spread into the options) and `box.pt(dx, dy)` (for an `arrow`'s `from`/`to`):

```js
const P = strip("fix(alarms): fewer false fire alarms");
const a = P(0, "A user skips a field");
user({ ...a.at(130, 315), scale: 0.8, pose: "shrug" });
bubble({ ...a.at(155, 100), w: 190, text: "eh, later" });
stampLabel({ ...a.at(450, 65), text: "BEFORE", tilt: -8 });
```

A panel is about 860×395 (1 panel), 570×390 (2 or 4 panels) or 470×390 (3, 5 or 6 panels). A lone panel has no number. The headline sits at the top (dy ≈ 36), the number at the bottom; keep pieces between dy ≈ 60 and dy ≈ 360. Figures at `scale: 0.6–0.8` stand on dy ≈ 315–335. Set poses, moods, `ringing: 1` on a bell and the like as options, since nothing moves. A stamp is about 190×50: put it in a corner the headline and bubbles leave free (top right beside a short headline, or bottom left/right above the number), and keep headlines near 20 characters when a stamp shares the top row.

## 3. Rules

- **The headline is the caption.** A few words that tell the beat (`…and the error alarm rings`), led by `…` when it continues the last panel and `Now:` where the fix lands.
- **Few pieces per panel.** Two to four that act in that beat. A figure or prop may come back in a later panel when it acts again.
- **Few words.** A headline, at most one bubble and one or two tags per panel.
- **Sound words.** One or two per strip, on the beats that hit, never more than one in a panel: `burst({ text: "POW!" })` where the fix lands, `sfx({ text: "RIIING!" })` on the thing that makes the noise. Pick the word for the action (POW, BAM, ZIP, POOF, CRASH), and place it in empty space beside the piece.
- **Stamps:** BEFORE on the pain panel, AFTER on the payoff panel, NEW beside the title for something that didn't exist (pr-doodle → Style).

## 4. Check it

Read the PNG. Check for overlapping pieces, anything crossing a panel edge, bubbles hidden by a stamp, and whether the panels read as one story in order. Fix and re-render until it is clean.
