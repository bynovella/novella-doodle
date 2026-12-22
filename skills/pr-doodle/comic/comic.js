// comic-strip layout: loads after gif/pieces.js. strip(heading) draws the title and returns P(i, headline),
// which draws panel i (numbered, left → right, then the next row) and returns its box:
// { x, y, w, h, at(dx, dy) → {x, y}, pt(dx, dy) → [x, y] } so pieces sit at panel-relative coords.
// 1–3 panels sit in one row; 4 is a 2×2 grid; 5 and 6 fill a 3-wide grid, a short last row centered.
(function () {
  const TOP = 85, GAP = 20;
  window.strip = (heading) => {
    const n = window.COMIC_PANELS || 4;
    const cols = n <= 3 ? n : n === 4 ? 2 : 3, rows = Math.ceil(n / cols);
    title(heading, { y: 56, size: 36 });
    const w = (W - GAP * (cols + 1)) / cols, h = (H - TOP - GAP * rows) / rows;
    return (i, headline) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      const left = (W - inRow * w - (inRow - 1) * GAP) / 2;
      const x = left + (i % cols) * (w + GAP), y = TOP + row * (h + GAP);
      panel({ x, y, w, h, headline, foot: n === 1 ? "" : String(i + 1) });
      return { x, y, w, h, at: (dx, dy) => ({ x: x + dx, y: y + dy }), pt: (dx, dy) => [x + dx, y + dy] };
    };
  };
})();
