// Can the phone's clock, battery and gesture line be read on every screen of a set? Android draws them over
// the app: dark in light mode, light in dark mode. This opens the set in a real Chrome, light and dark, in
// every palette and some hard colours, and measures what lies behind them.
//   node tests/clock.mjs                     every complete set
//   node tests/clock.mjs inlay               one set, finished or not
//   node tests/clock.mjs inlay --pictures d  and save what fails in the folder d
//   node tests/clock.mjs --all               every colour on every screen, about three times as slow; without it
//                                            the hard colours are tried everywhere, the others on 12 screens
// It needs a Chrome or Chromium on this computer; CHROME=/path says where, if it isn't found.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import { root } from "../spec/parts.mjs";
import { makePack, setNames } from "../spec/pack.mjs";
import { coloursFrom, cssFor } from "../spec/colour.mjs";
import { bundled } from "../gallery/bundle.mjs";

const WIDE = 390, TALL = 844, TOP = 40, END = 24; // a usual phone, and the room Android keeps for its bars
const ENOUGH = 4.5; // as for small text
// Android's dark marks are black at 60%, so they get lighter with what is behind them. Its light ones are white.
const MARK = { light: (v) => v * .4, dark: () => 255 };

const args = process.argv.slice(2).filter((one) => one !== "--all"), all = process.argv.includes("--all"), at = args.indexOf("--pictures");
const pictures = at < 0 ? "" : args.splice(at, 2)[1];
if (pictures) mkdirSync(pictures, { recursive: true });
const sets = args.length ? args : setNames().filter((set) => JSON.parse(readFileSync(join(root, "sets", set, "set.json"), "utf8")).status === "complete");

const chrome = [process.env.CHROME, "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"]
  .find((one) => one && (existsSync(one) || spawnSync(one, ["--version"]).status === 0));
if (!chrome) { console.error("No Chrome found. Set CHROME to its path."); process.exit(2); }

