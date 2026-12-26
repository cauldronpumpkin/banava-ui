/* Banava UI, Deck set. <ui-calendar> 1.0.0. How to use it: spec/notes/calendar.md */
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
    addEventListener("click", (e) => {
      const top = stack.open.at(-1);
      if (top?.host && e.timeStamp > top.since && !e.composedPath().includes(top.host) && !e.target.closest?.("[data-ui-live],[inert]")) top.dismiss("outside");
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
  /** Opens a layer over the page: a step for Back, and nothing behind it can be reached until it ends. */
  const layer = (host, dismiss) => {
    const before = doc.activeElement;
    const covered = [];
    // Something live inside, such as a toast, keeps its box reachable; only what is around it is shut off.
    const cover = (el) => {
      if (el.inert || el.matches("script,style,link,[data-ui-live]")) return;
      if (el.querySelector("[data-ui-live]")) return [...el.children].forEach(cover);
      el.inert = true;
      covered.push(el);
    };
    for (let node = host; node && node !== doc.body && node.parentNode; node = node.parentNode) {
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
      covered.forEach((el) => { el.inert = false; });
      if (before?.isConnected) before.focus?.({ preventScroll: true });
    };
  };
  /* end core */
  /* motion */
  // Deck's plates and motion. Everything is a thin plate with a crisp edge that lies on others: a face, a side a few
  // pixels deep, and the edge of the next plate under it. There are no soft shadows. A press pushes a plate down onto
  // the one below at once; letting go lets it spring back. What is chosen is the one dark plate (light, at night).
  // --deck-page is what a component lies on, --deck-slot a groove in it, --deck-top the face of a plate, --deck-side
  // and --deck-under what shows of the plates below, --deck-pick-side the side of a dark one.
  // --deck-quiet, -edge, -deep, -good, -warn and -bad are the theme's own colours, kept dark (at night: light) enough
  // to be read on all of these. (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { quiet: ["--ui-ink-2", ".43", ".82"], edge: ["--ui-ink-3", ".56", ".65"], deep: ["--ui-primary", ".46", ".82"], good: ["--ui-good", ".41", ".83"], warn: ["--ui-warn", ".43", ".83"], bad: ["--ui-bad", ".43", ".82"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--deck-${name}:${how(...from)}`).join(";");
  /** A plate under another: deep pixels lower and set in by in_ pixels each side, with its edge. */
  const slab = (side, edge, deep, in_) => `0 ${deep + in_}px 0 ${-in_}px ${side},0 ${deep + in_}px 0 ${1.25 - in_}px ${edge}`;
  const rim = (edge) => `inset 0 0 0 1.25px ${edge}`;
  const LIGHT = ["var(--deck-side)", "var(--deck-edge)"], NEXT = ["var(--deck-under)", "var(--deck-edge)"], DARK = ["var(--deck-pick-side)", "var(--deck-pick-side)"];
  // The same number of layers in each, so one turns into the other without a jump.
  const plates = {
    one: `${rim("var(--deck-edge)")},${slab(...LIGHT, 3, 2)}`, "one-down": `${rim("var(--deck-edge)")},${slab(...LIGHT, 0, 2)}`,
    two: `${rim("var(--deck-edge)")},${slab(...LIGHT, 3, 3)},${slab(...NEXT, 7, 7)}`, "two-down": `${rim("var(--deck-edge)")},${slab(...LIGHT, 0, 3)},${slab(...NEXT, 4, 7)}`,
    pick: `${rim("var(--ui-primary)")},${slab(...DARK, 3, 1.5)}`, "pick-down": `${rim("var(--ui-primary)")},${slab(...DARK, 0, 1.5)}`,
    main: `${rim("var(--ui-primary)")},${slab(...DARK, 3, 1.5)},${slab(...NEXT, 6, 5)}`, "main-down": `${rim("var(--ui-primary)")},${slab(...DARK, 0, 1.5)},${slab(...NEXT, 3, 5)}`,
  };
  style("deck", `
:where(:root){--deck-ease:cubic-bezier(.2,.85,.25,1);--deck-spring:cubic-bezier(.3,1.4,.5,1);--deck-page:var(--ui-bg);--deck-top:var(--ui-raised);--deck-well:var(--ui-raised);--deck-side:color-mix(in srgb,var(--ui-ink) 23%,var(--ui-surface));--deck-under:color-mix(in srgb,var(--ui-ink) 14%,var(--ui-surface));--deck-pick-side:color-mix(in srgb,var(--ui-primary) 48%,#000);${read((from) => `var(${from})`)};${Object.entries(plates).map(([name, text]) => `--deck-${name}:${text}`).join(";")}}
@supports (transition-timing-function:linear(0,1)){:where(:root){--deck-spring:linear(0,.104 6%,.321 12%,.552 18%,.747 24%,.889 30%,.989 37%,1.035 44%,1.046 51%,1.04 58%,1.026 66%,1.012 75%,1.002 86%,1)}}
${nights("--deck-top:color-mix(in srgb,var(--ui-ink) 6%,var(--ui-raised));--deck-well:var(--ui-bg);--deck-side:color-mix(in srgb,var(--ui-ink) 24%,var(--ui-surface));--deck-under:color-mix(in srgb,var(--ui-ink) 13%,var(--ui-surface));--deck-pick-side:color-mix(in srgb,var(--ui-primary) 66%,#000)")}
@supports (color:oklab(from red l a b)){:where(:root){${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`))}}
:where(ui-card){--deck-page:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-deck-panel]){--deck-page:var(--ui-raised)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-deck-panel]){--deck-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--deck-page))}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes deck-breathe{50%{opacity:.4}}
@keyframes deck-land{0%{translate:0 -9px;opacity:0}40%{opacity:1}}`);
  const EASE = "cubic-bezier(.2,.85,.25,1)";
  /** The spring of a plate that lands. Browsers before Chrome 113 get a curve that is close to it. */
  const SPRING = globalThis.CSS?.supports?.("transition-timing-function", "linear(0,1)") ? "linear(0,.104 6%,.321 12%,.552 18%,.747 24%,.889 30%,.989 37%,1.035 44%,1.046 51%,1.04 58%,1.026 66%,1.012 75%,1.002 86%,1)" : "cubic-bezier(.3,1.4,.5,1)";
  /** Where a finger last came down, so that what it calls up can come from there. */
  const finger = { x: 0, y: 0, time: -1e4 };
  addEventListener("pointerdown", (e) => Object.assign(finger, { x: e.clientX, y: e.clientY, time: performance.now() }), { capture: true, passive: true });
  const fresh = () => performance.now() - finger.time < 900;
  /** A plate is taken up off its pile and put down again. way names the property its place doesn't use. */
  const hop = (el, { high = 6, way = "translate", time = 340, delay = 0, pseudo } = {}) => {
    if (calm.matches || !el?.animate) return;
    const at = (y) => ({ [way]: way === "translate" ? `0 ${y}px` : `translateY(${y}px)` });
    el.animate([{ ...at(0), easing: "cubic-bezier(.2,.7,.4,1)" }, { ...at(-high), offset: .36, easing: "cubic-bezier(.5,0,.7,.6)" }, { ...at(0), offset: .8 }, { ...at(-high * .12), offset: .9 }, at(0)], { duration: time, delay, pseudoElement: pseudo });
  };
  /** Puts a plate in its place. The first time it is simply there; after that it is carried over and set down. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; } else hop(el, { way: "transform" });
  };
  /** Things are dealt one after the other and land. They can be tapped meanwhile. */
  const follow = (things, { by = -13, wait = 30, apart = 24, time = 380 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => {
      el.animate?.([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: time, delay: wait + i * apart, easing: SPRING, fill: "backwards" });
      el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 130, delay: wait + i * apart, fill: "backwards" });
    });
  };
  /* end motion */
  /* icons: left right */
  // Deck's icons: one firm line with square ends and sharp corners, like the edge of a plate. The icon of what is
  // chosen has a heavier line.
  const ICONS = {
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .7 : 0)}" stroke-linecap="square" stroke-linejoin="miter">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* month */
  // A month of days. One dark plate marks the chosen day and is carried to the next one you pick; today has an
  // outline, and a marked day a dot. The months slide past sideways.
  style("deck-month", `
