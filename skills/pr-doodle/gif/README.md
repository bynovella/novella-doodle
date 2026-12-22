# pr-doodle GIFs

Short story GIFs in the pr-doodle hand-drawn style (cream paper, wobbly 3px ink, yellow accents, red/green/blue stamps) with comic sound words (`burst`, `sfx`). `THEME=comic` renders the colorful comic book instead (halftone paper, crisp 4px ink with offset shadows, a red masthead title, a bright fill per panel). Same scene file either way.

```bash
<skill>/gif/render-gif.sh <scene.js> <out.gif> [seconds] [fps]   # ~8 s for 12 s @ 12 fps, ~450 KB
```

`seconds` defaults to the scene's `length(…)`. The canvas defaults to 1200×620; `W`/`H` change it. The GIF loops and holds the last frame for 3 s. Examples: `examples/demo.js` (a PR doodle).

It needs only Node. The first run installs `playwright-core` once into `~/.cache/pr-doodle`; the browser is Playwright's Chromium, else a preinstalled one (or `CHROME=<path>`), else Chrome, else it downloads one. ffmpeg (GIFs only): the system one, else a static build it fetches once.

## 1. Beat sheet first

A GIF tells a story. It is not a slide show of things popping in. Write four lines before any code:

1. **Setup**: who is there and what is wrong (the pain, the BEFORE).
2. **Action**: someone acts: a user points, a robot checks, a broom sweeps.
3. **Consequence**: something reacts to it: a shake, an X, a ghost floats off, a cell changes.
4. **Payoff**: the AFTER: the thing lands in its slot, a check, a cheer, an AFTER stamp.

Each beat is driven by the beat before it: cause, then effect. Aim for 12–18 s of scene; the renderer adds a 3 s end hold, so the loop runs 15–21 s.

**Start blank, draw as you go.** Less on the page is easier to follow:

- **Frame one is the title and at most one piece.** Everything else enters (walks in, pops in, fades in) at the beat where it first acts.
- **Leave when done.** A bubble, ✗ or prop whose beat is over fades out before the next beat starts.
- **Cut what never acts.** A second figure, a decorative doc or a duplicate tag that does nothing in the story doesn't go in.
- **Small tables, grown in place.** At most 2–3 rows and 3 columns. Fade in the header, then add rows one at a time with `setCells`; a column that only matters in the payoff appears in the payoff.
- **Few words.** About 25 words on screen at once, title included. Two short bubble lines beat three.

**Pace it so one viewing is enough.** A reviewer should get the story the first time, not on the third loop:

