// Makes the files Banava's apps and admin page read, one set of them for every complete set in sets/:
//   node publish/build.mjs publish/out
// files/ gets each set's pack, the page to try it on, two pictures, and the guide for the AI. new.json
// lists them in the shape of the catalog (docs/banava.md). publish/upload.mjs sends them to storage.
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
const out = resolve(process.argv[2]), files = join(out, "files");
mkdirSync(files, { recursive: true });

const sha = (data) => createHash("sha256").update(data).digest("hex");
/** Writes one file and says how it can be checked. */
const put = (path, data) => {
  writeFileSync(join(files, path), data);
  return { path, sha256: sha(data), bytes: Buffer.byteLength(data) };
};

/** The page a person tries a style on: the gallery's page with every component, without their code names, and `look`, which Banava calls. */
const page = (name, pack) => {
  const colour = readFileSync(join(root, "spec/colour.mjs"), "utf8").replace(/^\/\/.*\n/gm, "").replaceAll("export const", "const");
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:";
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

const sets = setNames().sort().filter((name) => JSON.parse(readFileSync(join(root, "sets", name, "set.json"), "utf8")).status === "complete");
const guide = makeAgent();
const guides = [{ version: guide.version, file: put(`guide-${guide.version}.json`, JSON.stringify(guide)) }];
const lens = await camera();
const styles = [];
try {
  for (const name of sets) {
    const pack = makePack(name), at = `${name}-${pack.version}`;
    const scene = bundled(join(root, "gallery/scenes/practice.html"), name).page;
    styles.push({
      name, title: name[0].toUpperCase() + name.slice(1), look: pack.look, version: pack.version, guide: guide.version,
      palettes: pack.palettes.map((one) => ({ name: one.name, primary: one.light["--ui-primary"], accent: one.light["--ui-accent"] })),
      pack: put(`${at}.json`, JSON.stringify(pack)),
      // Not .html: nobody should open it from storage as a page.
      page: put(`${at}-page.txt`, page(name, pack)),
      picture: put(`${at}-light.webp`, await lens.take(scene, "light")),
      pictureDark: put(`${at}-dark.webp`, await lens.take(scene, "dark")),
    });
  }
} finally {
  await lens.close();
}
writeFileSync(join(out, "new.json"), JSON.stringify({ format: 1, guides, styles }, null, 1) + "\n");
for (const one of styles) console.log(`${one.title} ${one.version}: pack ${Math.round(one.pack.bytes / 1024)} KB, page ${Math.round(one.page.bytes / 1024)} KB, pictures ${Math.round((one.picture.bytes + one.pictureDark.bytes) / 1024)} KB`);
