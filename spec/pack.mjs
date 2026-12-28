// What Banava takes from this repo, made from the sources and kept beside them:
//   sets/<set>/pack.json   one set in one file: its shared code once, and each component's own code
//   spec/agent.json        what an AI model reads: the list, the rules for using a kit, the notes
// `node tests/check.mjs --stamp` writes both. docs/banava.md says how Banava uses them.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { root, partsOf, split } from "./parts.mjs";
import { palettesOf, themeOf } from "./colour.mjs";

const read = (...path) => readFileSync(join(root, ...path), "utf8");
const json = (value) => JSON.stringify(value, null, 1) + "\n";

/** A set's theme.css at no weight, so whatever an app says about :root wins, in dark too. */
const theme = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(:root(?::not\([^)]*\)|\[[^\]]*\])*)(?=\s*\{)/g, ":where($1)")
  .replace(/\s*\n\s*/g, "").replace(/\s*([{};])\s*/g, "$1").replace(/:\s+/g, ":").replace(/;}/g, "}");

/** Shared parts in an order that suits every component: each names what it uses in the order it needs. */
const inOrder = (lists) => {
  const left = new Set(lists.flat().sort()), order = [];
  while (left.size) {
    const next = [...left].find((part) => lists.every((list) => !list.includes(part) || list.slice(0, list.indexOf(part)).every((one) => !left.has(one))));
    if (!next) throw new Error(`${[...left].join(", ")} are needed in a different order by different components`);
    left.delete(next); order.push(next);
  }
  return order;
};

export const makePack = (set) => {
  const info = JSON.parse(read("sets", set, "set.json"));
  const parts = partsOf(set);
  const css = read("sets", set, "theme.css"), colours = themeOf(css);
  const components = {};
  for (const name of Object.keys(info.components)) {
    const one = split(read("sets", set, "components", `${name}.js`));
    components[name] = { version: info.components[name].version, uses: Object.keys(one.used), code: `{ // ui-${name}\n${one.own}}\n` };
  }
  return {
    format: 1, set, version: info.version, look: info.look, motion: info.motion,
    // For a colour picker: the set's own colours, light and dark, and palettes to choose from. The kit itself needs neither.
    colours, palettes: palettesOf(colours, JSON.parse(read("sets", set, "palettes.json"))),
    // A kit is its first line, then open, the parts it uses, its components and close, as they stand here.
    open: `(() => {\n"use strict";\nconst KIT_THEME = ${JSON.stringify(theme(css))};\n`,
    close: "})();\n",
    parts: inOrder(Object.values(components).map((one) => one.uses)).map((name) => ({ name, code: parts[name].replace(/\n*$/, "\n") })),
    components,
  };
};

/**
 * The one file an app loads, for some of a pack's components. The same pack and names always give the
 * same bytes, whatever order they are asked in, so Banava can tell an untouched kit from a changed one.
 */
export const kit = (pack, names) => {
  const missing = names.filter((name) => !pack.components[name]);
  if (missing.length) throw new Error(`${pack.set} has no ${missing.join(", ")}`);
  const list = Object.keys(pack.components).filter((name) => names.includes(name));
  const uses = new Set(list.flatMap((name) => pack.components[name].uses));
  return `/* Banava UI kit: ${pack.set} ${pack.version}: ${list.join(" ")} */\n${pack.open}`
    + pack.parts.filter((part) => uses.has(part.name)).map((part) => part.code).join("")
    + list.map((name) => pack.components[name].code).join("") + pack.close;
};

/** What a kit says it is: { set, version, names }, or null. Make it again and compare to be sure. */
export const kitHeader = (text) => {
  const m = /^\/\* Banava UI kit: ([a-z0-9-]+) (\d+\.\d+\.\d+): ([a-z0-9 -]+) \*\/\n/.exec(text);
  return m && { set: m[1], version: m[2], names: m[3].split(" ") };
};

/**
 * What the model reads about a set. Without one, or for a set that has just the components every set has, it is
 * the guide they share. A set with extra components has its own, under the version in its set.json: the model must
 * never read of a component that the app's set lacks, nor miss one it has. Such a set may also say, in a guide.md of
 * its own, how to put a screen together in its style; that goes at the end of the rules.
 */
export const makeAgent = (set) => {
  const contract = JSON.parse(read("spec", "contract.json"));
  const own = set && JSON.parse(read("sets", set, "set.json"));
  const names = Object.keys(contract.components).filter((name) => own?.guide ? name in own.components : !contract.components[name].extra);
  return {
    format: 1, version: own?.guide || contract.version,
    list: names.map((name) => `- ${name}: ${contract.components[name].use}`).join("\n"),
    // start.md without its title and first line, which are for people.
    rules: read("spec", "start.md").split("\n\n").slice(2).join("\n\n").trim() + (own?.guide && existsSync(join(root, "sets", set, "guide.md")) ? `\n\n${read("sets", set, "guide.md").trim()}` : ""),
    notes: Object.fromEntries(names.map((name) => [name, read("spec", "notes", `${name}.md`).trim()])),
  };
};

export const packFile = (set) => json(makePack(set));
export const agentFile = () => json(makeAgent());
export const setNames = () => readdirSync(join(root, "sets"));