/* Chrome, spoken to over a pipe: no package to install. */
const home = mkdtempSync(join(tmpdir(), "clock-"));
const browser = spawn(chrome, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--disable-dev-shm-usage",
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
const send = (method, params = {}, sessionId) => new Promise((yes, no) => {
  const id = ++last, late = setTimeout(() => { waiting.delete(id); no(new Error(`Chrome gave no answer to ${method} in 30 seconds`)); }, 30000);
  waiting.set(id, [(result) => { clearTimeout(late); yes(result); }, (e) => { clearTimeout(late); no(e); }]);
  browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
});

/** A PNG as { width, height, rows of red green blue (alpha) bytes }. Chrome writes 8 bits, not interlaced. */
const decode = (png) => {
  const chunks = [];
  let width, height, step;
  for (let i = 8; i < png.length;) {
    const size = png.readUInt32BE(i), type = png.toString("latin1", i + 4, i + 8), body = png.subarray(i + 8, i + 8 + size);
    if (type === "IHDR") { width = body.readUInt32BE(0); height = body.readUInt32BE(4); step = body[9] === 6 ? 4 : 3; }
    if (type === "IDAT") chunks.push(body);
    i += size + 12;
  }
  const raw = inflateSync(Buffer.concat(chunks)), line = width * step, out = Buffer.alloc(line * height);
  for (let y = 0; y < height; y++) for (let x = 0, how = raw[y * (line + 1)]; x < line; x++) {
    const a = x < step ? 0 : out[y * line + x - step], b = y ? out[(y - 1) * line + x] : 0, c = x < step || !y ? 0 : out[(y - 1) * line + x - step];
    const p = a + b - c, near = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
    out[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, near][how];
  }
  return { out, step };
};
const linear = Array.from({ length: 256 }, (_, v) => (v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4));
const light = (r, g, b) => .2126 * linear[r] + .7152 * linear[g] + .0722 * linear[b];
/** The worst contrast a mark would have anywhere in this strip, and on what colour. */
const worst = (png, mode) => {
  const { out, step } = decode(png), seen = new Map(), mark = (v) => Math.round(MARK[mode](v)), tall = out.length / step / WIDE;
  const has = (i) => {
    const key = out[i] << 16 | out[i + 1] << 8 | out[i + 2];
    if (!seen.has(key)) {
      const [low, high] = [light(out[i], out[i + 1], out[i + 2]), light(mark(out[i]), mark(out[i + 1]), mark(out[i + 2]))].sort((x, y) => x - y);
      seen.set(key, (high + .05) / (low + .05));
    }
    return seen.get(key);
  };
  let least = [99, ""];
  for (let y = 0; y < tall; y++) {
    const at = (x) => (y * WIDE + x) * step;
    // A single thin line across the strip (the side of a panel in Etch, a blade of Fan) doesn't hide a clock:
    // up to 3 pixels, with 12 clear ones on both sides. Words and pictures are never that thin. The phone draws
    // nothing on the outermost 2 pixels, where a sheet has its outline.
    const lost = [];
    for (let x = 2; x < WIDE - 2; x++) {
      if (has(at(x)) < ENOUGH) { if (lost.at(-1)?.[1] === x - 1) lost.at(-1)[1] = x; else lost.push([x, x]); }
      else if (has(at(x)) < least[0]) least = [has(at(x)), at(x)];
    }
    lost.forEach(([from, to], i) => {
      if (to - from < 3 && !(from - lost[i - 1]?.[1] <= 12) && !(lost[i + 1]?.[0] - to <= 12)) return;
      for (let x = from; x <= to; x++) if (has(at(x)) < least[0]) least = [has(at(x)), at(x)];
    });
  }
  const i = least[1];
  return [least[0], "#" + (out[i] << 16 | out[i + 1] << 8 | out[i + 2]).toString(16).padStart(6, "0")];
};

/* Runs in the page. Each state is what somebody can reach by tapping; what goes under the bars differs in each. */
const inPage = () => {
  const $ = (id) => document.getElementById(id), root = document.documentElement;
  const tab = (name) => { $("tabs").value = name; $("screens").go(name); $("add").hidden = name !== "basics"; };
  const down = (y) => scrollTo(0, y);
  const extra = (html, el, end) => { const box = document.createElement("div"); box.className = "extra"; box.style.display = "contents"; box.innerHTML = html; (end ? el.append(box) : el.prepend(box)); };
  // Dark, bright and busy things, so whatever may slide under a bar does.
  const hard = '<div style="height:160px;background:#000"></div><div style="height:160px;background:#fff"></div><div style="height:160px;background:repeating-linear-gradient(#e33 0 9px,#fff 0 18px,#111 0 27px)"></div><div style="height:160px;background:#777"></div>';
  const states = {};
  for (const name of ["basics", "forms", "lists", "popups", "data"]) {
    states[name] = () => tab(name);
    for (const y of [36, 210, 470]) states[`${name}, scrolled ${y}`] = () => { tab(name); down(y); };
  }
  states["a screen on top"] = () => { tab("lists"); $("screens").go("detail"); };
  states["an app's own dark picture under the header"] = () => { tab("basics"); extra(hard, document.querySelector(".page")); down(300); };
  const over = {
    "side menu": () => $("look").show(),
    "side menu, long": () => { for (let i = 0; i < 24; i++) $("look").insertAdjacentHTML("beforeend", `<button value="x${i}" data-icon="star">Place</button>`); $("look").setAttribute("value", "x7"); $("look").show(); $("look").scrollTop = 130; },
    "sheet": () => $("sheet").show(),
    "sheet, long": () => { extra(hard + hard, $("sheet"), true); $("sheet").show(); $("sheet").scrollTop = 420; },
    "dialog": () => $("sure").show ? $("sure").show() : $("openDialog").click(),
    "menu": () => $("more").querySelector("ui-icon-button button, ui-icon-button").click(),
    "floating button": () => ($("add").querySelector("[data-ui=main]") || $("add").querySelector("button")).click(),
    "toast": () => $("toast").show("Milk deleted", { action: "Undo" }),
    "sheet that leaves the page usable": () => $("near").show(),
    "list of all components": () => $("index").show(),
    "a picture over the screen": () => { tab("lists"); $("album").show(1); },
    "a tall picture over the screen": () => { tab("lists"); $("album").show(0); },
    "list of a select": () => { tab("forms"); $("list").click(); },
    "long list with a search box": () => { tab("forms"); $("land").click(); },
    "suggestions": () => { tab("forms"); $("foodName").focus(); $("foodName").value = "l"; $("foodName").dispatchEvent(new Event("input", { bubbles: true })); },
    "date picker": () => { tab("forms"); $("day").click(); },
    "time picker": () => { tab("forms"); $("at").click(); },
    "writing in a search box": () => { tab("forms"); $("find").focus(); },
  };
  // What only some sets have (gallery/scenes/more.html).
  const more = {
    "guided tour": () => { tab("popups"); $("m-tour").show(); },
    "an award": () => { tab("popups"); $("m-award").celebrate("far"); },
    "hint bubble": () => { $("m-hint").open = true; },
    "selecting pictures": () => { tab("lists"); $("m-select").selecting = true; $("m-select").scrollIntoView({ block: "center" }); },
    "a story behind the bars": () => { tab("popups"); $("m-story").paused = true; down($("m-story").getBoundingClientRect().top + scrollY + 60); },
    "crop, page scrolled": () => { tab("forms"); down($("m-crop").getBoundingClientRect().top + scrollY + 40); },
    "a long list behind the bars": () => { tab("lists"); down($("m-long").getBoundingClientRect().top + scrollY + 50); },
  };
  if ($("m-tour")) Object.assign(over, more);
  for (const name in over) states[name] = () => { tab("basics"); over[name](); };
  for (const name of ["side menu", "sheet", "dialog", "date picker"]) states[`${name}, page scrolled`] = () => { over[name](); down(330); };
  // An app without a header or a tab bar.
  const bare = () => { const css = document.createElement("style"); css.textContent = "ui-header,ui-tab-bar{display:none!important}"; document.head.append(css); tab("basics"); extra(hard, document.querySelector(".page")); };
  states["a chat with its box at the bottom, no tab bar"] = () => { bare(); extra(hard + "<ui-chat><p data-from='me'>One</p></ui-chat><ui-message-box fixed label='Message'><textarea></textarea></ui-message-box>", document.querySelector(".page")); down(200); };
  for (const y of [0, 60, 190, 350, 470, 540]) states[`no header, no tab bar, scrolled ${y}`] = () => { bare(); down(y); };
  for (const name of ["side menu", "sheet", "dialog"]) states[`no header, ${name}`] = () => { bare(); down(60); over[name](); };
  window.clock = {
    names: Object.keys(states),
    go: async (name) => { states[name](); await new Promise((done) => setTimeout(done, 260)); },
    paint: (mode, css) => { root.dataset.theme = mode; $("clock-colours").textContent = css; },
  };
};

const MAIN = ["basics", "basics, scrolled 210", "data", "side menu", "sheet", "dialog", "menu", "floating button", "toast", "date picker", "sheet that leaves the page usable", "a picture over the screen", "a chat with its box at the bottom, no tab bar", "no header, no tab bar, scrolled 350", "no header, dialog"];
const own = [["black", "#000000"], ["white", "#ffffff"], ["yellow", "#ffe45c"], ["red", "#ff1f3d"], ["blue", "#2b6cff"]];
const problems = [];
const test = async (set) => {
  const { page } = bundled(join(root, "gallery", "scenes", "everything.html"), set), file = join(home, `${set}.html`);
  writeFileSync(file, page.replace("</head>", `<style id="clock-colours"></style><style>:root{--safe-top:${TOP}px;--safe-bottom:${END}px}</style></head>`)
    .replace("</body>", `<script>(${inPage})()</script></body>`));
  const pack = makePack(set);
  const colours = [...pack.palettes.map((one) => [one.name, cssFor(one)]), ...own.map(([name, hex]) => [`your own ${name}`, cssFor(coloursFrom(pack.colours, hex))]),
    // An app that sets the main colour by hand, without spec/colour.mjs.
    ...own.map(([name, hex]) => [`--ui-primary ${name}`, `:root:root{--ui-primary:${hex};--ui-accent:${hex}}`])];
  const least = { light: [99], dark: [99] }, fails = new Map();
  const open = async () => {
    const { targetId } = await send("Target.createTarget", { url: "about:blank", newWindow: true });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const say = (method, params) => send(method, params, sessionId);
    const run = async (expression) => { const r = await say("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`${set}: ${r.exceptionDetails.exception?.description || expression}`); return r.result.value; };
    await say("Page.enable");
    await say("Emulation.setFocusEmulationEnabled", { enabled: true });
    await say("Emulation.setDeviceMetricsOverride", { width: WIDE, height: TALL, deviceScaleFactor: 1, mobile: true });
    await say("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const load = async () => { await say("Page.navigate", { url: pathToFileURL(file).href }); for (;;) { await new Promise((done) => setTimeout(done, 40)); if (await run("!!window.clock && document.readyState === 'complete'").catch(() => false)) return; } };
    const shot = async (y, height) => Buffer.from((await say("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, ...(height && { clip: { x: 0, y, width: WIDE, height, scale: 1 } }) })).data, "base64");
    return { run, load, shot, close: () => send("Target.closeTarget", { targetId }) };
  };
  const first = await open();
  await first.load();
  const names = await first.run("clock.names");
  await first.close();
  const work = async () => {
    const tab = await open();
    for (let name; (name = names.shift());) {
      await tab.load();
      await tab.run(`clock.go(${JSON.stringify(name)})`);
      for (const [colour, css] of all || MAIN.includes(name) ? colours : colours.filter(([colour], i) => !i || /black|white/.test(colour))) for (const mode of ["light", "dark"]) {
        // Two frames, so what is measured is what was painted.
        await tab.run(`clock.paint(${JSON.stringify(mode)}, ${JSON.stringify(css)}); new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))`);
        const scroll = await tab.run("scrollY"); // a clip counts from the top of the page, not of the screen
       
        for (const [where, y, height] of [["clock", 0, TOP], ["gesture line", TALL - END, END]]) {
          const [has, on] = worst(await tab.shot(scroll + y, height), mode);
          if (has < least[mode][0]) least[mode] = [has, on, name, where];
          if (has >= ENOUGH) continue;
          const key = `${mode} mode, ${where}: ${name}`, was = fails.get(key);
          if (!was && pictures) writeFileSync(join(pictures, `${set}-${key.replace(/[^a-z0-9]+/g, "-")}.png`), await tab.shot());
          fails.set(key, { count: (was?.count || 0) + 1, has: Math.min(has, was?.has ?? 99), on: !was || has < was.has ? on : was.on, colour: !was || has < was.has ? colour : was.colour });
        }
      }
    }
    await tab.close();
  };
  for (const name of MAIN) if (!names.includes(name)) throw new Error(`no screen is called "${name}"`);
  const many = names.length;
  await Promise.all(Array.from({ length: Math.min(8, Math.max(2, cpus().length)) }, work));
  for (const [key, one] of [...fails].sort()) problems.push(`${set}, ${key}: ${one.has.toFixed(1)} on ${one.on} (${one.colour}; in ${one.count} ${one.count > 1 ? "colours" : "colour"})`);
  console.log(`${set}: ${many} screens in ${colours.length} colours, light and dark. Lowest contrast ${["light", "dark"].map((mode) => `${least[mode][0].toFixed(1)} in ${mode} mode (${least[mode][3]}, ${least[mode][2]})`).join(", ")}${fails.size ? `. ${fails.size} places fail` : ""}`);
};

let code = 1;
try {
  for (const set of sets) await test(set);
  problems.forEach((line) => console.log("  ✗ " + line));
  console.log(problems.length ? `The clock or gesture line can't be read in ${problems.length} places; it needs ${ENOUGH}` : "The clock and gesture line can be read everywhere");
  code = problems.length ? 1 : 0;
} catch (e) { console.error(e); } finally {
  browser.kill();
  await new Promise((done) => (browser.exitCode === null && browser.signalCode === null ? browser.once("exit", done) : done()));
  rmSync(home, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(code);
