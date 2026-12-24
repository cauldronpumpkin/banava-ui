// Puts the components an app uses into one file, with the shared code in it once.
//   node spec/join.mjs drift out.js header tab-bar row
//   node spec/join.mjs drift out.js --all
//   node spec/join.mjs drift out.js header other-set/ring     ring from another set
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { makePack, kit } from "./pack.mjs";

export const joined = (main, names) => {
  const sets = {};
  for (const name of names) { const [set, one] = name.includes("/") ? name.split("/") : [main, name]; (sets[set] ||= []).push(one); }
  return Object.entries(sets).map(([set, list]) => kit(makePack(set), list)).join("");
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [set, out, ...names] = process.argv.slice(2);
  if (!names.length) { console.error("Give a set, a file to write, and component names or --all"); process.exit(1); }
  const text = joined(set, names[0] === "--all" ? Object.keys(makePack(set).components) : names);
  writeFileSync(out, text);
  console.log(`${out}: ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB`);
}
