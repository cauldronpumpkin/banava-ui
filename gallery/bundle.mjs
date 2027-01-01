// Makes one self-contained page from a scene, to open on a phone or publish privately.
//   node gallery/bundle.mjs gallery/scenes/everything.html out.html          with Etch
//   node gallery/bundle.mjs gallery/scenes/everything.html out.html inlay    the same scene in another set
//   node gallery/bundle.mjs gallery/scenes/practice.html out.html etch inlay/card inlay/tab-bar     two pieces from elsewhere
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { joined } from "../spec/join.mjs";
import { makePack } from "../spec/pack.mjs";

/**
 * What only some sets have: gallery/scenes/more.html holds an example of each extra component, and those that this
 * page's sets do have go to the end of the screen they belong on.
 */
const withMore = (page, near, has) => {
  const more = near("more.html"), names = [];
  const sections = { basics: "", forms: "", lists: "", popups: "", data: "" };
  for (const [, name, screen, html] of more.matchAll(/^<template data-of="([a-z-]+)" data-in="([a-z]+)">\n([\s\S]*?)^<\/template>$/gm)) if (has(name)) { names.push(name); sections[screen] += html; }
  if (!names.length) return page;
  for (const screen in sections) {
    const from = page.indexOf(`<section data-screen="${screen}">`), to = page.indexOf("\n    </div>\n  </section>", from);
    page = `${page.slice(0, to)}\n${sections[screen].trimEnd()}${page.slice(to)}`;
  }
  const tail = more.slice(more.indexOf("<!-- after the page -->") + 24);
  return page.replace("All 54 components", `All ${54 + names.length} components`)
    .replace("</head>", () => `${/<style>[\s\S]*?<\/style>/.exec(more)[0]}\n</head>`)
    .replace(/(<script src="[^"]*\/components\/)rating\.js"><\/script>\n/, (line, start) => line + names.map((name) => `${start}${name}.js"></script>\n`).join(""))
    .replace(/<\/body>\s*<\/html>\s*$/, () => `${tail}</body>\n</html>\n`);
};

/** A scene as one page, in one set, with single components from others when `others` names them ("inlay/card"). */
export const bundled = (from, set = "etch", others = []) => {
  const near = (path) => readFileSync(resolve(dirname(from), path), "utf8");
  const names = [];
  const pick = (name) => others.find((one) => one.endsWith(`/${name}`)) || name;
  const pack = makePack(set), scene = readFileSync(from, "utf8");
  const has = (name) => name in pack.components || others.some((one) => one.endsWith(`/${name}`));
  const page = (from.endsWith("everything.html") ? withMore(scene, near, has) : scene).replaceAll("sets/etch/", `sets/${set}/`)
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) => `<style>\n${near(path)}</style>`)
    // The components go in as one file with the shared code in it once, where the first of them was.
    .replace(/<script src="[^"]*\/components\/([a-z-]+)\.js"><\/script>\n?/g, (_, name) => names.push(pick(name)) === 1 ? "<!-- components -->\n" : "")
    .replace("<!-- components -->", () => `<script>\n${joined(set, names).replaceAll("</script", "<\\/script")}</script>`);
  return { page, names };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [from, to, set, ...others] = process.argv.slice(2);
  if (!from || !to) { console.error("Give a scene and a file to write"); process.exit(1); }
  const { page, names } = bundled(from, set, others);
  writeFileSync(to, page);
  console.log(`${to}: ${(Buffer.byteLength(page) / 1024).toFixed(0)} KB, ${names.length} components`);
}
