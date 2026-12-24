// Makes one self-contained page from a scene, to open on a phone or publish privately.
//   node gallery/bundle.mjs gallery/scenes/everything.html out.html          with Drift
//   node gallery/bundle.mjs gallery/scenes/everything.html out.html fold     the same scene in another set
//   node gallery/bundle.mjs gallery/scenes/practice.html out.html drift fold/card fold/tab-bar     two pieces from elsewhere
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { joined } from "../spec/join.mjs";

const [from, to, set = "drift", ...others] = process.argv.slice(2);
if (!from || !to) { console.error("Give a scene and a file to write"); process.exit(1); }
const near = (path) => readFileSync(resolve(dirname(from), path), "utf8");
const names = [];
const pick = (name) => others.find((one) => one.endsWith(`/${name}`)) || name;
const page = readFileSync(from, "utf8").replaceAll("sets/drift/", `sets/${set}/`)
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) => `<style>\n${near(path)}</style>`)
  // The components go in as one file with the shared code in it once, where the first of them was.
  .replace(/<script src="[^"]*\/components\/([a-z-]+)\.js"><\/script>\n?/g, (_, name) => names.push(pick(name)) === 1 ? "<!-- components -->\n" : "")
  .replace("<!-- components -->", () => `<script>\n${joined(set, names).replaceAll("</script", "<\\/script")}</script>`);
writeFileSync(to, page);
console.log(`${to}: ${(Buffer.byteLength(page) / 1024).toFixed(0)} KB, ${names.length} components`);
