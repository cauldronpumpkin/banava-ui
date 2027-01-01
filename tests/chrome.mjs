// Chrome or Chromium on this computer, spoken to over a pipe: no package to install. CHROME=/path says where, if it isn't found.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chrome = [process.env.CHROME, "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"]
  .find((one) => one && (existsSync(one) || spawnSync(one, ["--version"]).status === 0));
if (!chrome) { console.error("No Chrome found. Set CHROME to its path."); process.exit(2); }

export const home = mkdtempSync(join(tmpdir(), "banava-"));
export const browser = spawn(chrome, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--disable-dev-shm-usage",
  // Eight windows work at once, and all of them have to paint, not only the one in front.
  "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling",
  "--force-color-profile=srgb", "--remote-debugging-pipe", `--user-data-dir=${home}`, "about:blank"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
const waiting = new Map();
const lost = (why) => { for (const [, no] of waiting.values()) no(new Error(why)); waiting.clear(); };
browser.on("error", (e) => lost(e.message)).on("exit", () => lost("Chrome stopped"));
let last = 0, rest = Buffer.alloc(0);
browser.stdio[4].on("data", (data) => {
  rest = Buffer.concat([rest, data]);
  for (let end; (end = rest.indexOf(0)) >= 0; rest = rest.subarray(end + 1)) {
    const { id, result, error } = JSON.parse(rest.subarray(0, end));
    if (!waiting.has(id)) continue;
    const [yes, no] = waiting.get(id);
    waiting.delete(id);
    if (error) no(new Error(error.message)); else yes(result);
  }
});
export const send = (method, params = {}, sessionId) => new Promise((yes, no) => {
  const id = ++last, late = setTimeout(() => { waiting.delete(id); no(new Error(`Chrome gave no answer to ${method} in 30 seconds`)); }, 30000);
  waiting.set(id, [(result) => { clearTimeout(late); yes(result); }, (e) => { clearTimeout(late); no(e); }]);
  browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
});
/** Closes it and removes what it kept. */
export const quit = async () => {
  browser.kill();
  await new Promise((done) => (browser.exitCode === null && browser.signalCode === null ? browser.once("exit", done) : done()));
  rmSync(home, { recursive: true, force: true, maxRetries: 5 });
};
