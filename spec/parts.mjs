// The code that components share, and how it gets into each file. Used by tests/check.mjs and spec/join.mjs.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

export const root = fileURLToPath(new URL("..", import.meta.url));

/** The names in spec/shared/: how some components work, once for all sets. Each set draws them with its parts/look.js. */
export const sharedNames = readdirSync(join(root, "spec", "shared")).map((file) => file.slice(0, -3));

/** Shared code for a set that moves faster or slower than the others: "pace" in its set.json, .67 for two thirds of every
    time. Only what moves once is changed, with its delay: not what goes on until something is done (infinite, linear), not
    how long a finger has to hold or a message can be read, and not ui-slide-confirm. */
export const paced = (text, pace) => {
  const ms = (n) => String(Math.round(n * pace)), css = (all) => all.replace(/(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g, (_, n, unit) => (unit === "ms" ? ms(n) : String(+(n * pace).toFixed(3)).replace(/^0\./, ".")) + unit);
  return text
    .replace(/\b(?:transition|animation)(?:-delay|-duration)?:[^;}`"\n]+|"transform \.[^"\n]+/g, (all) => (/infinite|linear|animation-duration/.test(all) ? all : css(all)))
    .replace(/\b(duration|delay): ([^,}\n]*(?:\([^)\n]*\)[^,}\n]*)*)/g, (_, name, sum) => `${name}: ${sum.replace(/(?<![\w.])\d{2,}(?![\w.])/g, ms)}`)
    .replace(/(\], )(\d{3})(?=[,)])/g, (_, before, n) => before + ms(n))
    .replace(/\b(time|wait|apart)( = |: )(\d{2,3})(?=[,)} ])/g, (_, name, is, n) => name + is + ms(n));
};

/** name -> code: spec/core.js, what stands in spec/shared/, and everything in sets/<set>/parts/. */
export const partsOf = (set) => {
  const parts = { core: readFileSync(join(root, "spec", "core.js"), "utf8") };
  for (const name of sharedNames) parts[name] = readFileSync(join(root, "spec", "shared", `${name}.js`), "utf8");
  const about = join(root, "sets", set, "set.json"), { pace = 1 } = existsSync(about) ? JSON.parse(readFileSync(about, "utf8")) : {};
  if (pace !== 1) for (const name of sharedNames) if (name !== "slide-confirm") parts[name] = paced(parts[name], pace);
  const dir = join(root, "sets", set, "parts");
  if (existsSync(dir)) for (const file of readdirSync(dir)) parts[file.slice(0, -3)] = readFileSync(join(dir, file), "utf8");
  return parts;
};

/** Keeps only the named icons. */
export const only = (icons, names) => {
  const missing = names.filter((name) => !new RegExp(`^    "?${name}"?: '`, "m").test(icons));
  if (missing.length) throw new Error(`no icon called ${missing.join(", ")}`);
  return icons.split("\n").filter((line) => { const m = /^    "?([a-z-]+)"?: '/.exec(line); return !m || names.includes(m[1]); }).join("\n");
};

const MARK = /^  \/\* ([a-z-]+)(?:: ([a-z\- ]+))? \*\/\n([\s\S]*?)^  \/\* end \1 \*\/\n/gm;

/** Fills every marked place in a component with the current shared code. */
export const fill = (text, parts) => text.replace(MARK, (whole, name, names) => {
  if (!(name in parts)) throw new Error(`no part called ${name}`);
  const code = names ? only(parts[name], names.trim().split(/\s+/)) : parts[name];
  return `  /* ${name}${names ? `: ${names}` : ""} */\n${code.replace(/\n*$/, "\n")}  /* end ${name} */\n`;
});

/** A component split into what it shares and what is its own. */
export const split = (text) => {
  const used = {};
  for (const [, name, names] of text.matchAll(MARK)) used[name] = names ? names.trim().split(/\s+/) : true;
  const at = text.indexOf("  /* component */\n");
  if (at < 0) throw new Error("has no /* component */ line");
  return { used, own: text.slice(at + "  /* component */\n".length, text.lastIndexOf("})();")) };
};
