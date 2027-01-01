/* Banava UI, Bead set. <ui-award> 2.1.0. How to use it: spec/notes/award.md */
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
  /* icons */
  // Bead's icons: one fine line with round ends and round corners. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    play: '<path fill="#000" d="M8.2 5.6v12.8a.6.6 0 0 0 .9.5l10.3-6.4a.6.6 0 0 0 0-1L9.1 5.1a.6.6 0 0 0-.9.5z"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    minus: '<path d="M5.5 12h13"/>',
    check: '<path d="M5.5 12.7l4.3 4.3L18.5 7.5"/>',
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    today: '<rect x="4" y="5.5" width="16" height="15" rx="3.5"/><path d="M4.2 10.5h15.6M8.5 3.5v3.5M15.5 3.5v3.5"/><circle cx="8.5" cy="15.3" r="1.1" fill="#000"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1"/>',
    chart: '<path d="M5.5 20v-5.5M12 20V5M18.5 20v-9.5"/>',
    settings: '<path d="M3.5 8h8M18.5 8h2M3.5 16h2M12.5 16h8"/><circle cx="15" cy="8" r="3"/><circle cx="9" cy="16" r="3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.3V12l3.2 2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10.3 21h3.4"/>',
    trash: '<path d="M4.5 6.8h15M9.5 6.5V5a1.2 1.2 0 0 1 1.2-1.2h2.6A1.2 1.2 0 0 1 14.5 5v1.5M6.3 7l.8 11.7a1.8 1.8 0 0 0 1.8 1.7h6.2a1.8 1.8 0 0 0 1.8-1.7L17.7 7M10.2 11v5.3M13.8 11v5.3"/>',
    edit: '<path d="M4.5 19.5l.9-4L16 4.9a1.8 1.8 0 0 1 2.5 0l.6.6a1.8 1.8 0 0 1 0 2.5L8.5 18.6zM14 7l3 3"/>',
    music: '<path d="M9.5 17.5V6.2L19 4.3v11.2"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    book: '<path d="M12 7c-1.8-1.5-4.5-2-8-1.9v13c3.5-.1 6.2.4 8 1.9 1.8-1.5 4.5-2 8-1.9v-13C16.5 5 13.8 5.5 12 7zM12 7v13"/>',
    beat: '<path d="M3 12h3.5l2.2-6 4 12.5 2.6-8 1.2 1.5H21"/>',
    eye: '<path d="M2.8 12C5 8 8.2 6 12 6s7 2 9.2 6c-2.2 4-5.4 6-9.2 6s-7-2-9.2-6z"/><circle cx="12" cy="12" r="2.8"/>',
    left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    up: '<path d="M5.5 14.5L12 8l6.5 6.5"/>',
    down: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
    more: '<path fill="#000" stroke="none" d="M5.5 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM18.5 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.5 4.5"/>',
    home: '<path d="M4 11.2l7.3-6.5a1 1 0 0 1 1.4 0L20 11.2M5.8 9.8v8.7A1.5 1.5 0 0 0 7.3 20h9.4a1.5 1.5 0 0 0 1.5-1.5V9.8M9.8 20v-5h4.4v5"/>',
    user: '<circle cx="12" cy="8" r="3.9"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>',
    people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.8a6.2 6.2 0 0 1 12.4 0M15.8 5.2a3.5 3.5 0 0 1 0 6.6M18 14.3a6.2 6.2 0 0 1 3.2 5.5"/>',
    heart: '<path d="M12 20C6.5 16.3 3.5 13 3.5 9.5a4.5 4.5 0 0 1 8.5-2.1 4.5 4.5 0 0 1 8.5 2.1c0 3.5-3 6.8-8.5 10.5z"/>',
    star: '<path d="M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8z"/>',
    flag: '<path d="M6 20.5V4M6 4.8c4-2 7.5 2 12.5 0v8.7c-5 2-8.5-2-12.5 0"/>',
    tag: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h6l8 8a1.6 1.6 0 0 1 0 2.3l-5.2 5.2a1.6 1.6 0 0 1-2.3 0l-8-8z"/><circle cx="8.3" cy="8.3" r="1.1" fill="#000"/>',
    folder: '<path d="M3.5 17.5v-10A1.9 1.9 0 0 1 5.4 5.6h3.4l2.2 2.6h7.6a1.9 1.9 0 0 1 1.9 1.9v7.4a1.9 1.9 0 0 1-1.9 1.9H5.4a1.9 1.9 0 0 1-1.9-1.9z"/>',
    file: '<path d="M13.5 3.8H8A2 2 0 0 0 6 5.8v12.4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8.3zM13.5 3.8v4.5H18M9.3 13h5.4M9.3 16.3h5.4"/>',
    image: '<rect x="3.8" y="4.8" width="16.4" height="14.4" rx="3.5"/><path d="M4.2 16.3l4-4a1.5 1.5 0 0 1 2.1 0l3 3 1.3-1.3a1.5 1.5 0 0 1 2.1 0l3 3"/><circle cx="15.2" cy="9" r="1.2" fill="#000"/>',
    camera: '<path d="M3.5 17v-7.6a2 2 0 0 1 2-2h2.3l1.4-2.2h5.6l1.4 2.2h2.3a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.3"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.8"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.8"/><path d="M11 18h2"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4.5 7.5l6.5 5a1.6 1.6 0 0 0 2 0l6.5-5"/>',
    chat: '<path d="M4 7.5a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 7.5v6.8a2.5 2.5 0 0 1-2.5 2.5h-6L7.5 20v-3.2h-1A2.5 2.5 0 0 1 4 14.3z"/>',
    send: '<path d="M12 19.5V5M6 11l6-6 6 6"/>',
    share: '<path d="M12 15V4M8 7.8L12 3.8l4 4M4.5 14v4A1.8 1.8 0 0 0 6.3 19.8h11.4A1.8 1.8 0 0 0 19.5 18v-4"/>',
    download: '<path d="M12 4v11M8 11.2l4 4 4-4M4.5 14.5V18a1.8 1.8 0 0 0 1.8 1.8h11.4A1.8 1.8 0 0 0 19.5 18v-3.5"/>',
    link: '<path d="M9.8 14.2l4.4-4.4M11.2 7l1.6-1.6a4 4 0 0 1 5.8 5.8L17 12.8M12.8 17l-1.6 1.6a4 4 0 0 1-5.8-5.8L7 11.2"/>',
    copy: '<rect x="8.8" y="8.8" width="11.2" height="11.2" rx="2.8"/><path d="M15.2 5.5A1.9 1.9 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5a1.9 1.9 0 0 0 1.5 1.7"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.8"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.3v4.7M12 8h.1"/>',
    warn: '<path d="M10.6 4.8L3.4 17.4A1.6 1.6 0 0 0 4.8 19.8h14.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.8a1.6 1.6 0 0 0-2.8 0zM12 9.5v4M12 16.7h.1"/>',
    refresh: '<path d="M19.5 12.5a7.5 7.5 0 1 1-2.3-5.9L19.5 9M19.7 4.5V9h-4.5"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    pin: '<path d="M12 21c-4.3-4.3-6.5-7.7-6.5-10.7a6.5 6.5 0 0 1 13 0c0 3-2.2 6.4-6.5 10.7z"/><circle cx="12" cy="10.3" r="2.3"/>',
    cart: '<path d="M3 4.5h1.7a1 1 0 0 1 1 .8L7.6 15a1.3 1.3 0 0 0 1.3 1h8.3a1.3 1.3 0 0 0 1.3-1L20 8H6.3"/><circle cx="9.5" cy="19.5" r="1.2" fill="#000"/><circle cx="16.5" cy="19.5" r="1.2" fill="#000"/>',
    money: '<rect x="3" y="6.5" width="18" height="11" rx="2.8"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 12h.1M17.4 12h.1"/>',
    bolt: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
    drop: '<path d="M12 3.5c4 4.2 6 7.5 6 10.5a6 6 0 0 1-12 0c0-3 2-6.3 6-10.5z"/>',
    fire: '<path d="M12 3.5c1 3.5 5.8 5.5 5.8 10.7a5.8 5.8 0 0 1-11.6 0c0-2 1-3.5 2-4.5.5 1.5 1.2 2 2 2.5-.5-3 .3-6.2 1.8-8.7z"/>',
    moon: '<path fill="#000" d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8 8 0 1 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    pause: '<path stroke-width="3" d="M8.8 7v10M15.2 7v10"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="#000"/>',
    undo: '<path d="M8.5 5L4.5 9l4 4M4.8 9h9.7a5 5 0 0 1 0 10H10"/>',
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
  /* tools */
  // Small helpers for the components after the first 54.
  const HIT = "all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation";
  const STILL = "-webkit-user-select:none;user-select:none";
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  /** A part with its attributes and what is in it. `icon` draws one of the set's icons. */
  const h = (tag, name, attrs, ...kids) => {
    const el = doc.createElement(tag);
    if (name) el.dataset.ui = name;
    if (tag === "button") el.type = "button";
    for (const key in attrs) if (key === "icon") setIcon(el, attrs[key]); else if (attrs[key] !== false && attrs[key] != null) el.setAttribute(key, attrs[key] === true ? "" : attrs[key]);
    el.append(...kids);
    return el;
  };
  const art = (name, box, inside = "") => {
    const el = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.dataset.ui = name;
    el.setAttribute("viewBox", box);
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = inside;
    return el;
  };
  const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const own = (el) => [...el.children].filter((one) => !one.dataset.ui);
  /** Draws again when the app adds, takes away or changes what it put inside. */
  const watch = (el, go = () => el.draw(), on = el) => {
    let due = 0;
    new MutationObserver((list) => {
      const mine = (node) => { const part = (node.nodeType === 1 ? node : node.parentElement)?.closest("[data-ui]"); return !!part && part !== el && el.contains(part); }, app = (node) => node.nodeType !== 8 && !node.dataset?.ui;
      if (!due && list.some((c) => !mine(c.target) && (c.type === "childList" ? [...c.addedNodes, ...c.removedNodes].some(app) : c.type === "attributes" ? c.target !== el : true))) { due = 1; queueMicrotask(() => { due = 0; go(); }); }
    }).observe(on, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src", "value", "data-value", "data-score", "data-votes", "data-at", "data-start", "data-end", "data-taken", "data-done", "data-part", "data-lat", "data-lng", "data-price", "data-count", "data-likes"] });
  };
  /** A finger that drags. A tap stays a tap: nothing is caught before it has moved a little, and a drag doesn't end as a tap. */
  const drag = (el, { down, move, up, slack = 5 }) => {
    let it = null;
    el.addEventListener("dragstart", (e) => e.preventDefault()); // a mouse would pick up a picture
    el.addEventListener("pointerdown", (e) => {
      if (e.button || it) return;
      const next = { x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, dx: 0, dy: 0, vx: 0, vy: 0, id: e.pointerId, time: e.timeStamp, target: e.target, moved: false };
      if (down?.(e, next) !== false) { it = next; for (const [what, how] of ways) addEventListener(what, how); }
    });
    const go = (e) => {
      if (!it || e.pointerId !== it.id) return;
      const ms = Math.max(1, e.timeStamp - it.time);
      it.vx = it.vx * .4 + (e.clientX - it.nx) / ms * .6; it.vy = it.vy * .4 + (e.clientY - it.ny) / ms * .6;
      it.time = e.timeStamp; it.nx = e.clientX; it.ny = e.clientY; it.dx = e.clientX - it.x; it.dy = e.clientY - it.y;
      if (!it.moved && Math.hypot(it.dx, it.dy) < slack) return;
      if (!it.moved) { it.moved = true; try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } }
      move?.(e, it);
    };
    const end = (e) => {
      if (!it || e.pointerId !== it.id) return;
      const was = it;
      it = null;
      for (const [what, how] of ways) removeEventListener(what, how);
      if (e.timeStamp - was.time > 90) was.vx = was.vy = 0;
      if (was.moved) {
        const eat = (c) => c.stopImmediatePropagation();
        el.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", eat, true), 60);
      }
      up?.(e, was, e.type === "pointercancel");
    };
    // On the window, because a quick finger is off a small thing before its first move arrives.
    const ways = [["pointermove", go], ["pointerup", end], ["pointercancel", end]];
  };
  const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const hrs = Math.floor(s / 3600), min = Math.floor(s / 60) % 60; return `${hrs ? `${hrs}:${String(min).padStart(2, "0")}` : min}:${String(s % 60).padStart(2, "0")}`; };
  const move = (el, frames, time = 280, more = {}) => calm.matches ? null : el.animate?.(frames, { duration: time, easing: look.ease.startsWith("var") ? getComputedStyle(el).getPropertyValue(look.ease.slice(4, -1)).trim() || "ease-out" : look.ease, ...more });
  /** Things that changed places travel there. Call it before the change; call what it gives after it. */
  const travel = (things) => {
    const from = new Map(things.map((el) => [el, el.getBoundingClientRect()]));
    return () => from.forEach((was, el) => { const now = el.getBoundingClientRect(), x = was.left - now.left, y = was.top - now.top; if (x || y) move(el, [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], 347); });
  };
  /** Colours of data that belong together: shades of one colour, never a rainbow. */
  const shade = (i, n) => n < 2 ? look.ac : `color-mix(in oklab,${look.ac} ${Math.round(100 - i * 72 / Math.max(1, n - 1))}%,${look.page})`;
  /* end tools */
  /* award */
  // A shelf of badges, and a calm moment when one is reached: its ring closes, its name comes up, a tap goes on.
  style("award-moment", `
[data-ui-award]:not(#_){display:none;position:fixed;z-index:75;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:var(--safe-top,0px) 32px var(--safe-bottom,0px);box-sizing:border-box;border:0;background:var(--ui-bg);color:var(--ui-ink);font:400 17px/1.45 var(--ui-font);text-align:center;outline:0}
[data-ui-award]:not(#_)[data-shown]{display:grid;align-content:center;justify-items:center;gap:8px}
[data-ui-award]:not(#_) svg{display:block;width:210px;height:210px;margin-bottom:22px;overflow:visible}`);
  const awardStyle = `
ui-award{position:relative;display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:18px 8px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.25 var(--ui-font);${STILL}}
ui-award>[data-ui="label"]{grid-column:1/-1;display:flex;justify-content:space-between;gap:12px}
ui-award>[data-ui="label"]>b{${look.title(20)}}
ui-award>[data-ui="label"]>span{color:${look.quiet};font-variant-numeric:tabular-nums}
ui-award>button:not([data-ui]){${HIT};display:grid;justify-items:center;align-content:start;gap:10px;text-align:center;border-radius:${look.small};transition:scale .2s ${look.ease}}
ui-award>button:not([data-ui]):active{scale:.96}
ui-award>button:not([data-ui]):focus-visible{${look.focus}}
ui-award>button:not([data-done]):not([data-ui]){color:${look.quiet}}
ui-award [data-ui="medal"]{position:relative;display:grid;place-items:center;width:84px;height:84px}
ui-award [data-ui="medal"]>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
ui-award [data-ui="medal"]>i{position:relative;width:32px;height:32px;${SIGN}}
ui-award [data-done] [data-ui="medal"]>i{color:${look.onPick}}
ui-award svg path{fill:none;stroke-width:12}
ui-award svg [data-part="way"]{stroke:${look.slot}}
ui-award svg [data-part="part"]{stroke:${look.ac};stroke-dasharray:var(--_part,0) 2}
ui-award svg [data-part="disc"]{fill:${look.pick};stroke:none}
ui-award button:not([data-done]) [data-part="disc"]{fill:none}
ui-award [data-ui="note"]{display:block;margin-top:-5px;color:${look.quiet};font-size:15px}`;

  class SharedAward extends UI {
    static observedAttributes = ["label"];
    get badges() { return own(this).filter((el) => el.localName === "button"); }
    build() {
      this.setAttribute("role", "group");
      this.head = h("div", "label", {}, h("b"), h("span"));
      this.prepend(this.head);
      watch(this);
    }
    ringPath() { return `M${Array.from({ length: 91 }, (_, i) => look.ring(i / 90).map((v) => v.toFixed(1)).join(" ")).join("L")}`; }
    /** The badge itself, in a picture of 200 by 200: ring, disc. */
    picture() { const d = this.ringPath(); return art("", "0 0 200 200", `<path data-part="disc" d="${d}Z" transform="translate(100 100) scale(.8) translate(-100 -100)"/><path data-part="way" d="${d}"/><path data-part="part" pathLength="1" d="${d}"/>`); }
    /** Marks a badge as reached and shows it. */
    celebrate(value, words = "") {
      const badge = this.badges.find((b) => b.value === value || b === value);
      if (!badge) return;
      badge.toggleAttribute("data-done", true);
      this.draw();
      const name = badge._name, moment = h("div", "moment", { "data-ui-award": "", role: "dialog", "aria-modal": "true", "aria-label": name, tabindex: "-1" });
      const svg = this.picture(), sign = h("i");
      setIcon(sign, badge.dataset.icon || "star", 1.5);
      const go = h("button", "go", { "data-ui-exit": "" }, "Go on"), text = h("b", "", {}, name), note = h("span", "", {}, words || badge.dataset.note || "");
      const medal = h("div", "", {}, svg, sign); medal.style.cssText = "position:relative;display:grid;place-items:center";
      sign.style.cssText += `;position:absolute;top:65px;width:80px;height:80px;color:${look.onPick};background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat`;
      svg.querySelector('[data-part="disc"]').style.fill = look.pick;
      svg.querySelectorAll("path:not([data-part=disc])").forEach((p) => { p.style.cssText = `fill:none;stroke-width:9;stroke:${p.dataset.part === "way" ? look.slot : look.ac}`; });
      const part = svg.querySelector('[data-part="part"]'); part.style.strokeDasharray = "1 2";
      text.style.cssText = look.title(32); note.style.cssText = `max-width:22em;color:${look.quiet}`;
      go.style.cssText = `${HIT};margin-top:26px;min-width:180px;height:56px;line-height:56px;border-radius:${look.round};background:${look.pick};color:${look.onPick}`;
      moment.append(medal, text, note, go);
      if (moment.showPopover) moment.popover = "manual";
      this.append(moment);
      let end = null;
      const shut = (why) => { if (!end) return; end(why === "back"); end = null; const off = () => { moment.remove(); this.tell("close", { value: badge.value }); }, m = move(moment, [{ opacity: 1 }, { opacity: 0 }], 147); if (m) m.onfinish = off; else off(); };
      moment.toggleAttribute("data-shown", true);
      try { moment.showPopover?.(); } catch { /* shown */ }
      end = layer(moment, shut);
      go.addEventListener("click", () => shut("button"));
      go.focus({ preventScroll: true });
      move(moment, [{ opacity: 0 }, { opacity: 1 }], 200);
      move(part, [{ strokeDasharray: "0 2" }, { strokeDasharray: "1 2" }], 1100, { easing: "cubic-bezier(.4,0,.2,1)", delay: 80, fill: "backwards" });
      move(svg.querySelector('[data-part="disc"]'), [{ opacity: 0, transform: "translate(100px,100px) scale(.2) translate(-100px,-100px)" }, { opacity: 1, transform: "translate(100px,100px) scale(.8) translate(-100px,-100px)" }], 414, { delay: 467, fill: "backwards" });
      move(sign, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], 307, { delay: 654, fill: "backwards" });
      [text, note, go].forEach((el, i) => move(el, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], 307, { delay: 767 + i * 60, fill: "backwards" }));
      this.tell("open", { value: badge.value });
    }
    draw() {
      const all = this.badges, done = all.filter((b) => b.hasAttribute("data-done")).length;
      this.head.hidden = !this.label; this.head.style.display = this.label ? "" : "none";
      this.head.firstChild.textContent = this.label; this.head.lastChild.textContent = `${done} of ${all.length}`;
      this.setAttribute("aria-label", this.label || "Awards");
      all.forEach((b) => {
        b.type = "button";
        const name = b._name = [...b.childNodes].filter((n) => !n.dataset?.ui).map((n) => n.textContent).join("").trim(), part = b.hasAttribute("data-done") ? 1 : clamp(+b.dataset.part || 0, 0, 1);
        let medal = b.querySelector(':scope>[data-ui="medal"]');
        if (!medal) { medal = h("span", "medal", {}, this.picture(), h("i")); b.prepend(medal); b.append(h("span", "note")); }
        setIcon(medal.lastChild, b.dataset.icon || "star", 1.8);
        b.style.setProperty("--_part", part);
        const note = b.querySelector(':scope>[data-ui="note"]'); note.textContent = b.dataset.note || ""; note.style.display = b.dataset.note ? "" : "none";
        b.setAttribute("aria-label", `${name}, ${part === 1 ? "reached" : `${Math.round(part * 100)} percent`}`);
      });
    }
  }
  reflect(SharedAward, ["label"]);
  /* end award */
  /* component */

  // A ring of beads that fills, round a dark bead with the sign once it is reached.
  style("bead-award", awardStyle + `
ui-award svg,[data-ui-award]:not(#_) svg{-webkit-mask:${beadRing([88, 30, 6.2], [0, 1, 76])};mask:${beadRing([88, 30, 6.2], [0, 1, 76])}}
ui-award svg [data-part="way"]{stroke:var(--bead-rest)}`);

  define("ui-award", SharedAward);
})();
