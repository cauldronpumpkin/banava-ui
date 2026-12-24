// Makes the gallery website: a first page with every set, and a page per set with all of its components.
//   node gallery/site.mjs <folder>
// It reads sets/, so a new set appears by itself once its set.json says "complete".
// .github/workflows/gallery.yml runs this on every merge to main and publishes the folder.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../spec/parts.mjs";
import { setNames } from "../spec/pack.mjs";
import { bundled } from "./bundle.mjs";

const to = process.argv[2];
if (!to) { console.error("Give a folder to write"); process.exit(1); }

const all = setNames().map((name) => JSON.parse(readFileSync(join(root, "sets", name, "set.json"), "utf8")));
const sets = all.filter((set) => set.status === "complete");
for (const set of all) if (!sets.includes(set)) console.log(`${set.name}: left out, its status is "${set.status}"`);
if (!sets.length) { console.error("No complete sets"); process.exit(1); }

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
const title = (set) => safe(set.name[0].toUpperCase() + set.name.slice(1));
const count = (set) => Object.keys(set.components).length;
/** The commit this was made from, to see at a glance whether the site is up to date. */
const made = (() => {
  try {
    const [hash, date] = execFileSync("git", ["log", "-1", "--format=%h %cs"], { cwd: root, encoding: "utf8" }).trim().split(" ");
    return `Updated ${new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}, version ${hash}`;
  } catch { return ""; }
})();

// The address is for whoever has the link, so search engines are asked to leave it out.
const quiet = `<meta name="robots" content="noindex">`;

/* A set's page: the scene, with a strip on top to change sets. The strip takes the place of a phone's
   status bar: components already keep clear of --safe-top, so nothing in them has to know about it. */
const stripStyle = `<style>
  :root:not([data-preview]) { --safe-top: 44px; }
  [data-preview] .sets { display: none; }
  .sets { position: fixed; z-index: 50; inset: 0 0 auto; height: 44px; box-sizing: border-box; display: flex; background: #111; border-bottom: 1px solid #333; font: 500 14px/1 system-ui, -apple-system, sans-serif; }
  .sets a { flex: none; display: grid; place-items: center; height: 43px; padding: 0 5px; color: #fff; text-decoration: none; -webkit-tap-highlight-color: transparent; }
  .sets a span { padding: 8px 11px; border-radius: 99px; }
  .sets a[aria-current] span { background: #fff; color: #111; }
  .sets a:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
  .sets > a { border-right: 1px solid #333; }
  .sets div { flex: 1; min-width: 0; display: flex; overflow-x: auto; scrollbar-width: none; }
  .sets div::-webkit-scrollbar { display: none; }
</style>
`;
const strip = (now) => `<nav class="sets" aria-label="Component sets"><a href="index.html"><span>All</span></a><div>${sets.map((set) => `<a href="${set.name}.html"${set === now ? ` aria-current="page"` : ""}><span>${title(set)}</span></a>`).join("")}</div></nav>
`;
// Before the components start: open on the tab that was open in the other set, without a transition.
const before = `<script>
  const asked = new URLSearchParams(location.hash.slice(1));
  document.documentElement.toggleAttribute("data-preview", asked.has("preview"));
  if ([...document.querySelectorAll("#tabs > button")].some((tab) => tab.value === asked.get("tab"))) {
    for (const id of ["tabs", "screens"]) document.getElementById(id).setAttribute("value", asked.get("tab"));
    document.getElementById("add").hidden = asked.get("tab") !== "basics";
  }
</script>
`;
// After the scene's own script, which remembers the theme it started with.
const after = `<script>
  if (["light", "dark"].includes(asked.get("theme"))) {
    document.documentElement.dataset.theme = asked.get("theme");
    document.getElementById("look").setAttribute("value", asked.get("theme"));
  }
  const list = document.querySelector(".sets div"), current = list.querySelector("[aria-current]");
  list.scrollLeft = current.offsetLeft - list.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  list.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (link) link.hash = new URLSearchParams({ tab: document.getElementById("tabs").value, theme: document.getElementById("look").value });
  });
</script>
`;

/** Puts text beside a place in the page, and stops when the scene no longer has that place. */
const put = (page, place, text, where = "before") => {
  const at = where === "last" ? page.lastIndexOf(place) : page.indexOf(place);
  if (at < 0) throw new Error(`the scene has no ${place}`);
  const cut = where === "after" ? at + place.length : at;
  return page.slice(0, cut) + text + page.slice(cut);
};
const setPage = (set) => {
  let { page } = bundled(join(root, "gallery", "scenes", "everything.html"), set.name);
  page = page.replace(/<title>.*?<\/title>/, () => `<title>${title(set)}: component set</title>\n${quiet}`);
  page = put(page, "</head>", stripStyle);
  page = put(page, "<body>\n", strip(set), "after");
  page = put(page, `<script>\n/* Banava UI kit: ${set.name} `, before);
  return put(page, "</body>", after, "last");
};

const firstPage = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Component sets</title>
${quiet}
<style>
  :root { color-scheme: light dark; --bg: #f4f4f3; --ink: #171716; --ink-2: #646460; --line: rgb(0 0 0 / .14); }
  @media (prefers-color-scheme: dark) { :root { --bg: #111; --ink: #f4f4f2; --ink-2: #a5a5a0; --line: rgb(255 255 255 / .18); } }
  body { margin: 0 auto; max-width: 1080px; padding: 28px 16px 40px; background: var(--bg); color: var(--ink); font: 400 15px/1.4 system-ui, -apple-system, sans-serif; -webkit-text-size-adjust: 100%; }
  h1 { margin: 0; font-size: 28px; line-height: 1.15; letter-spacing: -.02em; }
  p { margin: 6px 0 0; color: var(--ink-2); }
  main { margin: 24px 0 32px; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 156px), 1fr)); gap: 24px 14px; }
  main a { min-width: 0; color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }
  main a:focus-visible { outline: 3px solid currentColor; outline-offset: 5px; border-radius: 12px; }
  .shot { display: block; position: relative; aspect-ratio: 390 / 640; overflow: hidden; border-radius: 14px; box-shadow: 0 0 0 1px var(--line); }
  iframe { position: absolute; left: 0; top: 0; width: 390px; height: 640px; border: 0; transform-origin: 0 0; transform: scale(var(--scale, .42)); pointer-events: none; }
  h2 { margin: 12px 0 0; font-size: 17px; line-height: 1.2; }
  h2 small { color: var(--ink-2); font-size: 13px; font-weight: 400; }
  main p { font-size: 13px; }
</style>
</head>
<body>
<h1>Component sets</h1>
<p>Tap a set to try every component in it.</p>
<main>
${sets.map((set) => `<a href="${set.name}.html"><span class="shot" inert><iframe src="${set.name}.html#preview" title="${title(set)}" loading="lazy" tabindex="-1"></iframe></span><h2>${title(set)} <small>${safe(set.version)}</small></h2><p>${count(set)} components. ${safe(set.look)}</p></a>`).join("\n")}
</main>
<p>${made}</p>
<script>
  const fit = new ResizeObserver((all) => { for (const { target, contentRect } of all) target.style.setProperty("--scale", contentRect.width / 390); });
  document.querySelectorAll(".shot").forEach((shot) => fit.observe(shot));
</script>
</body>
</html>
`;

mkdirSync(to, { recursive: true });
for (const set of sets) writeFileSync(join(to, `${set.name}.html`), setPage(set));
writeFileSync(join(to, "index.html"), firstPage());
console.log(`${to}: ${sets.map((set) => `${set.name} ${set.version}`).join(", ")}`);
