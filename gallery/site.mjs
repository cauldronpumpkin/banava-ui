// Makes the gallery website: a first page with every set, and a page per set with all of its components.
//   node gallery/site.mjs <folder>
// It reads sets/, so a new set appears by itself once its set.json says "complete".
// .github/workflows/gallery.yml runs this on every merge to main and publishes the folder.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../spec/parts.mjs";
import { makePack, setNames } from "../spec/pack.mjs";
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

/* A set's page: the scene, with a strip on top to change sets and colours. Under it, and at the
   end of the page, are a phone's clock and gesture line. Components already keep clear of --safe-top and
   --safe-bottom, so nothing in them has to know about it. */
const stripStyle = `<style>
  :root { --safe-top: 72px; --safe-bottom: 24px; }
  :root[data-preview] { --safe-top: 32px; }
  /* The phone's clock, battery and gesture line, as Android draws them over an app: black at 60% in light mode,
     white in dark mode. They follow the page's light and dark. Components keep clear of them as in a real app. */
  .bars { all: unset; position: fixed; z-index: 49; inset: 44px 0 0; pointer-events: none; color: rgb(0 0 0 / .6); font: 500 15px/28px Roboto, system-ui, sans-serif; }
  [data-preview] .bars { top: 2px; }
  .bars:not(:popover-open) { display: none; }
  :root[data-theme="dark"] .bars { color: #fff; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .bars { color: #fff; } }
  .bars div { display: flex; justify-content: space-between; align-items: center; height: 28px; padding: 0 22px 0 26px; }
  .bars svg { width: 26px; height: 13px; fill: currentColor; }
  .bars p { position: absolute; inset: auto 0 var(--under, 0px); height: 24px; margin: 0; padding-bottom: env(safe-area-inset-bottom, 0px); }
  .bars p::before { content: ""; position: absolute; top: 11px; left: calc(50% - 66px); width: 132px; height: 5px; border-radius: 3px; background: currentColor; }
  [data-preview] .sets { display: none; }
  .sets { position: fixed; z-index: 50; inset: 0 0 auto; height: 44px; box-sizing: border-box; display: flex; padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left); background: #111; border-bottom: 1px solid #333; font: 500 14px/1 system-ui, -apple-system, sans-serif; }
  .sets a { flex: none; display: grid; place-items: center; height: 43px; padding: 0 5px; color: #fff; text-decoration: none; -webkit-tap-highlight-color: transparent; }
  .sets a span { padding: 8px 11px; border-radius: 99px; }
  .sets a[aria-current] span { background: #fff; color: #111; }
  .sets a:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
  .sets > a { border-right: 1px solid #333; }
  .sets div { flex: 1; min-width: 0; display: flex; overflow-x: auto; scrollbar-width: none; }
  .sets div::-webkit-scrollbar { display: none; }
  .sets button { all: unset; flex: none; display: flex; align-items: center; gap: 8px; height: 43px; padding: 0 14px 0 13px; border-left: 1px solid #333; color: #fff; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .sets button:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
  .dots { flex: none; display: flex; }
  .dots i { width: 20px; height: 20px; box-sizing: border-box; border: 1.5px solid #fff; border-radius: 50%; }
  .dots i + i { margin-left: -7px; }
  /* The colours, in a strip along the bottom, so all of the set shows while they change. Components
     keep clear of --safe-bottom, so nothing covers anything. */
  .colours { all: unset; position: fixed; z-index: 50; inset: auto 0 0; box-sizing: border-box; padding: 5px max(6px, env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom, 0px)) max(6px, env(safe-area-inset-left)); background: #111; border-top: 1px solid #333; color: #fff; font: 500 15px/1 system-ui, -apple-system, sans-serif; }
  .colours:not(:popover-open), .colours [hidden] { display: none; }
  .colours > div { display: flex; align-items: center; gap: 6px; max-width: 1300px; margin: 0 auto; }
  .colours [role=group] { flex: 1; min-width: 0; display: flex; gap: 6px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; scroll-padding: 0 40px; }
  .colours [role=group]::-webkit-scrollbar { display: none; }
  .colours button, .colours label { all: unset; flex: none; box-sizing: border-box; display: flex; align-items: center; justify-content: center; gap: 7px; min-width: 44px; height: 44px; padding: 0 10px; border: 1.5px solid #4a4a4a; border-radius: 12px; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  .colours [aria-pressed=true], .colours [data-own] label { border-color: #fff; }
  .colours [aria-pressed=true]::after { content: "✓"; font-weight: 700; }
  .colours button:focus-visible, .colours label:focus-within { outline: 2px solid #fff; outline-offset: -4px; }
  .colours .bare, #to-own { padding: 0; }
  .colours .bare { border-color: transparent; }
  .colours svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .colours input { all: unset; flex: none; width: 24px; height: 24px; box-sizing: border-box; border: 1.5px solid #fff; border-radius: 50%; overflow: hidden; }
  .colours input::-webkit-color-swatch-wrapper { padding: 0; }
  .colours input::-webkit-color-swatch { border: 0; }
  .colours input::-moz-color-swatch { border: 0; }
  .colours p { margin: 4px 6px 8px; color: #c4c4c4; font-size: 14px; font-weight: 400; line-height: 1.25; text-align: center; }
</style>
`;
const sign = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const strip = (now) => `<nav class="sets" aria-label="Component sets"><a href="index.html"><span>All</span></a><div>${sets.map((set) => `<a href="${set.name}.html"${set === now ? ` aria-current="page"` : ""}><span>${title(set)}</span></a>`).join("")}</div><button type="button" id="show-colours" aria-controls="colours" aria-expanded="false"><span class="dots"><i style="background:var(--ui-primary)"></i><i style="background:var(--ui-accent)"></i></span>Colours</button></nav>
<div class="colours" id="colours" popover="manual" role="region" aria-label="Colours" data-ui-live>
<p id="changed" hidden>Shade adjusted so text stays readable</p>
<div id="ready"><div role="group" aria-label="Palettes"></div><button type="button" id="to-own" aria-label="Your own colours" title="Your own colours">${sign("M13 7l4 4M4 20l1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L8 19z")}</button><button type="button" class="bare" data-close aria-label="Close the colours">${sign("M6 6l12 12M18 6L6 18")}</button></div>
<div id="own" hidden><button type="button" class="bare" id="to-ready" aria-label="Back to the palettes">${sign("M15 5l-7 7 7 7")}</button><div role="group" aria-label="Your own colours"><label><input type="color" id="own-main">Main</label><label><input type="color" id="own-accent">Accent</label></div><button type="button" class="bare" data-close aria-label="Close the colours">${sign("M6 6l12 12M18 6L6 18")}</button></div>
</div>
<div class="bars" id="bars" popover="manual" aria-hidden="true" data-ui-live><div><span>9:41</span><svg viewBox="0 0 26 13"><rect width="23" height="13" rx="4"/><rect x="24" y="4" width="2" height="5" rx="1"/></svg></div><p></p></div>
`;
/** What the colour picker in a page works with: the set's palettes, and the function that makes more. */
const colours = (set) => {
  const { colours: own, palettes } = makePack(set.name);
  const code = readFileSync(join(root, "spec", "colour.mjs"), "utf8").replace(/^\/\/.*\n/gm, "").replaceAll("export const", "const");
  return `<style id="chosen"></style>
<script>
  const colours = (() => {
${code}
    return { own: ${JSON.stringify(own)}, palettes: ${JSON.stringify(palettes)}, coloursFrom, cssFor };
  })();
</script>
`;
};
// Before the components start: open in the colours and on the tab that were open in the other set, without a transition.
const before = `<script>
  const asked = new URLSearchParams(location.hash.slice(1));
  document.documentElement.toggleAttribute("data-preview", asked.has("preview"));
  /* Either a palette's name, or one or two colours of your own. The first palette is the set's own. */
  let picked = { palette: asked.get("palette"), main: asked.get("main"), accent: asked.get("accent") };
  const pick = (next) => {
    const hex = (text) => (/^#[0-9a-f]{6}$/i.test(text) ? text : undefined);
    const palette = colours.palettes.find((one) => one.name === next.palette);
    picked = palette ? { palette: palette.name } : hex(next.main) ? { main: next.main, accent: hex(next.accent) } : { palette: colours.palettes[0].name };
    const now = palette || (picked.main ? colours.coloursFrom(colours.own, picked.main, picked.accent) : colours.palettes[0]);
    document.getElementById("chosen").textContent = colours.cssFor(now);
    return now;
  };
  pick(picked);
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
  const panel = document.getElementById("colours"), opener = document.getElementById("show-colours");
  const ready = document.getElementById("ready"), palettes = ready.querySelector("[role=group]"), mine = document.getElementById("own"), [ownMain, ownAccent] = mine.querySelectorAll("input");
  /* The chosen palette in the middle of its row, as far as the row goes. */
  const inView = () => { const now = palettes.querySelector("[aria-pressed=true]"); if (now) palettes.scrollLeft = now.offsetLeft - palettes.offsetLeft - (palettes.clientWidth - now.offsetWidth) / 2; };
  const bars = document.getElementById("bars"), line = bars.querySelector("p");
  /* The gesture line stands above the strip of colours, and the components above both. */
  const room = () => {
    const under = panel.matches(":popover-open") ? panel.offsetHeight : 0;
    line.style.paddingBottom = under ? "0" : ""; /* the strip already keeps clear of the real one */
    document.documentElement.style.setProperty("--under", under + "px");
    document.documentElement.style.setProperty("--safe-bottom", under + line.offsetHeight + "px");
  };
  const explain = () => {
    const made = picked.main && colours.coloursFrom(colours.own, picked.main, picked.accent).light;
    document.getElementById("changed").hidden = mine.hidden || !made || (made["--ui-primary"] === picked.main && made["--ui-accent"] === (picked.accent || picked.main));
  };
  const showOwn = (yes) => { mine.hidden = !yes; ready.hidden = yes; explain(); if (!yes) inView(); };
  const showColours = (yes) => {
    if (yes === panel.matches(":popover-open")) return;
    panel.togglePopover(yes);
    opener.setAttribute("aria-expanded", yes);
    if (yes) showOwn(!!picked.main);
    room();
  };
  opener.addEventListener("click", () => {
    const yes = !panel.matches(":popover-open");
    showColours(yes);
    if (yes && !matchMedia("(prefers-reduced-motion: reduce)").matches) panel.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.75,.2,1)" });
  });
  panel.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) { showColours(false); opener.focus(); } });
  document.getElementById("to-own").addEventListener("click", () => { showOwn(true); document.getElementById("to-ready").focus({ preventScroll: true }); });
  document.getElementById("to-ready").addEventListener("click", () => { showOwn(false); document.getElementById("to-own").focus({ preventScroll: true }); });
  const sizes = new ResizeObserver(room);
  for (const el of [panel, line]) sizes.observe(el, { box: "border-box" });
  /* A sheet or menu that opens would lie over the strip and the clock. Put them on top again: the strip stays usable there. */
  bars.showPopover();
  document.addEventListener("toggle", (e) => {
    if (e.target === panel || e.target === bars || e.newState !== "open") return;
    bars.hidePopover(); bars.showPopover();
    if (panel.matches(":popover-open")) { panel.hidePopover(); panel.showPopover(); inView(); }
  }, true);
  const showPicked = (now) => {
    for (const button of palettes.children) button.setAttribute("aria-pressed", button.value === picked.palette);
    mine.toggleAttribute("data-own", !!picked.main);
    /* The colour as it was chosen; what the page makes of it shows in the strip. */
    ownMain.value = picked.main || now.light["--ui-primary"];
    ownAccent.value = picked.accent || picked.main || now.light["--ui-accent"];
    explain();
  };
  for (const one of colours.palettes) {
    const button = document.createElement("button");
    button.type = "button"; button.value = one.name;
    button.innerHTML = '<span class="dots"><i></i><i></i></span>';
    ["--ui-primary", "--ui-accent"].forEach((key, i) => { button.querySelectorAll("i")[i].style.background = one.light[key]; });
    button.append(one.name);
    button.addEventListener("click", () => showPicked(pick({ palette: one.name })));
    palettes.append(button);
  }
  let accentToo = !!picked.accent; /* Until an accent is chosen, it follows the main colour. */
  ownMain.addEventListener("input", () => showPicked(pick({ main: ownMain.value, accent: accentToo ? ownAccent.value : undefined })));
  ownAccent.addEventListener("input", () => { accentToo = true; showPicked(pick({ main: ownMain.value, accent: ownAccent.value })); });
  showPicked(pick(picked));
  if (asked.has("colours")) showColours(true);
  const list = document.querySelector(".sets div"), current = list.querySelector("[aria-current]");
  list.scrollLeft = current.offsetLeft - list.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  list.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    /* The open strip and a colour of your own go along to the next set. A palette belongs to its set. */
    if (link) link.hash = new URLSearchParams({ tab: document.getElementById("tabs").value, theme: document.getElementById("look").value, ...(panel.matches(":popover-open") && { colours: "open" }), ...(picked.main && { main: picked.main, ...(picked.accent && { accent: picked.accent }) }) });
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
  page = page.replace('initial-scale=1"', 'initial-scale=1, viewport-fit=cover"'); // so the page knows where the home bar is
  page = put(page, "</head>", stripStyle);
  page = put(page, "<body>\n", strip(set), "after");
  page = put(page, `<script>\n/* Banava UI kit: ${set.name} `, before);
  page = put(page, `<script>\n  const asked`, colours(set));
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
