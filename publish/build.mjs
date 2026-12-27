// Adds what is new in sets/ to a folder with every version released so far:
//   node publish/build.mjs publish/out
// A complete set gets its pack, the page to try it on and two pictures; the AI's guide gets one file.
// catalog.json lists them all (docs/banava.md). What is already there never changes. The workflow keeps
// the folder in the `styles` branch and puts it on the website, where Banava reads it. A set that was taken out
// of this repo stands in retired.json: its files and entries stay, for the apps built with it.
// The pictures need a Chrome on this computer (CHROME=/path says where) and Node 22 or newer.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "../spec/parts.mjs";
import { makePack, makeAgent, setNames } from "../spec/pack.mjs";
import { bundled } from "../gallery/bundle.mjs";

if (!process.argv[2]) { console.error("Give a folder to write in, such as publish/out"); process.exit(1); }
const out = resolve(process.argv[2]), list = join(out, "catalog.json");
mkdirSync(out, { recursive: true });

const sha = (data) => createHash("sha256").update(data).digest("hex");
/** Writes one file and says how it can be checked. */
const put = (path, data) => {
  writeFileSync(join(out, path), data);
  return { path, sha256: sha(data), bytes: Buffer.byteLength(data) };
};

/** The page a person tries a style on: the gallery's page with every component, without their code names, and `look`, which Banava calls. */
const page = (name, pack) => {
  const colour = readFileSync(join(root, "spec/colour.mjs"), "utf8").replace(/^\/\/.*\n/gm, "").replaceAll("export const", "const");
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:" + (JSON.stringify(pack).includes("@font-face") ? "; font-src data:" : "") + ("audio" in pack.components ? "; media-src data: blob:" : "");
  const look = `<style>h2 code { display: none }</style>
<style id="chosen"></style>
<script>
  window.look = (() => {
${colour}
    const own = ${JSON.stringify(pack.colours)}, palettes = ${JSON.stringify(pack.palettes)};
    return {
      /** { palette } or { main, accent }: shows it, and gives the CSS an app needs for it ("" for the style's own colours). */
      pick({ palette, main, accent }) {
        const ready = palettes.findIndex((one) => one.name === palette);
        const now = main ? coloursFrom(own, main, accent || main) : palettes[Math.max(0, ready)];
        const css = !main && ready <= 0 ? "" : cssFor(now);
        document.getElementById("chosen").textContent = css;
        return { css, primary: now.light["--ui-primary"], accent: now.light["--ui-accent"] };
      },
    };
  })();
</script>
`;
  const html = bundled(join(root, "gallery/scenes/everything.html"), name).page;
  if (!html.includes("</head>") || !html.includes('initial-scale=1"')) throw new Error("the gallery's page changed shape");
  const made = html.replace("<head>", () => `<head>\n<meta http-equiv="Content-Security-Policy" content="${policy}">`)
    .replace('initial-scale=1"', 'initial-scale=1, viewport-fit=cover"').replace("</head>", () => `${look}</head>`);
  // A checkout with Windows line endings would release other bytes than everyone else's.
  if (made.includes("\r")) throw new Error("the files have Windows line endings; clone the repo again");
  return made;
};