- **One change at a time.** Inside a beat, start each move 0.5–0.7 s after the last (frown, then ✗, then shake), never four at the same `at()`.
- **Pause after each beat:** at least 1.5 s in which no new move starts before the next beat (a piece's idle bob is fine).
- **Reading time:** a bubble or caption stays up at least 2 s plus about 0.5 s per line after it pops in; a new table row or filled cell gets about 1 s before the next.

Speed up the moves if a scene runs long; never cut the pauses. Too long still → cut words or a piece, not time.

## 2. Scene file

Plain JS, everything is global. Create pieces, then schedule moves with `at(seconds, ...moves)`.

```js
length(12);
title("Inbound email check");
const mail = envelope({ x: -120, y: 370, label: "re: invoice" });
const bot = robot({ x: 540, y: 480, badge: "BOUNCER", arms: "stop" });
const box = inbox({ x: 830, y: 500 });
at(0, moveTo(mail, 360, 370, 1.4, ease.out)); // setup: only the email on the page, then a pause
at(2.6, popIn(bot));                            // action: the bouncer enters when it acts
at(3.2, mood(bot, "grumpy"));
at(3.8, shake(mail));                           // consequence, one move later
at(5.8, mood(bot, "happy"));                    // payoff, after another pause
at(6.4, popIn(box));                            // the inbox enters only for the payoff
at(7.0, slideInto(mail, box.slot()));
```

Rules: the canvas is 1200×620 (or `W`×`H`; `W`/`H` are also globals in the scene) and `x,y` are stage coords. Time is a virtual clock (`window.setTime(t)` renders frame t), so never use timers. Moves on the same property should not overlap in time. Later pieces draw on top. `set`/`pose`/`mood` are instant and hold from then on.

## Missing a piece?

If the story needs a piece or move that isn't here, add it to `pieces.js` in the same style (draw through `ink()` and `INK_FILTER` so both themes work, origin at feet or center, state drawn from `setTime`), and add its row to the tables below. Build it generic (`trophy`, `calendar`), not for one PR.

## 3. Pieces: `name({x, y, ...opts})`

Every piece also takes `scale`, `rot`, `opacity`. The origin is its **feet** for figures/buildings, its **center** for objects.

| piece | opts |
|---|---|
| `person` | `role` (tag under the feet, any words), `look` plain/laptop/headset/briefcase/phone, `pose` stand/point/cheer/shrug/stop, `mood` happy/sad/neutral/shock, `facing` 1/-1 |
| `developer` / `user` | `person` with a laptop / a phone and that role |
| `car` | `power` gas/electric (see-through, faces right) |
| `envelope` | `label`, `open` 0..1 |
| `doc` | `title`, `price`, `lines` (document card 150×190) |
| `building` | `name` (columned building: a vendor, a bank, an outside system) |
| `robot` | `mood` happy/grumpy/neutral, `arms` down/stop/up, `badge` |
| `ghost` | `label` (dashed, bobs on its own) |
| `grid` | `cells` [[…]], `colW`, `rowH`, `header` (top-left origin) |
| `shelf` | `slots`, `slotW`, `slotH`, `label`. `shelf.slot(i)` → `{x,y}` |
| `inbox` | `label`, `count`. `inbox.slot()` → `{x,y}` |
| `bell` / `badge` | badge: `n` (red count bubble) |
| `mark` | `kind` "x"/"check", `size` |
| `bubble` | `text` ("\n" for lines), `w`, `tail` down/left/right |
| `arrow` | `from` [x,y], `to` [x,y], `bend`, `label` |
| `tag` | `text`, `color` (auto-sized label; `"yellow"` gives a yellow chip with ink text) |
| `stampLabel` | `text` BEFORE/AFTER/NEW (colored for you), `tilt` |
| `text` / `title(str)` | `text`, `size`, `weight`, `color`, `anchor` (`title` is always `type(scope): few words`, colored for you; `THEME=comic` makes it a red masthead banner) |
| `burst` | `text` ("POW!", "NEW!"), `size` (radius), `color` (starburst, centered) |
| `sfx` | `text` ("ZIP!", "BAM!"), `size`, `color`, `rot` (outlined sound-effect lettering) |
| `broom` | (bristles at origin) |
| `panel` | `w`, `h`, `headline`, `foot` (small gray line: PR numbers · who), `fill` (comic only; else the next bright color), `lit` 0..1 yellow (comic: red) ring: `tween(p, {lit: 1}, .25)` while its beat plays (top-left origin; create its contents after it) |
| `group([pieces], {x,y})` | moves pieces as one unit. Use it to `wipe` a whole half |

## 4. Moves (return a move for `at`)

| move | does |
|---|---|
| `moveTo(p, x, y, dur=.8, ease)` / `moveBy(p, dx, dy, dur)` | glide (`ease.in/out/inOut/back/linear`) |
| `walkTo(p, x, y, dur=1.2)` | moves with swinging legs and bob (person) |
| `slideInto(p, slot, dur=.7)` | overshoots into `shelf.slot(i)` / `inbox.slot()` |
| `sweepOut(p, dir=1, dur=.7)` | flung off-screen, spinning |
| `ghostOut(p, dur=1)` | fades gray and see-through, drifts up |
| `popIn(p)` / `fadeIn(p)` / `fadeOut(p)` / `hide(p)` | popIn/fadeIn hide the piece until they start |
| `stamp(p)` | slams down from 2.6× with a bump (hidden until then) |
| `shake(p, dur, amp)` / `wiggle(p, dur, deg)` | "no!" / "wheee" (additive, temporary) |
| `swapText(p, text, dur, key="text")` | flips to the new text (key: `label`, `count`, `n`, `price`…) |
| `setCell(grid, r, c, text)` | flashes a cell yellow and changes it |
| `setCells(grid, cells)` | swaps in the whole table at once: add a row or column to grow it in place |
| `draw(p, dur)` | strokes on an `arrow` or `mark` (hidden until then) |
| `ring(bell)` | swings with sound lines |
| `wipe(before, after, dur=1, x0=0, x1=W)` | blue line sweeps x0→x1, revealing `after` behind it |
| `pose(p, name)` / `mood(p, name)` / `set(p, {…})` / `tween(p, {…}, dur)` | instant / any numeric prop |

## 5. Check it

Pull 3–4 frames into a fresh folder of your own (`d=$(mktemp -d)`; a shared folder mixes in another run's frames) and look at them: `<skill>/gif/frame.sh out.gif 2.5 "$d/f2.5.png"` (it uses the same ffmpeg as the renderer). After a fix, re-check every frame you pulled, not just one. Check for overlapping labels, props left on screen, that the frames read as setup → action → consequence → payoff, and the pacing: list the `at()` times and check every beat has its pause and every bubble its reading time.
