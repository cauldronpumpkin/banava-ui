// Checks every set against spec/contract.json without a browser, and stamps the shared code.
//   node tests/check.mjs           report problems
//   node tests/check.mjs --stamp   copy spec/core.js and each set's parts/ into its components, and
//                                  write sizes and hashes into set.json, the packs and spec/agent.json
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import vm from "node:vm";
import { root, partsOf, fill, split, sharedNames } from "../spec/parts.mjs";
import { contrast, palettesOf, themeOf } from "../spec/colour.mjs";
import { kit, kitHeader, packFile, agentFile, makeAgent } from "../spec/pack.mjs";

const read = (...path) => readFileSync(join(root, ...path), "utf8");
const stamp = process.argv.includes("--stamp");
const contract = JSON.parse(read("spec", "contract.json"));
const every = Object.keys(contract.components).filter((name) => !contract.components[name].extra); // what a complete set has
const problems = [];
const bad = (where, what) => problems.push(`${where}: ${what}`);

// The root stays as it is: a new set adds a folder in sets/ and nothing else.
const ROOT = ["README.md", "AGENTS.md", ".github", "docs", "gallery", "publish", "sets", "spec", "tests", ".git", ".gitattributes", ".gitignore"];
for (const name of readdirSync(root)) if (!ROOT.includes(name)) bad(name, "doesn't belong in the root");

// A retired set keeps its released files on the website, so its name is never used again.
for (const name of JSON.parse(read("publish", "retired.json"))) if (existsSync(join(root, "sets", name))) bad(`sets/${name}`, "is retired in publish/retired.json; a new set needs a name of its own");