/** Pictures of pages as a phone shows them, taken with the Chrome on this computer. */
const camera = async () => {
  const chrome = [process.env.CHROME, "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"]
    .find((one) => one && (existsSync(one) || spawnSync(one, ["--version"]).status === 0));
  if (!chrome) throw new Error("Chrome wasn't found; set CHROME to its path");
  const profile = mkdtempSync(join(tmpdir(), "banava-styles-"));
  const browser = spawn(chrome, ["--headless=new", "--no-sandbox", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const address = await new Promise((done, fail) => {
    let text = "";
    browser.stderr.on("data", (data) => { const at = /ws:\/\/\S+/.exec(text += data); if (at) done(at[0]); });
    browser.on("error", fail).on("exit", () => fail(new Error("Chrome ended: " + text)));
  });
  const { host } = new URL(address);
  const [tab] = (await (await fetch(`http://${host}/json`)).json()).filter((one) => one.type === "page");
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((done) => { socket.onopen = done; });
  let last = 0; const waiting = new Map();
  socket.onmessage = ({ data }) => { const answer = JSON.parse(data); waiting.get(answer.id)?.(answer); };
  const send = (method, params = {}) => new Promise((done, fail) => {
    const late = setTimeout(() => fail(new Error(`Chrome gave no answer to ${method} in 30 seconds`)), 30000);
    waiting.set(++last, (answer) => { clearTimeout(late); if (answer.error) fail(new Error(answer.error.message)); else done(answer.result); });
    socket.send(JSON.stringify({ id: last, method, params }));
  });
  return {
    async take(html, scheme) {
      const file = join(profile, "page.html");
      writeFileSync(file, html);
      await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 824, deviceScaleFactor: 1.75, mobile: true });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
      await send("Page.navigate", { url: pathToFileURL(file).href });
      await new Promise((done) => setTimeout(done, 2500)); // Its opening animations end.
      return Buffer.from((await send("Page.captureScreenshot", { format: "webp", quality: 82 })).data, "base64");
    },
    async close() {
      browser.removeAllListeners("exit");
      const ended = new Promise((done) => browser.on("exit", done));
      let late;
      send("Browser.close").catch(() => {});
      await Promise.race([ended, new Promise((done) => { late = setTimeout(done, 3000); })]);
      clearTimeout(late);
      browser.kill();
      try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome still holds it; the system clears it. */ }
    },
  };
};

const catalog = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : { format: 1, guides: [], styles: [] };
/** Stops when a released file would now be made differently; false when it was never released. */
const released = (file, text) => {
  if (file && file.sha256 !== sha(text)) throw new Error(`${file.path} was released with other code; give it a new version`);
  return !!file;
};
/** Versions as numbers, newest first. */
const newer = (a, b) => {
  const [one, two] = [a, b].map((version) => version.split(".").map(Number));
  return two[0] - one[0] || two[1] - one[1] || two[2] - one[2];
};

const added = [];
const retired = JSON.parse(readFileSync(join(root, "publish/retired.json"), "utf8"));
if (JSON.stringify(catalog.retired || []) !== JSON.stringify(retired)) {
  catalog.retired = retired;
  added.push(`the list of retired sets: ${retired.join(", ") || "none"}`);
}
const sets = setNames().filter((name) => JSON.parse(readFileSync(join(root, "sets", name, "set.json"), "utf8")).status === "complete");
// The guide every set shares, and one for each set that has more than the others.
for (const guide of [makeAgent(), ...sets.map(makeAgent)]) {
  const text = JSON.stringify(guide);
  if (released(catalog.guides.find((one) => one.version === guide.version)?.file, text)) continue;
  catalog.guides.push({ version: guide.version, file: put(`guide-${guide.version}.json`, text) });
  added.push(`guide ${guide.version}`);
}
const fresh = sets.map(makePack).filter((pack) => !released(catalog.styles.find((one) => one.name === pack.set && one.version === pack.version)?.pack, JSON.stringify(pack)));
if (fresh.length) {
  const lens = await camera();
  try {
    for (const pack of fresh) {
      const name = pack.set, at = `${name}-${pack.version}`;
      const scene = bundled(join(root, "gallery/scenes/practice.html"), name).page;
      catalog.styles.push({
        name, title: name[0].toUpperCase() + name.slice(1), look: pack.look, version: pack.version, guide: makeAgent(name).version,
        palettes: pack.palettes.map((one) => ({ name: one.name, primary: one.light["--ui-primary"], accent: one.light["--ui-accent"] })),
        pack: put(`${at}.json`, JSON.stringify(pack)),
        // Not .html: nobody should open it from the website as a page.
        page: put(`${at}-page.txt`, page(name, pack)),
        picture: put(`${at}-light.webp`, await lens.take(scene, "light")),
        pictureDark: put(`${at}-dark.webp`, await lens.take(scene, "dark")),
      });
      added.push(at);
    }
  } finally {
    await lens.close();
  }
}
if (added.length) {
  catalog.guides.sort((a, b) => newer(a.version, b.version));
  catalog.styles.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : newer(a.version, b.version)));
  writeFileSync(list, JSON.stringify(catalog, null, 1) + "\n");
}
console.log(added.length ? `Added ${added.join(", ")}` : "Nothing new");
