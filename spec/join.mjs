// Puts the components an app uses into one file, with the shared code in it once.
//   node spec/join.mjs drift out.js header tab-bar row
//   node spec/join.mjs drift out.js --all
//   node spec/join.mjs drift out.js header other-set/ring     ring from another set
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { root, partsOf, only, split } from "./parts.mjs";

export const joined = (main, names) => {
  const sets = {};
  for (const name of names) { const [set, one] = name.includes("/") ? name.split("/") : [main, name]; (sets[set] ||= []).push(one); }
  return Object.entries(sets).map(([set, list]) => {
    const parts = partsOf(set), used = {}, bodies = [];
    for (const name of list) {
      const { used: u, own } = split(readFileSync(join(root, "sets", set, "components", `${name}.js`), "utf8"));
      for (const part in u) used[part] = u[part] === true || used[part] === true ? true : [...new Set([...(used[part] || []), ...u[part]])];
      bodies.push(`  { // ui-${name}\n${own}  }\n`);
    }
    // Parts lean on each other in this order.
    const order = ["core", "motion", "icons", "roll", "over", "panel", "month"];
    const rank = (part) => (order.indexOf(part) + 1) || 99;
    const shared = Object.keys(used).sort((a, b) => rank(a) - rank(b)).map((part) => used[part] === true ? parts[part] : only(parts[part], used[part]));
    return `/* Banava UI, ${set} set: ${list.join(", ")}. Made by spec/join.mjs; change the components, not this. */\n(() => {\n  "use strict";\n${shared.join("\n")}\n${bodies.join("")}})();\n`;
  }).join("");
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [set, out, ...names] = process.argv.slice(2);
  if (!names.length) { console.error("Give a set, a file to write, and component names or --all"); process.exit(1); }
  const all = Object.keys(JSON.parse(readFileSync(join(root, "sets", set, "set.json"), "utf8")).components);
  const text = joined(set, names[0] === "--all" ? all : names);
  writeFileSync(out, text);
  console.log(`${out}: ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB`);
}
