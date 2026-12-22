// node render-frames.mjs <page.html> <outDir> <seconds|auto> <fps> [width] [height]  → writes f00000.png… and prints the seconds used.
// playwright-core is installed once into a cache folder. The browser is Playwright's own, else a preinstalled Chromium
// (PLAYWRIGHT_BROWSERS_PATH, /opt/pw-browsers), else Chrome, else Playwright downloads Chromium. SCALE=2 renders at 2x.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
const VERSION = "1.65.1";
const [page, outDir, secArg, fpsArg, wArg, hArg] = process.argv.slice(2);
const fps = Number(fpsArg || 12), width = Number(wArg || 1200), height = Number(hArg || 620);
const log = (m) => console.error(`render-frames: ${m}`);

// Returns Chromium plus the CLI of the same playwright-core, so a browser download lands where this copy looks.
function loadChromium() {
  const cache = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache"), "pr-doodle", `playwright-${VERSION}`);
  const req = createRequire(path.join(cache, "package.json"));
  try {
    return { chromium: req("playwright-core").chromium, cli: coreCli(req) };
  } catch {}
  log(`installing playwright-core@${VERSION} into ${cache}`);
  fs.mkdirSync(cache, { recursive: true });
  execFileSync("npm", ["install", "--prefix", cache, "--no-save", "--no-audit", "--no-fund", "--loglevel=error", `playwright-core@${VERSION}`], { stdio: ["ignore", "ignore", "inherit"] });
  return { chromium: req("playwright-core").chromium, cli: coreCli(req) };
}

function coreCli(req) {
  return path.join(path.dirname(req.resolve("playwright-core/package.json")), "cli.js");
}

// Executables under a Playwright browsers folder: chromium-*/chrome-linux*/chrome, chromium_headless_shell-*/…/headless_shell, macOS Chromium.app.
function preinstalledChromes() {
  const names = new Set(["chrome", "headless_shell", "chrome-headless-shell", "Chromium"]);
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, "/opt/pw-browsers"].filter((r) => r && r !== "0" && fs.existsSync(r));
  const found = [];
  const walk = (dir, depth) => {
    let entries = [];
    try { entries = fs.readdirSync(dir); } catch { return; }
    for (const name of entries) {
      const p = path.join(dir, name);
      let st;
      try { st = fs.statSync(p); } catch { continue; }
      if (st.isDirectory() && depth > 0) walk(p, depth - 1);
      else if (st.isFile() && names.has(name)) { try { fs.accessSync(p, fs.constants.X_OK); found.push(p); } catch {} }
    }
  };
  for (const r of roots) walk(r, 5);
  // Full Chromium before the headless shell, newest revision first.
  const rank = (p) => (/headless/.test(p) ? 1 : 0);
  return found.sort((a, b) => rank(a) - rank(b) || b.localeCompare(a));
}

async function launch({ chromium, cli }) {
  const attempts = [
    ["Playwright's Chromium", () => chromium.launch()],
    ...(process.env.CHROME ? [[process.env.CHROME, () => chromium.launch({ executablePath: process.env.CHROME })]] : []),
    ...preinstalledChromes().map((exe) => [exe, () => chromium.launch({ executablePath: exe })]),
    ["Chrome", () => chromium.launch({ channel: "chrome" })],
  ];
  for (const [name, start] of attempts) {
    try {
      const b = await start();
      if (name !== attempts[0][0]) log(`using ${name}`);
      return b;
    } catch (e) {
      if (name !== attempts[0][0]) log(`${name} failed: ${String(e.message).split("\n")[0]}`);
    }
  }
  log(`no browser found; downloading Chromium with ${cli}`);
  execFileSync(process.execPath, [cli, "install", "chromium"], { stdio: ["ignore", "ignore", "inherit"] });
  return chromium.launch();
}

const browser = await launch(loadChromium());
const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.SCALE || 1) });
const errors = [];
tab.on("pageerror", (e) => errors.push(e.message));
await tab.goto("file://" + path.resolve(page));
await tab.evaluate(() => document.fonts.ready);
if (errors.length) { console.error("scene error:", errors.join("\n")); process.exit(1); }
const seconds = secArg && secArg !== "auto" ? Number(secArg) : await tab.evaluate(() => window.SCENE_SECONDS || 8);
const n = Math.round(seconds * fps) + 1;
for (let i = 0; i < n; i++) {
  await tab.evaluate((t) => window.setTime(t), i / fps);
  await tab.screenshot({ path: path.join(outDir, `f${String(i).padStart(5, "0")}.png`) });
}
if (errors.length) { console.error("scene error:", errors.join("\n")); process.exit(1); }
await browser.close();
console.log(seconds);
