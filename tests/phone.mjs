// What only shows under a finger and at a phone's own size: do words keep clear of each other and of the lines round them, does
// a panel hold still while the keyboard comes and goes, and does one tap send a form once?
//   node tests/phone.mjs            every complete set
//   node tests/phone.mjs etch       one set
//   node tests/phone.mjs etch --words   or --keyboard or --forms: only that part
// No desktop browser moves a page as an iPhone does for its keyboard. The test makes the view smaller and larger in the same
// steps, and lets dvh follow three frames late, as in a recording of a real phone; that is as near as it gets.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { joined } from "../spec/join.mjs";
import { makePack, setNames } from "../spec/pack.mjs";
import { root } from "../spec/parts.mjs";
import { quit, send } from "./chrome.mjs";

const args = process.argv.slice(2), parts = args.filter((one) => one.startsWith("--")), names = args.filter((one) => !one.startsWith("--"));
const sets = names.length ? names : setNames().filter((set) => JSON.parse(readFileSync(join(root, "sets", set, "set.json"), "utf8")).status === "complete");
const folder = mkdtempSync(join(tmpdir(), "phone-")), problems = [];

const open = async (set, body, script, others = []) => {
  const kit = joined(set, Object.keys(makePack(set).components).map((name) => others.find((one) => one.endsWith(`/${name}`)) || name)).replaceAll("</script", "<\\/script").replaceAll("100dvh", "var(--late-height,100vh)");
  const file = join(folder, `${set}-${Math.random().toString(36).slice(2)}.html`);
  writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><script>${kit}</script><style>:root{--safe-top:47px}body{margin:0}</style><body>${body}<script>${script}</script></body></html>`);
  const { targetId } = await send("Target.createTarget", { url: "about:blank", newWindow: true });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const say = (method, params) => send(method, params, sessionId);
  const run = async (expression) => { const r = await say("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`${set}: ${r.exceptionDetails.exception?.description || expression}`); return r.result.value; };
  const size = (width, height) => say("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });
  await say("Page.enable");
  await say("Emulation.setFocusEmulationEnabled", { enabled: true });
  await size(393, 852);
  await say("Page.navigate", { url: pathToFileURL(file).href });
  while (!await run("!!window.ready && document.readyState === 'complete' && document.fonts.ready.then(() => true)").catch(() => false)) await new Promise((done) => setTimeout(done, 40));
  /** A finger on the middle of something, or so far from its left edge, as the phone sends it. */
  const tap = async (what, left = 0) => {
    const [x, y] = await run(`(() => { const el = document.querySelector(${JSON.stringify(what)}); el.scrollIntoView({ block: "center", behavior: "instant" }); const r = el.getBoundingClientRect(); return [r.left + (${left} || r.width / 2), r.top + r.height / 2]; })()`);
    await say("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await say("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const enter = async () => { for (const type of ["keyDown", "keyUp"]) await say("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" && { text: "\r" }) }); };
  return { run, size, tap, enter, close: () => send("Target.closeTarget", { targetId }) };
};

/* ---- words ---- */
const WORDS = [["Today", "This week", "This month", "Custom"], ["All", "Unread"], ["Day", "Week", "Month"], ["Transactions", "Categories", "Budgets"], ["Notifications", "Appearance"], ["Day", "Week", "Month", "Year", "All"], ["Overview", "Statistics", "Achievements", "Settings"], ["One", "Two", "Three", "Four", "Five", "Six"]];
const PLACES = [["Home", "Reports"], ["Home", "Parties", "Reports"], ["Home", "Pop-ups", "Lists", "Reports"], ["Home", "Pop-ups", "Notifications", "Statistics", "Settings"]];
const TITLES = ["Reports", "Saved rides near Lisbon", "Notifications and appearance"];
const inPage = () => {
  const q = (what, from = document) => [...from.querySelectorAll(what)], soon = (ms) => new Promise((done) => setTimeout(done, ms)), frame = () => new Promise(requestAnimationFrame);
  const box = document.querySelector("main");
  /** Every word of a component where it stands, a little less high than its line. */
  const words = (el) => {
    const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node; (node = walk.nextNode());) {
      const host = node.parentElement;
      // A name that is there only for screen readers has no colour.
      if (!node.data.trim() || /, 0\)$/.test(getComputedStyle(host).color) || host.closest("script,style") || !host.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1) out.push({ text: node.data.trim(), host, x: r.left, to: r.right, y: r.top + r.height * .16, low: r.bottom - r.height * .16 });
    }
    return out;
  };
  /** Points along every line that is drawn in or round a component. */
  const lines = (el) => q("svg path", el).filter((path) => !path.closest("button") && /^(ring|art|line)$/.test(path.ownerSVGElement.dataset.ui) && path.checkVisibility({ opacityProperty: true }) && path.getAttribute("d")).flatMap((path) => {
    const to = path.getScreenCTM(), long = path.getTotalLength(), half = getComputedStyle(path).stroke === "none" ? 0 : parseFloat(getComputedStyle(path).strokeWidth) / 2, out = [];
    for (let at = 0; at <= long; at += 2) { const p = path.getPointAtLength(at).matrixTransform(to); out.push([p.x, p.y, half]); }
    return out;
  });
  const look = (el, what) => {
    const all = words(el), found = [], points = lines(el), view = el.getBoundingClientRect();
    for (const one of all) {
      const hit = points.find(([x, y, half]) => x > one.x - 1 - half && x < one.to + 1 + half && y > one.y - half && y < one.low + half);
      if (hit) found.push(`${what}: "${one.text}" meets the line`);
      const other = all.find((two) => two !== one && two.x < one.to - .5 && two.to > one.x + .5 && two.y < one.low && two.low > one.y);
      if (other && one.host !== other.host) found.push(`${what}: "${one.text}" lies on "${other.text}"`);
      const button = one.host.closest("button"), r = button?.getBoundingClientRect();
      if (r && (one.x < r.left - .5 || one.to > r.right + .5) && !/ellipsis/.test(getComputedStyle(one.host).textOverflow)) found.push(`${what}: "${one.text}" is wider than its part`);
      // Where a row scrolls, what is chosen has to be in view.
      if (button?.matches('[aria-checked="true"]') && (one.x < view.left - 1 || one.to > view.right + 1)) found.push(`${what}: "${one.text}" is chosen, and not in view`);
    }
    return [...new Set(found)];
  };
  const row = (tag, all, at, more = "") => `<${tag} value="${at}" ${more}>${all.map((word, i) => `<button value="${i}" ${tag === "ui-tab-bar" || more === "data-icons" ? 'data-icon="home"' : ""}>${word}</button>`).join("")}</${tag}>`;
  window.words = async (given, size) => {
    const { WORDS, PLACES, TITLES } = given, found = [], note = ` (${innerWidth} wide, text ${size}px)`;
    document.documentElement.style.setProperty("--ui-text", `${size}px`);
    const show = async (html) => { box.innerHTML = html; await frame(); await frame(); await document.fonts.ready; await soon(30); await frame(); await frame(); };
    await show(WORDS.flatMap((all) => all.map((_, at) => row("ui-segments", all, at))).join("<hr>"));
    q("ui-segments", box).forEach((el) => found.push(...look(el, `ui-segments with ${el.children.length > 2 ? q("button", el).map((b) => b.firstChild.data).join(", ") : ""}${note}`)));
    await show(PLACES[3].map((_, at) => row("ui-segments", PLACES[3], at, "data-icons")).join("<hr>"));
    q("ui-segments", box).forEach((el) => found.push(...look(el, `ui-segments with icons${note}`)));
    await show(PLACES.flatMap((all) => all.map((_, at) => row("ui-tab-bar", all, at, 'style="position:relative"'))).join("<hr>"));
    q("ui-tab-bar", box).forEach((el) => found.push(...look(el, `ui-tab-bar with ${q("button", el).length} places${note}`)));
    await show(["2027-05-23", "2027-05-26", "2027-05-29"].map((day) => `<ui-week value="${day}"></ui-week>`).join("<hr>"));
    q("ui-week", box).forEach((el) => found.push(...look(el, `ui-week${note}`)));
    for (const title of TITLES) for (const more of ["large", "back", 'back note="In all"']) { await show(`<ui-header label="${title}" ${more}><ui-icon-button icon="search" label="Search"></ui-icon-button></ui-header>`); found.push(...look(box.firstChild, `ui-header "${title}" ${more}${note}`)); }
    await show(`<ui-side-menu label="Rides" value="b"><button value="a" data-icon="home">Home</button><button value="b" data-icon="pin" data-badge="12">Everything we saved for winter</button><button value="c">Club</button></ui-side-menu>`);
    box.firstChild.show();
    await soon(500);
    found.push(...look(box.firstChild, `ui-side-menu${note}`));
    return found;
  };
  /** While the line goes from one part to another it has to pass words: it goes behind them, and they keep clear of it. */
  window.passing = async (given) => {
    const found = [];
    for (const [tag, all] of [["ui-segments", given.WORDS[2]], ["ui-tab-bar", given.PLACES[3]]]) {
      box.innerHTML = row(tag, all, 0, tag === "ui-tab-bar" ? 'style="position:relative"' : "");
      await soon(100);
      const el = box.firstChild, ring = el.querySelector('svg[data-ui="ring"]');
      if (!ring) continue;
      el.value = String(all.length - 1);
      await frame(); await frame(); await frame();
      const button = q("button", el)[1], order = (one) => parseInt(getComputedStyle(one).zIndex) || 0;
      if (order(button) <= order(ring)) found.push(`${tag}: the line passes over the words`);
      if (!/drop-shadow/.test(getComputedStyle(button).filter)) found.push(`${tag}: words keep no room round them while the line passes`);
      await soon(500);
      if (getComputedStyle(button).filter !== "none") found.push(`${tag}: still keeps that room after the line has passed`);
      found.push(...look(el, `${tag} after the line has moved`));
    }
    return found;
  };
  window.ready = true;
};

const wordsIn = async (set) => {
  const given = JSON.stringify({ WORDS, PLACES, TITLES }), all = new Set(), jobs = [320, 360, 393, 430].flatMap((wide) => [16, 21].map((size) => [wide, size]));
  await Promise.all(Array.from({ length: 4 }, async () => {
    const tab = await open(set, '<main style="padding:0 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px"></main>', `(${inPage})()`);
    for (let job; (job = jobs.shift());) { await tab.size(job[0], 852); (await tab.run(`words(${given},${job[1]})`)).forEach((one) => all.add(one)); }
    await tab.close();
  }));
  const tab = await open(set, '<main style="padding:0 16px"></main>', `(${inPage})()`);
  (await tab.run(`passing(${given})`)).forEach((one) => all.add(one));
  await tab.close();
  return all;
};

/* ---- keyboard ---- */
const TALL = 852, LOW = 485; // an iPhone's page without its keyboard and with it
const keyboardPage = () => {
  const frame = () => new Promise(requestAnimationFrame), input = () => [...document.querySelectorAll("input")].find(panel), el = () => panel(input());
  const panel = (one) => { while (one && getComputedStyle(one).position !== "fixed") one = one.parentElement; return one; };
  let log = null;
  const watch = () => { if (log && el()) { const r = el().getBoundingClientRect(), skirt = document.querySelector("[data-ui-skirt]"); log.push([r.top, innerHeight, r.height, skirt ? skirt.getBoundingClientRect().top : null, getComputedStyle(el(), "::backdrop").bottom, performance.now()]); } requestAnimationFrame(watch); };
  watch();
  let late = innerHeight;
  const root = document.documentElement;
  root.style.setProperty("--late-height", `${late}px`);
  addEventListener("resize", async () => { const now = innerHeight; await frame(); await frame(); await frame(); root.style.setProperty("--late-height", `${now}px`); });
  window.keys = {
    async open(html) { document.querySelector("main").innerHTML = html; await frame(); document.querySelector("[data-test]").show(); await new Promise((done) => setTimeout(done, 600)); },
    focus() { input().focus({ preventScroll: true }); },
    blur() { document.activeElement.blur(); },
    start() { log = []; }, stop() { const all = log; log = null; return all; },
    seen() { const at = document.activeElement.getBoundingClientRect(), r = el().getBoundingClientRect(); return at.top >= r.top + 40 && at.bottom <= Math.min(innerHeight, r.bottom); },
    wait: (ms) => new Promise((done) => setTimeout(done, ms)),
  };
  window.ready = true;
};
const field = (i) => `<ui-field label="Field ${i}"><input></ui-field>`;
const PANELS = {
  "a tall sheet": `<ui-sheet data-test label="Add">${Array.from({ length: 12 }, (_, i) => field(i)).join("")}</ui-sheet>`,
  "a short sheet": `<ui-sheet data-test label="Add">${field(1)}</ui-sheet>`,
  "a half open sheet": `<ui-sheet data-test label="Add" peek="45">${field(1)}${field(2)}</ui-sheet>`,
  "a long list to choose from": `<ui-select data-test label="Town"><select>${Array.from({ length: 30 }, (_, i) => `<option>Town ${i + 1}</option>`).join("")}</select></ui-select>`,
  "a question with a field": `<ui-dialog data-test label="Name this list?" note="You can change it later.">${field(1)}<button value="">Cancel</button><button value="save">Save</button></ui-dialog>`,
};
const keyboardIn = async (set) => {
  const all = new Set(), tab = await open(set, `<main></main><div style="height:3000px"></div>`, `(${keyboardPage})()`);
  for (const [name, html] of Object.entries(PANELS)) {
    await tab.size(393, TALL);
    await tab.run(`scrollTo(0,300);keys.wait(150).then(() => keys.open(${JSON.stringify(html)}))`);
    const steps = async (change) => { await tab.run("keys.start();keys.wait(100)"); await change(); await tab.run("keys.wait(600)"); return tab.run("keys.stop()"); };
    const before = await steps(async () => {}), first = before.at(-1)[0];
    await tab.run("keys.focus()");
    const up = await steps(() => tab.size(393, LOW));
    if (!await tab.run("keys.seen()")) all.add(`${name}: the field you write in is out of sight above the keyboard`);
    for (const [, tall, , skirt] of up) if (skirt === null || Math.abs(skirt - tall) > 1) { all.add(`${name}: nothing hides the page below the view while the keyboard is on its way`); break; }
    if (!/^-/.test(up.at(-1)[4])) all.add(`${name}: the dimming stops at the view's lower edge`);
    await tab.run("keys.blur()");
    const down = await steps(() => tab.size(393, TALL));
    for (const [way, log] of [["opens", up], ["closes", down]]) {
      const tops = log.map(([top]) => top), far = Math.abs(tops.at(-1) - tops[0]);
      // A slow computer leaves frames out; what moves in two of them may go twice as far.
      const leap = Math.max(...tops.slice(1).map((top, i) => Math.abs(top - tops[i]) / Math.max(1, (log[i + 1][5] - log[i][5]) / 17)));
      const back = Math.max(...tops) - Math.min(...tops) - far; // how far it goes beyond where it starts and ends
      if (/tall|long/.test(name) ? far + back > 1 : leap > Math.max(20, far * .45) || back > 1) all.add(`${name}: jumps ${Math.round(Math.max(leap, back))}px when the keyboard ${way}`);
    }
    if (Math.abs(down.at(-1)[0] - first) > 1) all.add(`${name}: doesn't come back to where it was`);
    await tab.run('(el => el.close ? el.close() : el.hide("app"))(document.querySelector("[data-test]"));keys.wait(900)');
    if (await tab.run('!!document.querySelector("[data-ui-skirt]")')) all.add(`${name}: leaves something behind in the page`);
  }
  await tab.close();
  return all;
};

