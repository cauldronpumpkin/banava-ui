// Makes one self-contained page from a scene, to open on a phone or publish privately.
//   node gallery/bundle.mjs gallery/scenes/practice.html out.html
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const [from, to] = process.argv.slice(2);
if (!from || !to) { console.error("Give a scene and a file to write"); process.exit(1); }
const near = (path) => readFileSync(resolve(dirname(from), path), "utf8");
const page = readFileSync(from, "utf8")
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) => `<style>\n${near(path)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, path) => `<script>\n${near(path).replaceAll("</script", "<\\/script")}</script>`);
writeFileSync(to, page);
console.log(`${to}: ${(page.length / 1024).toFixed(0)} KB`);
