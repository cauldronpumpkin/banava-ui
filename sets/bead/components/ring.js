/* Banava UI, Bead set. <ui-ring> 2.1.0. How to use it: spec/notes/ring.md */
(() => {
  "use strict";
  /* core */
  // Shared by every component of every set. Edit spec/core.js, then run `node tests/check.mjs --stamp`.
  const doc = document;
  const root = doc.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /**
   * Puts a style sheet on the page once. It goes first in <head>, so an app can restyle a component's
   * own tag. What is inside a component gets ":not(#_)", which outweighs an app's rules for every
   * button or input.
   */
  const style = (name, text) => {
    if (doc.querySelector(`style[data-ui="${name}"]`)) return;
    const el = doc.createElement("style");
    el.dataset.ui = name;
    const [, tag] = /^\s*(ui-[a-z-]+)[^{]*\{/m.exec(text) || [];
    el.textContent = (tag ? `${text}\n${tag}[hidden]{display:none!important}` : text).replace(/(^|[\s,{}(])(ui-[a-z-]+(?:\[[^\]]*\]|:[a-z-]+(?:\([^)]*\))?)*)(?=\s*[>+]|\s+[\w:[.*])/g, "$1$2:not(#_)");
    (doc.head || root).prepend(el);
  };

  // Theme defaults, at zero weight: anything the app or a set's theme.css says wins. A kit brings its
  // set's own as KIT_THEME (spec/pack.mjs).
  const dark = "--ui-bg:#0e0e0d;--ui-surface:#1a1a19;--ui-raised:#242423;--ui-fill:rgb(255 255 255/.085);--ui-line:rgb(255 255 255/.1);--ui-ink:#f5f5f2;--ui-ink-2:#a3a39d;--ui-ink-3:#6b6b66;--ui-accent:#ff7040;--ui-on-accent:#1c0a03;--ui-good:#4cc38a;--ui-warn:#f0b03f;--ui-bad:#ff6a5e;--ui-shade:0 0 0;color-scheme:dark";
  style("theme", typeof KIT_THEME === "string" ? KIT_THEME : `
:where(:root){--ui-bg:#f1f1ef;--ui-surface:#fff;--ui-raised:#fff;--ui-fill:rgb(23 23 22/.06);--ui-line:rgb(23 23 22/.1);--ui-ink:#171716;--ui-ink-2:#686864;--ui-ink-3:#a2a29d;--ui-accent:#ff5b2e;--ui-on-accent:#1c0a03;--ui-good:#1b8556;--ui-warn:#a96a00;--ui-bad:#d0342b;--ui-shade:23 23 22;--ui-font:system-ui,-apple-system,"Segoe UI",sans-serif;--ui-text:16px;--ui-gap:16px;color-scheme:light}
@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${dark}}}
:where(:root[data-theme="dark"]){${dark}}`);
  // Main buttons and what is chosen: the text colour until a theme or the app says otherwise.
  style("primary", ":where(:root){--ui-primary:var(--ui-ink);--ui-on-primary:var(--ui-bg)}");
  // The page itself, so an app that forgets still matches. Any rule of its own for body wins.
  style("page", ":where(body){margin:0;background:var(--ui-bg);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font)}");

  // Android draws its clock, battery and gesture line over the app: dark in light mode, light in dark mode. So
  // the page keeps a strip of its own colour behind each, and whatever scrolls goes under it. --safe-top and
  // --safe-bottom are Banava's; without them there is nothing to cover.
  style("bars", `:where(:root)::before,:where(:root)::after{content:"";position:fixed;z-index:29;inset:0 0 auto;height:var(--safe-top,0px);background:var(--ui-bg);pointer-events:none}
:where(:root)::after{inset:auto 0 0;height:var(--safe-bottom,env(safe-area-inset-bottom,0px))}`);
  /** What lies over the page behind a sheet or a dialog. In light mode it is a light one, or the phone's dark clock would be lost on it. (Written out: ::backdrop reads no variables before Chrome 122.) */
  const LIGHT_VEIL = "rgb(204 205 207/.86)";
  const veil = (what, dark) => `${what}::backdrop{background:${LIGHT_VEIL}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) ${what}::backdrop{background:${dark}}}:root[data-theme="dark"] ${what}::backdrop{background:${dark}}`;
  /** How much of the screen the phone's bars take, in pixels: what a menu placed by code keeps clear of. */
  const bar = (side) => parseFloat(getComputedStyle(root).getPropertyValue(`--safe-${side}`)) || 0;

  const mender = new MutationObserver((list) => new Set(list.map((change) => change.target)).forEach((el) => el.mend()));

  class UI extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      const go = () => {
        if (this._ready || !this.isConnected) return;
        // Without the app's own input there is nothing to show yet. It may be on its way; if not, say what is missing.
        const { needs } = this.constructor;
        if (needs && ![...this.children].some((el) => el.matches(needs))) {
          mender.observe(this, { childList: true });
          setTimeout(() => { if (!this._ready && this.isConnected) console.error(`<${this.localName}> needs its own <${needs.replace(",", "> or <")}> inside`); });
          return;
        }
        // A property the app set before the browser knew the tag would hide the component's own: set it again.
        for (const key of Object.keys(this)) if (key in Object.getPrototypeOf(this)) { const value = this[key]; delete this[key]; this[key] = value; }
        this._ready = true;
        // A copy (cloneNode, innerHTML +=) brings the parts its original drew; this one draws its own.
        for (const el of [...this.children]) if (el.dataset.ui) { if (el.hasAttribute("data-ui-holds")) el.before(...el.children); el.remove(); }
        this.build?.();
        const all = [...this.children], mine = (el) => el.dataset.ui, first = all.findIndex((el) => !mine(el));
        this._parts = [first < 0 ? all : all.slice(0, first), first < 0 ? [] : all.slice(first).filter(mine)];
        if (all.some(mine)) mender.observe(this, { childList: true });
        this.draw?.();
      };
      // The children may not be parsed yet when the script sits in <head>.
      let node = this;
      while (node && !node.nextSibling) node = node.parentNode;
      if (node || doc.readyState !== "loading") go();
      else doc.addEventListener("DOMContentLoaded", go, { once: true });
    }
    attributeChangedCallback(name, was, now) {
      if (this._ready && was !== now) this.draw?.(name);
    }
    /** innerHTML throws the component's own parts out with the rest. They come back before the next frame. */
    mend() {
      if (!this._ready) return this.connectedCallback();
      const [ahead, after] = this._parts;
      if ([...ahead, ...after].every((el) => el.parentNode === this)) {
        if (this.constructor.needs) { this.mended?.(); this.draw?.(); } // The app may have swapped its input.
        return;
      }
      this.prepend(...ahead);
      this.append(...after);
      this.mended?.();
      this.draw?.();
    }
    /** A part the component draws itself. Parts carry data-ui, so an app's own children stay apart. */
    part(tag, name, attrs = {}) {
      const el = doc.createElement(tag);
      el.dataset.ui = name;
      if (tag === "button") el.type = "button";
      for (const key in attrs) el.setAttribute(key, attrs[key]);
      return el;
    }
    num(name, or) {
      const value = parseFloat(this.getAttribute(name));
      return Number.isFinite(value) ? value : or;
    }
    flag(name, on) { this.toggleAttribute(name, !!on); }
    /** open and close stay on the element, as with the browser's own dialog; the others bubble. */
    tell(type, detail) { this.dispatchEvent(new CustomEvent(type, { bubbles: !/^(open|close)$/.test(type), detail })); }
  }

  /** Attributes that are also properties, so app code can write el.value = "week". */
  const reflect = (Class, texts = [], flags = []) => {
    for (const name of texts) Object.defineProperty(Class.prototype, name, {
      get() { return this.getAttribute(name) ?? ""; },
      set(value) { this.setAttribute(name, value); },
      configurable: true,
    });
    for (const name of flags) Object.defineProperty(Class.prototype, name, {
      get() { return this.hasAttribute(name); },
      set(value) { this.flag(name, value); },
      configurable: true,
    });
  };

  /** One page, one set per tag: the first file wins, and a second one says so. */
  const define = (tag, Class) => {
    if (customElements.get(tag)) console.warn(`<${tag}> is already on this page; load one set's ${tag} only`);
    else customElements.define(tag, Class);
  };

  // What opens over the page (sheets, dialogs, menus) shares one stack, whichever set drew it: one
  // Back entry each, the page behind can't be reached, and focus goes back where it was.
  const stack = (window.__uiLayers ||= { open: [], backs: 0, waiting: [] });
  if (!stack.ready) {
    stack.ready = true;
    addEventListener("popstate", (e) => {
      if (stack.backs) {
        e.stopImmediatePropagation();
        if (!--stack.backs) stack.waiting.splice(0).forEach((push) => push());
      } else if (stack.open.length) {
        e.stopImmediatePropagation();
        stack.open.at(-1).dismiss("back");
      }
    });
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && stack.open.length) { e.preventDefault(); stack.open.at(-1).dismiss("escape"); }
    });
    // A finger can't reach what is inert behind a layer; a test's click() can, and mustn't close it.
    // What was on top when the tap began: a tap that closes it, such as Done, isn't also outside the one below.
    addEventListener("click", (e) => { e.__uiTop = stack.open.at(-1); }, true);
    addEventListener("click", (e) => {
      const top = stack.open.at(-1);
      if (top?.host && top === e.__uiTop && e.timeStamp > top.since && !e.composedPath().includes(top.host) && !e.target.closest?.("[data-ui-live],[inert]")) top.dismiss("outside");
    });
  }
  /** Adds one step for Back. Returns a function that takes it out; pass true when Back did it already. */
  const step = (dismiss, host = null) => {
    const me = { host, dismiss, since: performance.now(), pushed: false };
    const push = () => {
      if (!stack.open.includes(me)) return;
      try { history.pushState({ ...history.state, ui: stack.open.length }, ""); me.pushed = true; } catch { /* no history here */ }
    };
    stack.open.push(me);
    if (stack.backs) stack.waiting.push(push); else push();
    return (byBack) => {
      const at = stack.open.indexOf(me);
      if (at < 0) return false;
      stack.open.splice(at, 1);
      if (me.pushed && !byBack) { stack.backs++; history.back(); }
      return true;
    };
  };
  // Focus goes back where it was. Not to a date or time input on a touch screen: iOS opens its own picker on
  // focus, even over a read-only one. A ui-date takes the focus itself; a finger never tabs to it, so no ring.
  const giveBack = (before) => {
    if (!before?.isConnected) return;
    let to = before;
    if (before.matches?.('input:is([type="date"],[type="time"],[type="datetime-local"],[type="month"],[type="week"])') && matchMedia("(pointer:coarse)").matches) {
      to = before.closest("ui-date");
      if (!to) return;
      style("back", "ui-date[tabindex]:focus{outline:none}");
      to.tabIndex = -1;
    }
    to.focus?.({ preventScroll: true });
  };
  /** Opens a layer over the page: a step for Back, and nothing behind it can be reached until it ends. */
  const layer = (host, dismiss) => {
    const before = doc.activeElement;
    const covered = [], lifted = [], mine = { open: true };
    // Something live inside, such as a toast, keeps its box reachable; only what is around it is shut off.
    const cover = (el) => {
      if (el.inert || el.matches("script,style,link,[data-ui-live]")) return;
      if (el.querySelector("[data-ui-live]")) return [...el.children].forEach(cover);
      el.inert = true;
      el.__uiBy = mine;
      covered.push(el);
    };
    for (let node = host; node && node !== doc.body && node.parentNode; node = node.parentNode) {
      // A layer below may have shut off what now opens: a panel kept in the page since it last closed, or a
      // dialog inside the page. It is let go while this layer is up.
      if (node.inert && node.__uiBy?.open) { node.inert = false; lifted.push([node, node.__uiBy]); }
      for (const other of node.parentNode.children) if (other !== node) cover(other);
    }
    const end = step(dismiss, host);
    let shade = null;
    if (!host.showPopover && /dialog$/.test(host.getAttribute("role"))) { // Before Chrome 114 there is no ::backdrop to shade the page.
      shade = doc.createElement("div");
      shade.style.cssText = `position:fixed;inset:0;z-index:${(getComputedStyle(host).zIndex | 0) - 1};background:${/dark/.test(getComputedStyle(root).colorScheme) ? "rgb(0 0 0/.5)" : LIGHT_VEIL}`;
      doc.body.append(shade);
    }
    return (byBack) => {
      if (!end(byBack)) return;
      shade?.remove();
      mine.open = false;
      covered.forEach((el) => { if (el.__uiBy === mine) el.inert = false; });
      lifted.forEach(([el, by]) => { if (by.open) { el.inert = true; el.__uiBy = by; } }); // still behind what shut it off
      giveBack(before);
    };
  };
  /* end core */
  /* motion */
  // Bead's surfaces and motion. White cards with large corners, a thin edge and hardly a shadow lie on a pale page. Amounts
  // are strings and columns of beads that can be counted (parts/beads.js). What is chosen is a dark bead in one flat
  // colour (light, at night), and it glides: it starts slowly, ends slowly and never
  // bounces. Live things and data take the accent.
  // Everything is solid: no gradient on a face and no bright line along an edge, because the owner found that too glassy.
  // --bead-page is what a component lies on, --bead-top a piece on it and --bead-sh its shadow: white and lifted on the
  // page (a card has the softer --bead-soft), a flat grey in a card. --bead-slot is a groove, --bead-rest beads that aren't chosen (3 to 1 on what they lie on, for weak eyes), --bead-key the bead,
  // --bead-pill the white one that glides in a groove in a card.
  // --bead-live, -strong, -quiet, -edge, -good, -warn and -bad are the theme's own colours, kept dark (at night: light)
  // enough to be read on all of these. (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { live: ["--ui-accent", ".5", ".74"], strong: ["--ui-primary", ".46", ".82"], quiet: ["--ui-ink-2", ".48", ".76"], edge: ["--ui-ink-3", ".61", ".62"], good: ["--ui-good", ".44", ".81"], warn: ["--ui-warn", ".45", ".82"], bad: ["--ui-bad", ".48", ".78"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--bead-${name}:${how(...from)}`).join(";");
  const FLAT = "0 0 0 0 transparent,0 0 0 0 transparent";
  style("bead", `
@property --bead-x{syntax:"<number>";inherits:true;initial-value:0}
:where(:root){--bead-dim:50%;--bead-ease:cubic-bezier(.2,.7,.2,1);--bead-glide:cubic-bezier(.37,0,.63,1);--bead-soft:0 0 0 1px rgb(var(--ui-shade)/.05),0 1px 2px rgb(var(--ui-shade)/.06),0 14px 26px -18px rgb(var(--ui-shade)/.28);--bead-high:0 14px 40px -14px rgb(var(--ui-shade)/.2),0 2px 8px rgb(var(--ui-shade)/.1);--bead-ksh:0 0 0 0 transparent;--bead-pill:var(--ui-surface);--bead-page:var(--ui-bg);--bead-top:var(--ui-surface);--bead-sh:0 0 0 1px rgb(var(--ui-shade)/.05),0 1px 3px rgb(var(--ui-shade)/.08);--bead-key:var(--ui-primary);--bead-fill:color-mix(in srgb,var(--ui-ink) 8%,var(--ui-surface));${read((from) => `var(${from})`)}}
${nights("--bead-dim:44%;--bead-soft:0 0 0 1px rgb(255 255 255/.045);--bead-sh:0 0 0 1px rgb(255 255 255/.045);--bead-high:0 0 0 1px var(--ui-line),0 22px 48px -10px #000;--bead-pill:color-mix(in srgb,var(--ui-ink) 27%,var(--ui-surface))")}
@supports (color:oklab(from red l a b)){:where(:root){${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`))}}
:where(ui-card){--bead-page:var(--ui-surface);--bead-top:var(--bead-fill);--bead-sh:${FLAT}}
:where(ui-sheet,ui-dialog,[data-bead-panel]){--bead-page:var(--ui-raised);--bead-top:var(--bead-fill);--bead-sh:${FLAT}}
:where(ui-card,ui-sheet,ui-dialog,[data-bead-panel]) :where(ui-card){--bead-page:var(--bead-fill);--bead-top:var(--ui-surface)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-bead-panel]){--bead-slot:color-mix(in srgb,var(--ui-ink) 8%,var(--bead-page));--bead-rest:color-mix(in srgb,var(--ui-ink) var(--bead-dim),var(--bead-page))}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes bead-breathe{50%{opacity:.4}}
@keyframes bead-grow{0%{scale:.3;opacity:0}}
[data-bead-count]{display:inline-block;position:relative;-webkit-text-fill-color:transparent}
[data-bead-count]::after{content:attr(data-bead-count);position:absolute;inset:0;white-space:nowrap;-webkit-text-fill-color:currentColor}`);
  const EASE = "cubic-bezier(.2,.7,.2,1)", GLIDE = "cubic-bezier(.37,0,.63,1)";
  /** Where a finger last came down and on what, so that what it calls up can grow out of that. */
  const finger = { x: 0, y: 0, time: -1e4, box: null };
  addEventListener("pointerdown", (e) => Object.assign(finger, { x: e.clientX, y: e.clientY, time: performance.now(), box: e.target.closest?.('button,[role="button"],ui-select,ui-date,ui-row,ui-chip')?.getBoundingClientRect() }), { capture: true, passive: true });
  const fresh = () => performance.now() - finger.time < 900;
  /** Sends the bead to one of several equal places. The words there read --bead-x too, so each letter turns as the bead's edge passes it. */
  const glide = (el, all, at, jump = el._bead === undefined) => {
    el._bead = at;
    all.forEach((one, i) => one.style.setProperty("--_i", i));
    if (jump) el.style.transition = "none";
    el.style.setProperty("--_wide", 1 / all.length);
    el.style.setProperty("--bead-x", at);
    if (jump) { getComputedStyle(el).getPropertyValue("--bead-x"); requestAnimationFrame(() => { el.style.transition = ""; }); }
  };
  /** Puts a piece in its place. The first time it is simply there; after that it glides over from where it is. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a surface holds comes just after it, one thing after the other. It can be tapped meanwhile. */
  const follow = (things, { by = 12, wait = 60, apart = 19, time = 280 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
  /* end motion */
  /* beads */
  // Counted beads: how much one bead stands for, and how large it is, so that an amount can be counted and still fits.
  /** Numbers that are easy to count in: 1, 2, 5, 10, 20, 25, 50 and so on. Whole amounts never get parts of one. */
  const beadSteps = function* (from) { for (let k = Math.floor(Math.log10(from) + 1e-9); k < 16; k++) for (const m of k > 0 ? [1, 2, 2.5, 5] : [1, 2, 5]) yield Number((m * 10 ** k).toPrecision(3)); };
  /** The smallest such number with which `top` takes at most `most` beads. */
  const beadUnit = (top, most, whole = true) => { for (const per of beadSteps(whole ? 1 : 10 ** Math.floor(Math.log10(top / most) - 1))) if (top / per <= most + 1e-9) return per; return top; };
  /** What a bead stands for, in words: a bead and "= 50 steps". Nothing where there is nothing to say. */
  const beadKey = (per, unit, tight = "") => per === 1 && !unit ? "" : `= ${per.toLocaleString()}${tight}${unit ? ` ${per === 1 ? unit.replace(/^([a-z]{2,}[^s\W])s$/, "$1") : unit}` : ""}`;
  // A row of beads as a mask. "round" makes them fit, so none is ever cut at the end.
  const STRING = (size, high = size) => `-webkit-mask:radial-gradient(circle closest-side,#000 calc(80% - .5px),#0000 80%) 0 50%/${size}px ${high}px round no-repeat;mask:radial-gradient(circle closest-side,#000 calc(80% - .5px),#0000 80%) 0 50%/${size}px ${high}px round no-repeat`;
  /** A ring of beads as a mask, in a picture of 200 by 200: [radius, how many] for each ring. */
  const beadRing = (...rings) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${rings.map(([r, n, size = 4.7]) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * Math.PI; return `<circle cx="${(100 + r * Math.sin(a)).toFixed(1)}" cy="${(100 - r * Math.cos(a)).toFixed(1)}" r="${size}"/>`; }).join("")).join("")}</svg>`)}") center/100% no-repeat`;
  /* end beads */
  /* roll */
  /** Writes a figure. A number counts to its new value; the element has the new one at once, for whoever reads it, and shows the count over it. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    cancelAnimationFrame(el._count);
    delete el.dataset.beadCount;
    el.style.minWidth = "";
    if (!was || calm.matches || !el.animate) return;
    const NUMBER = /\d[\d.,\s\u00a0\u202f]*\d|\d/, a = NUMBER.exec(was), b = NUMBER.exec(text), of = (m) => Number(m[0].replace(/[\s\u00a0\u202f]/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));
    const same = a && b && was.replace(a[0], "") === text.replace(b[0], "");
    if (!same || !(Math.abs(of(a) - of(b)) > 1)) {
      el.style.display = "inline-block";
      el.animate([{ transform: `translateY(${up ? 32 : -32}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 200, easing: EASE });
      return;
    }
    const from = of(a), to = of(b), places = (/[.,](\d{1,2})$/.exec(b[0]) || ["", ""])[1].length, start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 620);
      if (k >= 1) { delete el.dataset.beadCount; el.style.minWidth = ""; return; }
      const shown = el.dataset.beadCount = text.replace(b[0], (from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places }));
      el.style.minWidth = `${shown.length * .98}ch`; // what stands beside it keeps clear of a longer count
      el._count = requestAnimationFrame(step);
    };
    step(start);
  };
  /* end roll */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const GIVE = "transition:scale .213s var(--bead-ease),box-shadow .133s,color .107s", SHOWN = "outline:3px solid var(--bead-live);outline-offset:3px";
  const look = {
    ac: "var(--bead-live)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--bead-edge)", line: "var(--ui-line)", quiet: "var(--bead-quiet)",
    slot: "var(--bead-slot)", well: "var(--bead-top)", page: "var(--bead-page)", mid: "var(--bead-edge)", good: "var(--bead-good)", warn: "var(--bead-warn)", bad: "var(--bead-bad)",
    ease: "var(--bead-ease)", time: ".5s", round: "20px", small: "14px", strong: 650, plain: 500,
    title: (px) => `font:560 ${px}px/1.14 var(--ui-display,var(--ui-font));letter-spacing:-.016em`,
    figure: (px) => `font:600 ${px}px/1 var(--ui-font);letter-spacing:-.022em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a plain piece; chosen, it is the dark bead. */
    key: (s, on) => `${s}{border-radius:20px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}${on}{background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary)}${s}:active{scale:.95;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:28px;background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary);font-weight:600;${GIVE}}${s}:active{scale:.965;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** A small control beside other things: a round piece. */
    knob: (s) => `${s}{border-radius:22px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}:active{scale:.92;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:22px;color:inherit;${GIVE}}${s}:active{scale:.85;transition-duration:.053s}${s}:focus-visible{outline:3px solid var(--bead-live);outline-offset:-2px}`,
    /** The frame of something you write in: white on the page, grey in a card. While you write, a line of the accent goes round it. */
    box: (s, busy, wrong) => `${s}{border-radius:20px;background:var(--bead-top);box-shadow:inset 0 0 0 0 var(--bead-live),var(--bead-sh);transition:box-shadow .16s var(--bead-ease)}${busy}{box-shadow:inset 0 0 0 2px var(--bead-live),var(--bead-sh)}${wrong}{box-shadow:inset 0 0 0 2px var(--bead-bad),var(--bead-sh)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:26px;background:var(--bead-top);box-shadow:var(--bead-sh)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:22px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:var(--bead-high)}`,
    /** Something new comes in: it grows a little as it rises. */
    arrive: (el, time = 280, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(14px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 17, thick: 23,
  };
  /* end look */
  /* more-ring */
  // Two or three goals as rings, one inside the other: values="80,45,9", with what they are called beside them.
  const ringsStyle = `
ui-ring[values]{display:inline-flex;align-items:center;gap:20px;width:auto;max-width:100%;aspect-ratio:auto;container-type:normal;text-align:left}
ui-ring[values]>:not([data-ui="rings"],[data-ui="names"]){display:none}
ui-ring>svg[data-ui="rings"]{position:static;flex:0 1 auto;width:var(--_wide,156px);height:auto;min-width:0;rotate:none;overflow:visible}
ui-ring>svg[data-ui="rings"] path{fill:none;opacity:1;scale:none;stroke:${look.slot};stroke-width:${look.band > 12 ? 17 : 12};stroke-dasharray:none;stroke-dashoffset:0;stroke-linejoin:round;stroke-linecap:butt}
ui-ring>svg[data-ui="rings"] path[data-part="done"]{stroke:var(--_tone);stroke-dasharray:100 200;stroke-dashoffset:var(--_left,100);transition:stroke-dashoffset .534s ${look.ease}}
ui-ring>svg[data-ui="rings"] path[data-none]{opacity:0}
ui-ring>[data-ui="names"]{display:grid;gap:10px;min-width:0;font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.25}
ui-ring [data-ui="names"]>span{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:9px;align-items:center}
ui-ring [data-ui="names"]>span::before{content:"";width:13px;height:13px;border-radius:${look.small === "3px" ? "0" : "4px"};background:var(--_tone);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 45%,transparent)}
ui-ring [data-ui="names"] b{font-size:calc(var(--ui-text)*1.0625);font-weight:${look.strong}}
ui-ring [data-ui="names"] small{grid-column:2;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){ui-ring>svg[data-ui="rings"] path{transition:none!important}}`;
  const drawRings = (el, band) => {
    if (!el.hasAttribute("values")) { el._rings?.remove(); el._names?.remove(); return false; }
    const list = (name) => (el.getAttribute(name) || "").split(",").map((one) => one.trim()), values = list("values").map((one) => parseFloat(one) || 0).slice(0, 3), maxes = list("maxes").map(parseFloat), names = list("names"), key = values.length;
    if (el._rings?.childElementCount !== key * 2 || !el._rings.isConnected) {
      el._rings?.remove(); el._names?.remove();
      // A ring of the set, made smaller for each one inside.
      const path = (i) => { const small = 1 - i * .25, last = look.corners || 96; return `M${Array.from({ length: last }, (_, n) => look.ring(n / last).map((v) => (100 + (v - 100) * small).toFixed(2)).join(" ")).join("L")}Z`; };
      el.insertAdjacentHTML("afterbegin", `<svg data-ui="rings" viewBox="${band ? "0 0 200 104" : "0 0 200 200"}" aria-hidden="true">${values.map((_, i) => `<path ${band ? "" : `d="${path(i)}" `}data-part="way"/><path ${band ? "" : `d="${path(i)}" pathLength="100" `}data-part="done"/>`).join("")}</svg>`);
      el._rings = el.firstElementChild;
      el._names = el.part("span", "names");
      el._names.append(...values.map(() => { const one = doc.createElement("span"); one.append(doc.createElement("b"), doc.createElement("small")); return one; }));
      el.append(el._names);
      el._rings.getBoundingClientRect(); // They start empty, then fill.
    }
    const words = values.map((value, i) => {
      const max = maxes[i] || 100, share = !maxes[i], part = Math.min(1, Math.max(0, value / max)), tone = `color-mix(in oklab,${look.ac} ${[100, 64, 36][i]}%,${look.page})`, [way, done] = [el._rings.children[i * 2], el._rings.children[i * 2 + 1]], name = el._names.children[i];
      done.style.setProperty("--_tone", tone);
      name.style.setProperty("--_tone", tone);
      if (band) band(way, done, i, part);
      else { done.style.setProperty("--_left", 100 - part * 100); done.toggleAttribute("data-none", !part); }
      name.firstChild.textContent = names[i] || "";
      name.lastChild.textContent = share ? `${value.toLocaleString()}%` : `${value.toLocaleString()} of ${max.toLocaleString()}`;
      return `${names[i] || ""} ${name.lastChild.textContent}`.trim();
    });
    el.setAttribute("aria-label", `${el.label ? `${el.label}: ` : ""}${words.join(", ")}`);
    return true;
  };
  /* end more-ring */
  /* component */

  // A ring of beads that can be counted: one for each step to the goal where that is few enough, or for 5, 10, 50 of them. The
  // next one is larger and live. The first time the beads lie in a heap, which opens out into the ring.
  style("bead-ring", `
ui-ring{position:relative;display:inline-grid;place-items:center;width:156px;aspect-ratio:1;color:var(--ui-ink);font:500 15px/1.2 var(--ui-font);text-align:center;container-type:inline-size}
ui-ring>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
ui-ring>[data-ui="art"] circle{fill:var(--ui-primary);fill-opacity:0;stroke:var(--bead-rest);stroke-width:.75;transition:fill-opacity .133s,stroke-opacity .133s,fill .16s;transition-delay:calc(var(--_k,0)*6ms)}
ui-ring>[data-ui="art"] circle[data-full]{fill-opacity:1;stroke-opacity:0}
ui-ring>[data-ui="art"]>g{transform-origin:50px 50px;rotate:var(--_turn,0deg);transition:rotate .467s var(--bead-glide),opacity .133s .133s}
ui-ring>[data-ui="art"]>g>circle{fill:var(--bead-live);fill-opacity:1;stroke:var(--bead-page);stroke-width:1.2;paint-order:stroke;transition:none}
ui-ring:is([data-none],[data-done])>[data-ui="art"]>g{opacity:0}
ui-ring[data-done]>[data-ui="art"]>circle{fill:var(--bead-live)}
ui-ring>[data-ui="text"]{position:relative;display:grid;justify-items:center;gap:3px;max-width:70%}
ui-ring [data-ui="value"]{font:600 calc(var(--_size,27)*1cqw)/1 var(--ui-font);letter-spacing:-.014em;font-variant-numeric:proportional-nums;white-space:nowrap}
ui-ring [data-ui="note"]{max-width:100%;color:var(--bead-quiet);font-size:max(14px,7.4cqw);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-ring [data-ui="note"]:empty{display:none}
ui-ring>[data-ui="text"]>[data-ui="key"]{display:none;align-items:center;gap:5px;margin-top:5px;color:var(--bead-quiet);font-size:14px;white-space:nowrap}
ui-ring [data-ui="key"]::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ui-primary)}
@container (max-width:118px){ui-ring [data-ui="note"]{display:none}}
@container (min-width:150px){ui-ring>[data-ui="text"]>[data-ui="key"]:not(:empty){display:flex}}
${ringsStyle}
ui-ring>svg[data-ui="rings"]{-webkit-mask:${beadRing([88, 44, 4.9], [66, 33, 4.9], [44, 22, 4.9])};mask:${beadRing([88, 44, 4.9], [66, 33, 4.9], [44, 22, 4.9])}}
ui-ring>svg[data-ui="rings"] path{stroke:color-mix(in srgb,var(--ui-ink) 20%,var(--bead-page));stroke-width:12}
ui-ring [data-ui="names"]>span::before{border-radius:50%;box-shadow:none}
@media (prefers-reduced-motion:reduce){ui-ring>[data-ui="art"] *{transition:none!important}}`);

  const TURN = (n, i) => (i / n * 2 - .5) * Math.PI;

  class Ring extends UI {
    static observedAttributes = ["label", "value", "max", "unit", "values", "maxes", "names"];
    build() {
      this.setAttribute("role", "img");
      const text = this.part("span", "text", { "aria-hidden": "true" });
      this.insertAdjacentHTML("afterbegin", '<svg data-ui="art" viewBox="0 0 100 100" aria-hidden="true"></svg>');
      this.picture = this.firstElementChild;
      this.figure = this.part("span", "value");
      this.words = this.part("span", "note");
      this.key = this.part("span", "key");
      text.append(this.figure, this.words, this.key);
      this.append(text);
    }
    get value() { return this.num("value", 0); }
    set value(value) { this.setAttribute("value", value); }
    /** Two or three goals in one picture. */
    get values() { return (this.getAttribute("values") || "").split(",").map(parseFloat).filter((one) => one >= 0); }
    set values(list) { this.setAttribute("values", [].concat(list).join(",")); }
    /** How many beads: a round number of steps each, so that the goal is a whole number of them. */
    split(max, share) {
      if (share) return { per: max / 40, n: 40 };
      if (Number.isInteger(max) && max <= 48) { const parts = max < 8 ? Math.ceil(16 / max) : 1; return { per: 1 / parts, n: max * parts, exact: parts === 1 }; }
      for (const per of beadSteps(Number.isInteger(max) ? 1 : .1)) { const n = max / per; if (n < 12) break; if (n <= 50 && Math.abs(n - Math.round(n)) < 1e-6) return { per, n: Math.round(n), exact: true }; }
      return { per: max / 40, n: 40 };
    }
    /** Lays the beads down. */
    beads(n) {
      const size = Math.min(99 / n, n > 14 ? 5.2 : 6.4), lead = Math.min(size * 1.5, size + 2.6), R = 49.5 - lead, f = (v) => v.toFixed(2);
      this._n = n;
      this.picture.innerHTML = `${Array.from({ length: n }, (_, i) => `<circle cx="${f(50 + R * Math.cos(TURN(n, i)))}" cy="${f(50 + R * Math.sin(TURN(n, i)))}" r="${f(size)}"/>`).join("")}<g><circle cx="50" cy="${f(50 - R)}" r="${f(lead)}"/></g>`;
      if (calm.matches || !this.picture.animate) return;
      // The heap: three side by side. Sorted by height, so no bead crosses another on its way.
      const all = [...this.picture.children].slice(0, n).map((el, i) => ({ el, x: 50 + R * Math.cos(TURN(n, i)), y: 50 + R * Math.sin(TURN(n, i)) })).sort((a, b) => b.y - a.y || a.x - b.x), rows = Math.ceil(n / 3), high = Math.min(5, 76 / rows);
      for (let r = 0; r < rows; r++) all.slice(r * 3, r * 3 + 3).sort((a, b) => a.x - b.x).forEach(({ el, x, y }, k) => el.animate([{ transform: `translate(${f(50 + (k - 1) * 5 - x)}px,${f(50 + (rows / 2 - r - .5) * high - y)}px)`, strokeOpacity: 1, fillOpacity: 0 }, { transform: "none", strokeOpacity: 1, fillOpacity: 0 }], { duration: 427, delay: r * 9, easing: GLIDE, fill: "backwards" }));
    }
    draw() {
      if (drawRings(this)) {
        // Three strengths that weak eyes can tell apart, also where a ring is nearly empty.
        ["var(--bead-live)", "var(--ui-ink)", "var(--bead-rest)"].slice(0, this._names.childElementCount).forEach((tone, i) => { for (const el of [this._rings.children[i * 2 + 1], this._names.children[i]]) el.style.setProperty("--_tone", tone); });
        return;
      }
      const value = this.value, max = this.num("max", 100) || 100, unit = this.unit, share = unit === "%" || !unit && !this.hasAttribute("max");
      const part = Math.min(1, Math.max(0, value / max)), { per, n, exact } = this.split(max, share), fresh = n !== this._n;
      if (fresh) this.beads(n);
      // The live bead is the one you are at: half done, or the last one that is.
      const done = part * n, at = Math.max(0, Math.ceil(done - 1e-6) - 1), first = this._at ?? 0;
      const light = () => {
        [...this.picture.children].slice(0, n).forEach((el, i) => { el.style.setProperty("--_k", fresh ? i : Math.abs(i - first)); el.toggleAttribute("data-full", i < done - 1e-6 && (i < at || done >= at + 1 - 1e-6)); });
        this.style.setProperty("--_turn", `${at / n * 360}deg`);
      };
      this._at = at;
      if (fresh && !calm.matches) setTimeout(light, 413); else light();
      this.toggleAttribute("data-none", part === 0);
      this.toggleAttribute("data-done", part === 1);
      const shown = value.toLocaleString() + (share ? "%" : "");
      // A long figure gets smaller, so that it stays clear of the beads.
      this.style.setProperty("--_size", Math.min(27, 62 / [...shown].reduce((sum, char) => sum + (/\d/.test(char) ? .6 : /[.,:' ]/.test(char) ? .27 : .9), 0)).toFixed(1));
      roll(this.figure, shown, value >= (this._was ?? value));
      this._was = value;
      this.words.textContent = share ? this.label : `of ${max.toLocaleString()}${unit ? ` ${unit}` : ""}`;
      // One for one needs no words; anything else says what a bead is.
      this.key.textContent = exact && per !== 1 ? beadKey(per, unit) : "";
      this.setAttribute("aria-label", `${this.label ? `${this.label}: ` : ""}${shown}${share ? "" : ` of ${max.toLocaleString()} ${unit}`}`.trim());
    }
  }
  reflect(Ring, ["label", "max", "unit", "maxes", "names"]);
  define("ui-ring", Ring);
})();