/* ---- forms ---- */
const AREA = '<input name="name" value="Ana" required>', own = (button, id = "form") => `<ui-form id="${id}"><form>${AREA}${button}</form></ui-form>`;
const FORMS = {
  "a ui-button": [own('<ui-button type="submit">Save</ui-button>'), "#form ui-button"],
  "a plain button": [own("<button>Save</button>"), "#form form>button"],
  "the icon in a ui-button": [own('<ui-button type="submit" icon="check">Save</ui-button>'), "#form ui-button", "", 30],
  "a picture inside a plain button": [own('<button type="submit"><svg width="24" height="24"><circle cx="12" cy="12" r="9"></circle></svg> Save</button>'), "#form svg"],
  "a ui-button in a sheet": [`<ui-sheet id="sheet" label="Add">${own('<ui-button type="submit">Save</ui-button>')}</ui-sheet>`, "#form ui-button", "sheet"],
  "a ui-button in a form without ui-form": ['<form id="form"><input name="name" value="Ana" required><ui-button type="submit">Save</ui-button></form>', "#form ui-button"],
};
const formsIn = async (set) => {
  const all = new Set(), script = "window.sent=[];for(const type of ['send','missing','submit'])addEventListener(type,(e)=>{if(type==='submit')e.preventDefault();sent.push(type)},true);window.ready=true";
  const quiet = () => new Promise((done) => setTimeout(done, 350));
  const other = setNames().find((one) => one !== set && existsSync(join(root, "sets", one, "components", "button.js")));
  await Promise.all([[], [`${other}/button`], [`${other}/form`]].map(async (others) => {
    const tab = await open(set, "<main></main>", script, others), from = others.length ? ` (with ${others[0]})` : "";
    const fresh = async (html, sheet) => { await tab.run(`document.querySelector("main").innerHTML=${JSON.stringify(html)};${sheet ? "document.getElementById('sheet').show();" : ""}sent.length=0`); await new Promise((done) => setTimeout(done, sheet ? 800 : 120)); };
    const count = async (what, want) => { await quiet(); const sent = await tab.run("sent.join()"); if (sent !== want) all.add(`${what}${from}: gives "${sent}" for one tap, not "${want}"`); };
    for (const [name, [html, button, sheet, left]] of Object.entries(FORMS)) {
      await fresh(html, sheet);
      const ours = html.includes("<ui-form");
      await tab.tap(button, left);
      await count(name, ours ? "submit,send" : "submit");
      await fresh(html, sheet);
      await tab.run('document.querySelector("#form input").focus()');
      await tab.enter();
      await count(`Enter in the field, with ${name}`, ours ? "submit,send" : "submit");
      if (!ours) continue;
      await fresh(html.replace('value="Ana"', ""), sheet);
      await tab.tap(button, left);
      await count(`${name}, with nothing filled in`, "submit,missing");
    }
    await tab.close();
  }));
  return all;
};

let code = 1;
try {
  // One after the other, so that they don't take each other's time.
  for (const set of sets) {
    const jobs = { "--words": wordsIn, "--keyboard": keyboardIn, "--forms": formsIn };
    for (const name in jobs) if (!parts.length || parts.includes(name)) for (const one of await jobs[name](set)) problems.push(`${set}, ${one}`);
  }
  problems.sort().slice(0, 60).forEach((line) => console.log("  ✗ " + line));
  if (problems.length > 60) console.log(`  and ${problems.length - 60} more`);
  console.log(problems.length ? `${problems.length} problems at phone size` : `${sets.join(", ")}: ${parts.length ? `nothing wrong with ${parts.map((one) => one.slice(2)).join(" and ")}` : "words keep clear, panels hold still for the keyboard, and one tap sends once"}`);
  code = problems.length ? 1 : 0;
} catch (e) { console.error(e); } finally { await quit(); rmSync(folder, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(code);