[data-deck-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:470 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-deck-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:9px;margin:0 0 10px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:660 20px/1.2 var(--ui-font);letter-spacing:-.018em}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .34s var(--deck-spring),box-shadow .2s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:21px;height:21px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]:active{translate:0 3px;box-shadow:var(--deck-one-down);transition-duration:.05s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible{outline:3px solid var(--deck-deep);outline-offset:4px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-week"],[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-deck-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0;text-align:center;color:var(--deck-quiet);font-size:14px;font-weight:500}
[data-deck-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;overflow:clip;isolation:isolate}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]{grid-auto-rows:46px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"]{all:unset;position:absolute;z-index:-1;top:0;left:0;width:calc(100%/7);height:46px;pointer-events:none;transition:translate .34s var(--deck-ease),opacity .16s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"]::before{all:unset;content:"";position:absolute;inset:2px calc(50% - 20px) 6px;border-radius:10px;background:var(--ui-primary);box-shadow:var(--deck-pick)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"][data-none]{opacity:0}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;z-index:0;display:grid;place-items:center;box-sizing:border-box;padding-bottom:4px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .16s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--deck-edge)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.4;pointer-events:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";z-index:-1;box-sizing:border-box;inset:2px calc(50% - 20px) 6px;border-radius:10px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:720}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"])::before{border:1.75px solid var(--deck-edge)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:9px;left:calc(50% - 7px);width:14px;height:3px;border-radius:1px;background:var(--deck-deep)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button:active::before{background:var(--deck-slot)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--ui-on-primary);font-weight:700}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]:active::before{background:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{background:currentColor}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:3px solid var(--deck-deep);outline-offset:2px}
@media (prefers-reduced-motion:reduce){[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"],[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button,[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]{transition:none}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), spotlight = make("span", "month-spot");
    box.toggleAttribute("data-deck-month", true);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(spotlight, days); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = "";
    const shift = (by) => { const d = readDay(shown); d.setMonth(d.getMonth() + by); turn(isoDay(d).slice(0, 7)); };
    back.addEventListener("click", () => shift(-1));
    next.addEventListener("click", () => shift(1));
    days.addEventListener("click", (e) => { const day = e.target.closest("button"); if (day) pick(day.dataset.day); });
    days.addEventListener("keydown", (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
      const on = e.target.dataset.day;
      if (!by || !on) return;
      e.preventDefault();
      const d = readDay(on);
      d.setDate(d.getDate() + by);
      if (isoDay(d).slice(0, 7) !== shown) turn(isoDay(d).slice(0, 7));
      const to = days.querySelector(`[data-day="${isoDay(d)}"]:not(:disabled)`);
      if (to) { days.querySelector('[tabindex="0"]')?.setAttribute("tabindex", -1); to.tabIndex = 0; to.focus(); }
    });
    let from = null;
    days.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; });
    days.addEventListener("pointerup", (e) => {
      if (!from) return;
      const x = e.clientX - from.x, y = e.clientY - from.y;
      from = null;
      if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y) * 1.5) return;
      const eat = (c) => c.stopImmediatePropagation();
      days.addEventListener("click", eat, { capture: true, once: true });
      setTimeout(() => days.removeEventListener("click", eat, true), 60);
      const button = x < 0 ? next : back;
      if (!button.disabled) shift(x < 0 ? 1 : -1);
    });
    return () => {
      const { value = "", month, min = "", max = "", marks = [], events, range } = state();
      const today = isoDay(new Date());
      const now = (month || value || today).slice(0, 7);
      const first = readDay(now);
      const moved = shown && shown !== now ? (now > shown ? 1 : -1) : 0;
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 46, tall = base + (plan.lines ? plan.lines * 9 + 5 : 0);
      const focus = days.contains(doc.activeElement) ? doc.activeElement.dataset.day : "";
      const at = list.findIndex((d) => isoDay(d) === value);
      const rest = at >= 0 ? at : isos.includes(range?.from) ? isos.indexOf(range.from) : Math.max(lead, list.findIndex((d) => isoDay(d) === today));
      days.replaceChildren(...list.map((d, i) => {
        const day = doc.createElement("button"), iso = isoDay(d);
        day.type = "button"; day.dataset.day = iso; day.textContent = d.getDate();
        day.setAttribute("aria-label", spoken.format(d));
        day.toggleAttribute("data-out", d.getMonth() !== first.getMonth());
        day.toggleAttribute("data-mark", marks.includes(iso));
        if (iso === today) day.setAttribute("aria-current", "date");
        day.setAttribute("aria-pressed", i === at);
        day.disabled = (min && iso < min.slice(0, 10)) || (max && iso > max.slice(0, 10));
        day.tabIndex = i === rest ? 0 : -1;
        return day;
      }));
      dressMonth(days, isos, { range, plan, base, tall });
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const jump = !spot || spot === "none" || moved;
      spot = at < 0 ? "none" : value;
      spotlight.toggleAttribute("data-none", at < 0);
      if (at >= 0) settle(spotlight, { translate: `${at % 7 * 100}% ${Math.floor(at / 7) * tall}px` }, jump);
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) {
        const wide = grid.offsetWidth;
        for (const el of [days, spotlight]) el.animate([{ transform: `translateX(${moved * wide}px)` }, { transform: "none" }], { duration: 360, easing: EASE });
      }
    };
  };
  /* end month */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const GIVE = "transition:translate .34s var(--deck-spring),box-shadow .2s var(--deck-ease),background .16s,color .16s", DOWN = "transition-duration:.05s,.05s,.05s,.05s", SHOWN = "outline:3px solid var(--deck-deep);outline-offset:4px";
  const look = {
    ac: "var(--deck-deep)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--deck-edge)", line: "var(--ui-line)", quiet: "var(--deck-quiet)",
    slot: "var(--deck-slot)", well: "var(--deck-well)", page: "var(--deck-page)", mid: "var(--deck-edge)", good: "var(--deck-good)", warn: "var(--deck-warn)", bad: "var(--deck-bad)",
    ease: "var(--deck-ease)", time: ".32s", round: "13px", small: "9px", strong: 680, plain: 450,
    title: (px) => `font:660 ${px}px/1.2 var(--ui-font);letter-spacing:-.02em`,
    figure: (px) => `font:660 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a light plate; chosen, it turns dark and stands a little higher. */
    key: (s, on) => `${s}{border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);color:var(--ui-ink);${GIVE}}${s}${on}{background:var(--ui-primary);box-shadow:var(--deck-pick);color:var(--ui-on-primary);font-weight:680;translate:0 -2px}${s}:active{translate:0 3px;box-shadow:var(--deck-one-down);${DOWN}}${s}${on}:active{box-shadow:var(--deck-pick-down)}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:12px;background:var(--ui-primary);box-shadow:var(--deck-main);color:var(--ui-on-primary);font-weight:640;${GIVE}}${s}:active{translate:0 3px;box-shadow:var(--deck-main-down);${DOWN}}${s}:focus-visible{${SHOWN};outline-offset:9px}`,
    /** A small control beside other things: a light plate. */
    knob: (s) => `${s}{border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);color:var(--ui-ink);${GIVE}}${s}:active{translate:0 3px;box-shadow:var(--deck-one-down);${DOWN}}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:11px;color:inherit;transition:translate .34s var(--deck-spring)}${s}:active{translate:0 3px;transition-duration:.05s}${s}:focus-visible{outline:3px solid var(--deck-deep);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. While you write, it comes up as a plate. */
    box: (s, busy, wrong) => `${s}{border-radius:12px;background:var(--deck-well);box-shadow:inset 0 0 0 1.5px var(--deck-edge),0 0 0 -4px var(--deck-pick-side);transition:box-shadow .26s var(--deck-ease)}${busy}{box-shadow:inset 0 0 0 2.25px var(--deck-deep),0 5px 0 -1.5px var(--deck-deep)}${wrong}{box-shadow:inset 0 0 0 2.25px var(--deck-bad),0 0 0 -4px var(--deck-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:14px;margin-bottom:5px;background:var(--ui-surface);box-shadow:var(--deck-one)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:14px;background:var(--deck-top);color:var(--ui-ink);box-shadow:var(--deck-two)}`,
    /** Something new comes in: it is dealt onto the pile and lands. */
    arrive: (el, time = 380, delay = 0) => follow([el], { by: -16, time, wait: delay }),
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 86 * Math.sin(t * 2 * Math.PI), 100 - 86 * Math.cos(t * 2 * Math.PI)], band: 18, thick: 25,
  };
  /* end look */
  /* more-month */
  // In a month: a range of days as a band from the first to the last, and events as bars under the days.
  const rangeStyle = `
[data-ui="month-days"]:not(#_):not(#_):not(#_){isolation:isolate;--_band:color-mix(in srgb,${look.ac} 17%,transparent)}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button[data-range]{z-index:0;color:var(--ui-ink)}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"]){color:${look.onPick};font-weight:${look.strong};opacity:1;text-decoration:none}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"])::before{content:"";position:absolute;z-index:-1;box-sizing:border-box;inset:2px calc(50% - 21px);width:auto;height:auto;border:0;border-radius:${look.small === "14px" ? "21px" : look.small === "10px" ? "50%" : look.small};background:${look.pick}}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>i{all:unset;position:absolute;z-index:1;left:calc(var(--_col)*100%/7 + var(--_in,0px));top:var(--_top);width:calc(var(--_days)*100%/7 - var(--_in,0px) - var(--_out,0px));height:var(--_bar,6px);translate:none;border-radius:var(--_l,0) var(--_r,0) var(--_r,0) var(--_l,0);background:var(--_tone);pointer-events:none}`;
  const inRange = (range, iso) => !range?.from || iso < range.from || iso > (range.to || range.from) ? "" : !range.to || range.from === range.to ? "one" : iso === range.from ? "start" : iso === range.to ? "end" : "mid";
  /** Which bars lie in the weeks shown, and in which line under the days. Three lines at most. */
  const planBars = (isos, events = []) => {
    const lines = [], bars = [], first = isos[0], last = isos.at(-1);
    for (const one of [...events].map((one) => ({ ...one, to: one.to || one.from })).filter((one) => one.from && one.from <= last && one.to >= first).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : a.to > b.to ? -1 : 1)) {
      let line = lines.findIndex((end) => end < one.from);
      if (line < 0) line = lines.length;
      if (line > 2) continue;
      lines[line] = one.to;
      const from = Math.max(0, isos.findIndex((iso) => iso >= one.from)), to = isos.findLastIndex((iso) => iso <= one.to);
      for (let at = from; at <= to;) { const end = Math.min(to, at + 6 - at % 7); bars.push({ ...one, at, end, line, starts: isos[at] === one.from, ends: isos[end] === one.to }); at = end + 1; }
    }
    return { bars, lines: lines.length };
  };
  /** The outline of a bar that follows the curve of its week. */
  const curved = (col, wide, bend, thick) => {
    const n = Math.max(2, Math.round(wide * 4)), at = Array.from({ length: n + 1 }, (_, i) => [i / n * 100, bend(col - .5 + i / n * wide)]);
    return `polygon(${at.map(([x, y]) => `${x}% ${y}px`).join(",")},${at.reverse().map(([x, y]) => `${x}% ${y + thick}px`).join(",")})`;
  };
  /** Marks the days of the range and lays the bars; bend says how far a set's weeks curve at a column. */
  const dressMonth = (days, isos, { range, plan, base, tall, bend }) => {
    const all = [...days.children];
    days.style.position = "relative";
    days.style.gridAutoRows = `${tall}px`;
    all.forEach((day, i) => {
      const kind = inRange(range, isos[i]), names = plan.bars.filter((bar) => i >= bar.at && i <= bar.end && bar.label).map((bar) => bar.label);
      if (tall !== base) Object.assign(day.style, { height: `${base}px`, alignSelf: "start" });
      if (kind) day.dataset.range = kind;
      const said = [{ start: "from", end: "to", one: "chosen", mid: "in the range" }[kind], ...names].filter(Boolean);
      if (said.length) day.setAttribute("aria-label", `${day.getAttribute("aria-label")}, ${said.join(", ")}`);
    });
    // The band of the range: from the middle of its first day to the middle of its last, week by week.
    const marked = isos.map((iso, i) => inRange(range, iso) ? i : -1).filter((i) => i >= 0), band = [];
    if (range?.to && range.to !== range.from) for (let i = 0; i < marked.length;) { const at = marked[i], end = Math.min(marked.at(-1), at + 6 - at % 7); band.push({ at, end, from: isos[at] === range.from ? .5 : 0, to: isos[end] === range.to ? .5 : 0 }); i += end - at + 1; }
    for (const { at, end, from, to } of band) {
      const el = doc.createElement("i"), col = at % 7 + from, wide = end - at + 1 - from - to, thick = base - 8, low = bend ? 9 : 0;
      el.dataset.ui = "month-band";
      const set = { "--_col": col, "--_days": wide, "--_top": `${Math.floor(at / 7) * tall + 4}px`, "--_bar": `${thick + low}px`, "--_tone": "var(--_band)" };
      for (const name in set) el.style.setProperty(name, set[name]);
      el.style.zIndex = -1;
      if (bend) el.style.clipPath = curved(col, wide, bend, thick);
      days.append(el);
    }
    for (const bar of plan.bars) {
      const el = doc.createElement("i"), col = bar.at % 7, wide = bar.end - bar.at + 1;
      el.dataset.ui = "month-bar";
      const set = { "--_col": col, "--_days": wide, "--_top": `${Math.floor(bar.at / 7) * tall + base + bar.line * 9}px`, "--_tone": { good: look.good, warn: look.warn, bad: look.bad, quiet: look.mid }[bar.tone] || look.ac, "--_in": bar.starts ? "4px" : "0px", "--_out": bar.ends ? "4px" : "0px", "--_l": bar.starts ? look.small === "3px" ? "0" : "3px" : 0, "--_r": bar.ends ? look.small === "3px" ? "0" : "3px" : 0 };
      if (bend) {
        set["--_bar"] = "15px";
        el.style.clipPath = curved(col, wide, bend, 6);
      }
      for (const name in set) el.style.setProperty(name, set[name]);
      days.append(el);
    }
  };
  /** The next range after a tap on a day: first the one end, then the other. */
  const nextRange = ({ from, to }, day) => !from || to ? { from: day, to: "" } : day < from ? { from: day, to: from } : { from, to: day };
  /* end more-month */
  /* component */

  style("deck-calendar", `
ui-calendar{display:block}
ui-calendar:focus-visible{outline:3px solid var(--deck-deep);outline-offset:4px}
${rangeStyle}
[data-deck-month]:not(#_) [data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"])::before{inset:2px calc(50% - 20px) 6px;border-radius:10px;box-shadow:var(--deck-pick)}`);

  class Calendar extends UI {
    static observedAttributes = ["value", "month", "marks", "min", "max", "range", "from", "to"];
    get marks() { return this.hasAttribute("marks") ? this.getAttribute("marks").split(",").map((day) => day.trim()).filter(Boolean) : []; }
    set marks(days) { this.setAttribute("marks", [...days].join(",")); }
    /** Bars under the days: [{ from, to, label, tone }]. */
    get events() { return this._events || []; }
    set events(list) { this._events = [...(list || [])]; if (this._ready) this.draw(); }
    build() {
      this.view = monthView(this, () => ({ value: this.range ? "" : this.value, month: this.month || (this.range ? this.from : ""), min: this.min, max: this.max, marks: this.marks, events: this.events, range: this.range ? { from: this.from, to: this.to } : null }), (day) => {
        const month = day.slice(0, 7), was = this.month || ((this.range ? this.from : this.value) || isoDay(new Date())).slice(0, 7);
        this.month = month;
        if (month !== was) this.tell("month", { month });
        if (this.range) {
          const { from, to } = nextRange(this, day);
          this.from = from; this.to = to;
          return void this.tell("change", { from, to });
        }
        if (day === this.value) return;
        this.value = day;
        this.tell("change", { value: day });
      }, (month) => {
        this.month = month;
        this.tell("month", { month });
      });
    }
    draw() { this.view(); }
  }
  reflect(Calendar, ["value", "month", "min", "max", "from", "to"], ["range"]);
  define("ui-calendar", Calendar);
})();
