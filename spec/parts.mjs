// The code that components share, and how it gets into each file. Used by tests/check.mjs and spec/join.mjs.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

export const root = fileURLToPath(new URL("..", import.meta.url));

/** The names in spec/shared/: how some components work, once for all sets. Each set draws them with its parts/look.js. */
export const sharedNames = readdirSync(join(root, "spec", "shared")).map((file) => file.slice(0, -3));

/** name -> code: spec/core.js, what stands in spec/shared/, and everything in sets/<set>/parts/. */
export const partsOf = (set) => {
  const parts = { core: readFileSync(join(root, "spec", "core.js"), "utf8") };
  for (const name of sharedNames) parts[name] = readFileSync(join(root, "spec", "shared", `${name}.js`), "utf8");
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
