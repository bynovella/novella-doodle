# novella-doodle

**Same car on the outside. New map on the inside.**

<img src="images/go-electric.png" width="480" alt="Before: a gas car with the engine in front. After: the same car gone electric, with a battery in the floor instead of an engine">

Two Claude Code skills that keep a team's mental map up to date:

- **`/pr-doodle`** draws what one pull request changes, before anyone reads the diff.
- **`/daily-doodle`** draws what changed on `main` today, for everyone who didn't review it.

## Install

```bash
git clone https://github.com/bynovella/novella-doodle
mkdir -p ~/.claude/skills && cp -r novella-doodle/skills/* ~/.claude/skills/
```

Needs Node, `python3` and the [`gh` CLI](https://cli.github.com), signed in. The first run downloads a small renderer.

## A doodle per PR

```
/pr-doodle 123          a comic, on PR 123
/pr-doodle 123 --gif    the same, animated
```

![Four panels: a skipped form field used to ring the error alarm; now only real errors do](images/quiet-alarms.png)

The drawings are plain SVG and JavaScript, with no image model. Add your own characters in `skills/pr-doodle/gif/pieces.js`.

The image goes on a separate `pr-assets/<N>` branch in your repo, so it is as private as the repo is.

## A doodle per day

```
/daily-doodle        what changed on main in the last day
/daily-doodle 1w     the last week
```

![An animated front page: four themes from a made-up day, each acted out in turn](images/daily-doodle.gif)

Run it with your morning coffee. It groups the merged PRs into a few themes and credits who drove each one. You get a GIF and a short text digest, and nothing is posted unless you ask.

## License

MIT
