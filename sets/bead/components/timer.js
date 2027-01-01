/* Banava UI, Bead set. <ui-timer> 2.1.0. How to use it: spec/notes/timer.md */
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
  /* icons: play pause refresh flag */
  // Bead's icons: one fine line with round ends and round corners. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    play: '<path fill="#000" d="M8.2 5.6v12.8a.6.6 0 0 0 .9.5l10.3-6.4a.6.6 0 0 0 0-1L9.1 5.1a.6.6 0 0 0-.9.5z"/>',
    flag: '<path d="M6 20.5V4M6 4.8c4-2 7.5 2 12.5 0v8.7c-5 2-8.5-2-12.5 0"/>',
    refresh: '<path d="M19.5 12.5a7.5 7.5 0 1 1-2.3-5.9L19.5 9M19.7 4.5V9h-4.5"/>',
    pause: '<path stroke-width="3" d="M8.8 7v10M15.2 7v10"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.8, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .3 : 0)}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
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
  /* timer */
  // Counts down from a number of seconds, or up without one. It reckons with the clock, so it is right again after a pause of the app.
  const timerStyle = `
ui-timer{position:relative;display:grid;justify-items:center;gap:18px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-timer>[data-ui="dial"]{position:relative;display:grid;place-items:center;width:min(100%,var(--_dial,264px));container-type:inline-size}
ui-timer svg{display:block;width:100%;overflow:visible}
ui-timer path{fill:none;stroke-width:var(--_band)}
ui-timer path[data-part="way"]{stroke:${look.slot}}
ui-timer path[data-part="done"]{stroke:${look.ac};stroke-dasharray:1 2;stroke-dashoffset:var(--_off,0)}
ui-timer[data-moving] path[data-part="done"]{transition:stroke-dashoffset 1s linear}
ui-timer [data-ui="text"]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:2cqw;text-align:center;pointer-events:none}
ui-timer [data-ui="time"]{display:flex;align-items:baseline;white-space:nowrap;${look.figure(64)};font-size:calc(var(--_size,25)*1cqw)}
ui-timer [data-ui="time"]>small{font-size:.5em;letter-spacing:0}
ui-timer [data-ui="note"]{max-width:62cqw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${look.quiet};font-size:max(15px,6cqw);line-height:1.25}
ui-timer>[data-ui="keys"]{display:grid;grid-template-columns:56px minmax(0,1fr) 56px;align-items:center;gap:14px;width:100%;max-width:340px}
ui-timer:not([laps])>[data-ui="keys"]{grid-template-columns:56px minmax(0,1fr)}
ui-timer:not([laps]) [data-ui="lap"]{display:none!important}
ui-timer button{all:unset;position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-timer button::before{content:"";flex:none;width:24px;height:24px;${SIGN}}
ui-timer [data-ui="go"]{min-height:58px;font-size:calc(var(--ui-text)*1.125)}
${look.solid('ui-timer [data-ui="go"]')}
ui-timer [data-ui="reset"],ui-timer [data-ui="lap"]{width:56px;height:56px}
${look.knob('ui-timer [data-ui="reset"]')}
${look.knob('ui-timer [data-ui="lap"]')}
ui-timer button:disabled{opacity:.42;pointer-events:none}
ui-timer [data-ui="laps"]{all:unset;display:grid;width:100%;max-height:228px;overflow:hidden auto}
ui-timer [data-ui="laps"]:empty{display:none}
ui-timer [data-ui="laps"]>li{all:unset;display:grid;grid-template-columns:3em minmax(0,1fr) auto;align-items:center;gap:12px;min-height:44px;padding:0 4px}
ui-timer [data-ui="laps"]>li+li{border-top:1px solid ${look.line}}
ui-timer [data-ui="laps"]>li>*{text-align:end}
ui-timer [data-ui="laps"]>li>:first-child{color:${look.quiet};text-align:start}
ui-timer [data-ui="laps"]>li>b{font-weight:${look.strong}}
@media (prefers-reduced-motion:reduce){ui-timer *{transition:none!important}}`;

  class SharedTimer extends UI {
    static observedAttributes = ["label", "seconds", "running", "laps"];
    build() {
      this.setAttribute("role", "group");
      this.dialBox = this.part("div", "dial");
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("aria-hidden", "true");
      const text = this.part("span", "text");
      this.time = this.part("span", "time", { role: "timer" });
      this.note = this.part("span", "note");
      text.append(this.time, this.note);
      this.dialBox.append(this.svg, text);
      const keys = this.part("div", "keys");
      const key = (name, sign, words) => { const el = this.part("button", name, { "aria-label": words }); setIcon(el, sign); return el; };
      this.reset_ = key("reset", "refresh", "Start again"); this.go = key("go", "play", ""); this.mark = key("lap", "flag", "Lap");
      this.go.removeAttribute("aria-label");
      this.goText = doc.createElement("span");
      this.go.append(this.goText);
      keys.append(this.reset_, this.go, this.mark);
      this.list = this.part("ol", "laps");
      this.append(this.dialBox, keys, this.list);
      this._base = this._base || 0;
      this.dial(0, true);
      this.go.addEventListener("click", () => { if (this.running) this.pause(); else this.start(); this.say(); });
      this.reset_.addEventListener("click", () => { this.reset(); this.say(); });
      this.mark.addEventListener("click", () => this.lap());
      // The phone holds timers back while the app is out of sight; on its return the time is right at once.
      doc.addEventListener("visibilitychange", () => { if (!doc.hidden && this.isConnected) this.beat(); });
    }
    say() { this.tell("change", { running: this.running, elapsed: this.elapsed }); }
    /** Seconds since the start, without the pauses. */
    get elapsed() { const all = (this._base || 0) + (this._from ? (Date.now() - this._from) / 1000 : 0), most = this.num("seconds", 0); return most ? Math.min(most, all) : all; }
    set elapsed(value) { this._base = Math.max(0, +value || 0); if (this._from) this._from = Date.now(); if (this._ready) this.beat(); }
    get left() { return Math.max(0, this.num("seconds", 0) - this.elapsed); }
    start() { if (this.num("seconds", 0) && !this.left) this._base = 0; this.running = true; }
    pause() { this.running = false; }
    reset() { this._from = 0; this._base = 0; this._times = []; this.list.replaceChildren(); if (this.running) this.running = false; else this.beat(); }
    lap() {
      const total = this.elapsed, times = (this._times ||= []), lap = total - (times.at(-1) || 0);
      times.push(total);
      const item = doc.createElement("li"), cells = ["span", "span", "b"].map((tag) => doc.createElement(tag));
      cells[0].textContent = times.length; cells[1].textContent = this.words(total, true).join(""); cells[2].textContent = this.words(lap, true).join("");
      item.append(...cells);
      this.list.prepend(item);
      look.arrive(item);
      this.tell("lap", { lap, total, count: times.length });
    }
    /** 75.4 as ["1:15", ".4"]. */
    words(seconds, tenths) {
      const s = tenths ? Math.floor(seconds * 10 + 1e-6) / 10 : Math.ceil(seconds - 1e-6), whole = Math.floor(s + 1e-6), h = Math.floor(whole / 3600), m = Math.floor(whole / 60) % 60;
      return [`${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(whole % 60).padStart(2, "0")}`, tenths ? `.${Math.floor((s - whole) * 10 + 1e-6)}` : ""];
    }
    /** Shows the time now, and looks again when the next second or tenth is due. Nothing is asked for while it stands still. */
    beat() {
      clearTimeout(this._next);
      const most = this.num("seconds", 0), up = !most, now = this.elapsed, over = most > 0 && now >= most;
      const [main, rest] = this.words(up ? now : most - now, up);
      if (this._main !== main + rest) {
        this._main = main + rest;
        const small = doc.createElement("small");
        small.textContent = rest;
        this.time.replaceChildren(main, ...(rest ? [small] : []));
        this.time.style.setProperty("--_size", Math.min(25, 76 / (main.length * .56 + rest.length * .3)).toFixed(1));
      }
      this.dial(up ? (now % 60) / 60 : now / most, false, up);
      this.reset_.disabled = !now;
      if (over && this._from) {
        this._base = most; this._from = 0;
        this.running = false;
        this.flag("data-done", true);
        this.tell("done");
        return;
      }
      this.flag("data-done", over);
      if (this._from && this.isConnected) this._next = setTimeout(() => this.beat(), up ? 100 - now * 1000 % 100 : Math.max(20, (most - now) * 1000 % 1000 || 1000));
    }
    /** part is how much of the way is done, 0 to 1. */
    dial(part, first, up) {
      if (first) {
        const steps = [...Array.from({ length: 181 }, (_, i) => i / 180), .002], d = `M${steps.map((t) => look.ring(t).map((v) => v.toFixed(2)).join(" ")).join("L")}`;
        this.svg.setAttribute("viewBox", "0 0 200 200");
        this.svg.style.setProperty("--_band", look.band);
        this.svg.innerHTML = `<path data-part="way" d="${d}"/><path data-part="done" d="${d}" pathLength="1"/>`;
      }
      // A countdown empties, one second ahead so that it moves evenly; a stopwatch goes round once a minute.
      const most = this.num("seconds", 0), ahead = !up && this._from ? Math.min(1, part + 1 / most) : part;
      this.flag("data-moving", !!this._from && !up);
      this.svg.lastElementChild.style.setProperty("--_off", up ? 1 - part : -ahead);
    }
    draw(name) {
      const on = this.running, most = this.num("seconds", 0);
      if (name === "seconds" && !on) this._base = 0;
      if (on && !this._from) this._from = Date.now();
      if (!on && this._from) { this._base = this.elapsed; this._from = 0; }
      setIcon(this.go, on ? "pause" : "play", 2, true);
      this.goText.textContent = on ? "Pause" : this.elapsed && !(most && !this.left) ? "Go on" : "Start";
      this.mark.disabled = !on;
      this.note.textContent = this.label;
      this.setAttribute("aria-label", this.label || (most ? "Timer" : "Stopwatch"));
      this.beat();
    }
    disconnectedCallback() { clearTimeout(this._next); }
    connectedCallback() { if (this._ready) this.beat(); else super.connectedCallback(); }
  }
  reflect(SharedTimer, ["label", "seconds"], ["running", "laps"]);
  /* end timer */
  /* component */

  // The dial is a ring of sixty beads; the live ones run round it. When the time is up they are all live.
  style("bead-timer", timerStyle + `
ui-timer svg{-webkit-mask:${beadRing([88, 60, 3.5])};mask:${beadRing([88, 60, 3.5])}}
ui-timer path[data-part="way"]{stroke:var(--bead-rest)}
ui-timer[data-done] path[data-part="done"]{opacity:0}
ui-timer[data-done] path[data-part="way"]{stroke:var(--bead-live)}
ui-timer [data-ui="go"]{min-height:56px;border-radius:28px}
ui-timer [data-ui="reset"],ui-timer [data-ui="lap"]{border-radius:50%}
ui-timer [data-ui="laps"]>li>b{font-weight:600}`);

  class Timer extends SharedTimer {}
  define("ui-timer", Timer);
})();