// What Banava refuses in an app's code (its StaticChecks), after comments are taken out.
const REFUSED = [
  [/(?<![.\w$])fetch\s*\(|\bXMLHttpRequest\b|\bnew\s+(WebSocket|EventSource)\b|\bsendBeacon\s*\(/, "uses the internet"],
  [/\b(localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/, "uses browser storage"],
  [/\bwindow\.open\s*\(|\blocation(\.href)?\s*=(?!=)|\blocation\.(assign|replace)\s*\(/, "leaves the page"],
  [/\battachShadow\b/, "uses a shadow root, which Banava's test taps can't see into"],
  [/(?<![.\w$])(alert|confirm|prompt)\s*\(/, "opens a browser dialog"],
  [/^\s*(import|export)\b|\bimport\s*\(/m, "needs another file"],
  [/\.(src|href)\s*=\s*["'`]\s*(https?:)?\/\//, "loads something from the web"],
];

// One note per component, the same for every set: the tags and attributes don't change between sets.
for (const name in contract.components) {
  const note = `spec/notes/${name}.md`;
  if (!existsSync(join(root, note))) { bad(note, "is missing"); continue; }
  const text = read(note);
  if (text.length > 1600) bad(note, "is over 1,600 characters, so it costs the model too much");
  for (const word of [...contract.components[name].attributes, ...contract.components[name].events]) if (!text.includes(word)) bad(note, `doesn't mention ${word}`);
}

// The icon names stand in two places, for people and for the model.
const icons = (path) => /^`(play [a-z ]+)`$/m.exec(read(path))?.[1];
if (!icons("spec/start.md") || icons("spec/start.md") !== icons("spec/README.md")) bad("spec/start.md", "lists other icons than spec/README.md");

/** Every attribute in the contract is a property too: otherwise el.wide = true does nothing and nobody hears why. */
const properties = (text) => {
  let Made;
  const world = { document: { documentElement: {}, querySelector: () => true }, matchMedia: () => ({}), HTMLElement: class {}, MutationObserver: class {}, addEventListener() {},
    customElements: { get() {}, define: (tag, Class) => { Made = Class; } } };
  world.window = world;
  vm.runInNewContext(text, world);
  return (name) => name.replace(/-./g, (at) => at[1].toUpperCase()) in Made.prototype;
};

/** Writes a made file with --stamp, and otherwise says when it is behind its sources. */
const made = (path, text) => {
  if (stamp) return writeFileSync(join(root, path), text);
  if (!existsSync(join(root, path)) || read(path) !== text) bad(path, "is behind its sources; run with --stamp");
};

/** Whether version a comes after b. */
const later = (a = "", b) => { const [x, y] = [a, b].map((v) => v.split(".").map(Number)); return x.length === 3 && (x[0] - y[0] || x[1] - y[1] || x[2] - y[2]) > 0; };

const bare = (js) => js.replace(/\/\*[\s\S]*?\*\//g, " ").split("\n").filter((line) => !line.trimStart().startsWith("//")).join("\n");

for (const set of readdirSync(join(root, "sets"))) {
  const at = (...path) => join(root, "sets", set, ...path);
  const info = JSON.parse(readFileSync(at("set.json"), "utf8"));
  // Banava's gallery shows only what stands before the first colon, on a small card.
  const colon = info.look.indexOf(":");
  if (colon < 1 || colon > 45) bad(`sets/${set}/set.json`, "look needs a few words, at most 45 characters, then a colon and the rest");
  const parts = partsOf(set);
  const theme = readFileSync(at("theme.css"), "utf8");
  for (const token of contract.theme) if (!theme.includes(`${token}:`)) bad(`sets/${set}/theme.css`, `doesn't set ${token}`);
  // Every palette has to be as easy to read as the set's own colours, light and dark.
  const colours = themeOf(theme), palettes = palettesOf(colours, JSON.parse(readFileSync(at("palettes.json"), "utf8")));
  if (palettes.length < 8 || new Set(palettes.map((one) => one.name)).size < palettes.length) bad(`sets/${set}/palettes.json`, "needs at least 8 palettes, each with its own name");
  const drawn = colours.light["--ui-accent"] === colours.light["--ui-primary"]; // the set writes words in its accent
  for (const one of palettes) for (const mode of ["light", "dark"]) {
    const look = { ...colours[mode], ...one[mode] };
    const need = (least, on, ...papers) => { for (const paper of papers) {
      const has = contrast(look[`--ui-${on}`], look[`--ui-${paper}`]);
      if (has < least) bad(`sets/${set}/palettes.json`, `${one.name}, ${mode}: ${on} on ${paper} is ${has.toFixed(1)}, under ${least}`);
    } };
    need(7, "ink", "bg", "surface", "raised"); need(4.5, "ink-2", "bg", "surface", "raised");
    need(7, "on-primary", "primary"); need(4.5, "primary", "bg", "surface", "raised"); need(4.5, "on-accent", "accent");
    if (drawn) need(7, "accent", "bg", "surface", "raised");
    // Android draws its clock and gesture line on these: black at 60% in light mode, white in dark mode. tests/clock.mjs measures every screen.
    for (const paper of ["bg", "raised"]) {
      const on = look[`--ui-${paper}`], mark = mode === "dark" ? "#ffffff" : "#" + [1, 3, 5].map((at) => Math.round(parseInt(on.slice(at, at + 2), 16) * .4).toString(16).padStart(2, "0")).join("");
      if (contrast(mark, on) < 4.5) bad(`sets/${set}/palettes.json`, `${one.name}, ${mode}: the phone's clock can't be read on ${paper}`);
    }
  }
  const files = readdirSync(at("components")).filter((file) => file.endsWith(".js"));

  for (const file of files) {
    const name = file.slice(0, -3);
    const where = `sets/${set}/components/${file}`;
    const rule = contract.components[name];
    if (!rule) { bad(where, "isn't in spec/contract.json"); continue; }
    let text = readFileSync(at("components", file), "utf8");
    let whole, own;
    // How a shared component works counts as its own code.
    try { whole = fill(text, parts); const { used, own: rest } = split(whole); own = sharedNames.filter((one) => one in used).map((one) => parts[one]).join("") + rest; } catch (e) { bad(where, e.message); continue; }
    if (whole !== text) {
      if (stamp) writeFileSync(at("components", file), text = whole);
      else bad(where, "has old shared code; run with --stamp");
    }
    try { new vm.Script(text); } catch (e) { bad(where, e.message); }
    const code = bare(text);
    for (const [re, what] of REFUSED) if (re.test(code)) bad(where, what);
    if (!code.includes(`define("ui-${name}"`)) bad(where, `doesn't define <ui-${name}>`);
    for (const attr of rule.attributes) if (!new RegExp(`["'\\[ .]${attr}\\b`).test(own)) bad(where, `never uses the attribute "${attr}"`);
    try { const has = properties(text); for (const attr of rule.attributes) if (!has(attr)) bad(where, `has no property for the attribute "${attr}"; add it to reflect()`); } catch (e) { bad(where, `doesn't start: ${e.message}`); }
    if (["header", "sheet", "select", "date"].includes(name) && !text.includes('"data-ui-exit"')) bad(where, "doesn't mark its Close or Back with data-ui-exit");
    for (const event of rule.events) if (!new RegExp(`["']${event}["']`).test(own)) bad(where, `never sends "${event}"`);
    const drawn = text.slice(text.indexOf("  /* end core */")); // its own code and the set's shared parts
    if (!/prefers-reduced-motion|calm\.matches/.test(drawn)) bad(where, "doesn't respect reduced motion");
    for (const other of own.matchAll(/customElements\.define|querySelector\(["']ui-/g)) bad(where, `reaches outside itself: ${other[0]}`);
    if (/setInterval\s*\(/.test(own)) bad(where, "keeps a timer running");
    if (!/:focus-(visible|within)/.test(drawn) && rule.focus !== false) bad(where, "shows no keyboard focus");
    for (const [token] of own.matchAll(/--ui-[\w-]+/g)) if (!contract.theme.includes(token) && !contract.optional.includes(token) && !contract.published.includes(token)) bad(where, `reads ${token}, which isn't a theme variable`);

    const entry = info.components[name];
    if (!entry) { bad(`sets/${set}/set.json`, `doesn't list ${name}`); continue; }
    if (!text.includes(`<ui-${name}> ${entry.version}.`)) bad(where, `isn't marked as version ${entry.version}`);
    const sha256 = createHash("sha256").update(text).digest("hex");
    if (stamp) Object.assign(entry, { bytes: Buffer.byteLength(text), sha256 });
    else if (entry.sha256 !== sha256) bad(where, "changed since its hash was written; run with --stamp");
  }
  if (stamp) writeFileSync(at("set.json"), JSON.stringify(info, null, 2) + "\n");
  if (info.status === "complete") every.filter((name) => !files.includes(`${name}.js`)).forEach((name) => bad(`sets/${set}`, `has no ${name}`));
  for (const name in info.components) if (!files.includes(`${name}.js`)) bad(`sets/${set}/set.json`, `lists ${name}, which has no file`);
  // What the model reads about a set lists just what that set has, so extra components need a guide with a version of its own.
  const extra = files.length > every.length;
  if (extra && !later(info.guide, contract.version)) bad(`sets/${set}/set.json`, `has components that other sets lack, so it needs a "guide" version above ${contract.version}`);
  if (!extra && info.guide) bad(`sets/${set}/set.json`, `has no extra components, so it uses the guide of every set; take "guide" out`);
  // The files Banava takes. They are made last, from what is stamped above.
  if (!problems.length) {
    const file = packFile(set), pack = JSON.parse(file), names = Object.keys(pack.components);
    made(`sets/${set}/pack.json`, file);
    try {
      for (const some of [names, ["sheet", "button"], ...names.map((name) => [name])]) new vm.Script(kit(pack, some.filter((name) => names.includes(name))));
      if (kit(pack, names) !== kit(pack, [...names].reverse())) bad(`sets/${set}`, "the same components in another order give another kit");
      if (kitHeader(kit(pack, names))?.names.join() !== names.join()) bad(`sets/${set}`, "a kit's first line can't be read back");
    } catch (e) { bad(`sets/${set}`, `doesn't make a kit: ${e.message}`); }
  }
  const more = files.filter((file) => contract.components[file.slice(0, -3)]?.extra).length;
  console.log(`${set}: ${files.length - more} of ${every.length} components${more ? ` and ${more} extra` : ""}, ${info.status}`);
}
// Each guide version is one file on the website, whichever set it is for.
const guides = new Map([[contract.version, ["spec/contract.json", JSON.stringify(makeAgent())]]]);
for (const set of readdirSync(join(root, "sets"))) {
  const guide = makeAgent(set), { version } = guide, text = JSON.stringify(guide), other = guides.get(version);
  if (other && other[1] !== text) bad(`sets/${set}/set.json`, `names guide ${version} with other text than ${other[0]}; give it a version no other set has`);
  else guides.set(version, [`sets/${set}`, text]);
}
if (!problems.length) made("spec/agent.json", agentFile());
problems.forEach((line) => console.log("  ✗ " + line));
console.log(problems.length ? `${problems.length} problems` : "No problems");
process.exit(problems.length ? 1 : 0);
