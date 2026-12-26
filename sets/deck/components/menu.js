/* Banava UI, Deck set. <ui-menu> 1.0.0. How to use it: spec/notes/menu.md */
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
  /* icons */
  // Deck's icons: one firm line with square ends and sharp corners, like the edge of a plate. The icon of what is
  // chosen has a heavier line.
  const ICONS = {
    play: '<path d="M7.5 4.8v14.4L19 12z"/>',
    plus: '<path d="M12 4.5v15M4.5 12h15"/>',
    minus: '<path d="M4.5 12h15"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    today: '<path d="M3.5 6h17v14.5h-17zM3.5 11h17M8 3.5V6M16 3.5V6M8 15.5h3"/>',
    list: '<path d="M9 6h11.5M9 12h11.5M9 18h11.5M3.5 6H5M3.5 12H5M3.5 18H5"/>',
    chart: '<path d="M3 20.5h18M6.5 16v-3.5M12 16V4.5M17.5 16V9"/>',
    settings: '<path d="M2.5 7.5h9M18.5 7.5h3M2.5 16.5h3M12.5 16.5h9"/><circle cx="15" cy="7.5" r="3.2"/><circle cx="9" cy="16.5" r="3.2"/>',
    clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 6.5V12l4 2.5"/>',
    bell: '<path d="M6 17V8l3-4h6l3 4v9M3.5 17h17M10 20.8h4"/>',
    trash: '<path d="M3.5 6.5h17M9 6.5v-3h6v3M5.8 6.5l1 14h10.4l1-14M10 10.5v6M14 10.5v6"/>',
    edit: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM13.5 7l3.5 3.5"/>',
    music: '<path d="M9.5 17.5V5.5L20 3.5v12"/><circle cx="6.7" cy="17.5" r="2.8"/><circle cx="17.2" cy="15.5" r="2.8"/>',
    book: '<path d="M12 6.5C10 4.8 7 4.3 3 4.5v14c4-.2 7 .3 9 2 2-1.7 5-2.2 9-2v-14c-4-.2-7 .3-9 2zM12 6.5v14"/>',
    beat: '<path d="M9 3.5h6l4 17H5zM6.5 14.5h11M12 14.5L18.5 6"/>',
    eye: '<path d="M2.5 12C5 7.8 8.2 5.8 12 5.8s7 2 9.5 6.2c-2.5 4.2-5.7 6.2-9.5 6.2S5 16.2 2.5 12z"/><circle cx="12" cy="12" r="2.9"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
    up: '<path d="M4.5 15.5L12 8l7.5 7.5"/>',
    down: '<path d="M4.5 8.5L12 16l7.5-7.5"/>',
    more: '<path fill="#000" stroke="none" d="M3 10.2h3.6v3.6H3zM10.2 10.2h3.6v3.6h-3.6zM17.4 10.2H21v3.6h-3.6z"/>',
    menu: '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.5 15.5l5.5 5.5"/>',
    home: '<path d="M3.5 11L12 3.5l8.5 7.5M5.5 9.5v11h13v-11M12 20.5v-6"/>',
    user: '<circle cx="12" cy="8" r="4.2"/><path d="M4.5 20.5v-1.5l3-4.5h9l3 4.5v1.5"/>',
    people: '<circle cx="9" cy="8" r="3.7"/><path d="M2.5 20.5v-1.5l2.5-4.5h8l2.5 4.5v1.5M16 4.5a3.7 3.7 0 0 1 0 7M18.5 14.5l3 4.5v1.5"/>',
    heart: '<path d="M12 20.3C6 16.3 3 12.8 3 9.2a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 3.6-3 7.1-9 11.1z"/>',
    star: '<path d="M12 3l2.7 6 6.3.7-4.7 4.3 1.3 6.3L12 17.2l-5.6 3.1L7.7 14 3 9.7 9.3 9z"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h14l-3.5 5 3.5 5h-14"/>',
    tag: '<path d="M3.5 3.5H12l8.5 8.5-8.5 8.5L3.5 12zM8 8h.2"/>',
    folder: '<path d="M3 19.5V5h6.5l2.5 3h9v11.5zM3.5 11.5h17"/>',
    file: '<path d="M5.5 3.5H14l4.5 4.5v12.5h-13zM13.5 3.5v5h5M9 13h6M9 16.5h6"/>',
    image: '<path d="M3.5 4.5h17v15h-17zM4 16.5l4.5-5 4 4 3-3 4.5 4.5M15 8.5h.5"/>',
    camera: '<path d="M3 7.5h4.5l1.7-3h5.6l1.7 3H21v12H3z"/><circle cx="12" cy="13" r="3.7"/>',
    mic: '<path d="M9 3.5h6v10.5H9zM5 11.5V17h14v-5.5M12 17v4M8.5 21h7"/>',
    phone: '<path d="M7 2.5h10v19H7zM11 18h2"/>',
    mail: '<path d="M3 5.5h18v13.5H3zM3 6l9 7.5L21 6"/>',
    chat: '<path d="M3.5 4.5h17v12.5H12l-4.5 4v-4h-4zM8 9h8M8 12.7h5"/>',
    send: '<path d="M21 3L3 10l7 4 4 7zM10 14L21 3"/>',
    share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M7.5 11.5H5v9h14v-9h-2.5"/>',
    download: '<path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5M4 16v4.5h16V16"/>',
    link: '<path d="M9.5 14.5l5-5M11 6.5l1.8-1.8a4.6 4.6 0 0 1 6.5 6.5L17.5 13M13 17.5l-1.8 1.8a4.6 4.6 0 0 1-6.5-6.5L6.5 11"/>',
    copy: '<path d="M9 9h11.5v11.5H9zM15.5 5.5v-2h-12v12h2"/>',
    lock: '<path d="M4.5 10.5h15v10h-15zM8 10.5V4h8v6.5M12 14.5v2"/>',
    info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.5M12 7.3v.4"/>',
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
    refresh: '<path d="M19.8 13a8 8 0 1 1-2.5-7L20 8.5M20.5 3.5v5h-5"/>',
    filter: '<path d="M3 6h18M6.5 12h11M10 18h4"/>',
    pin: '<path d="M12 21.5C7.5 16.7 5 13.2 5 10a7 7 0 0 1 14 0c0 3.2-2.5 6.7-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
    cart: '<path d="M2.5 4H5l2.5 12h11L21 7.5H6"/><path fill="#000" stroke="none" d="M7.5 18.5h3v3h-3zM15.5 18.5h3v3h-3z"/>',
    money: '<path d="M2.5 6h19v12h-19zM6 12h.2M17.8 12h.2"/><circle cx="12" cy="12" r="2.8"/>',
    bolt: '<path d="M13.5 2.5L5 13.5h6.5l-1 8 8.5-11h-6.5z"/>',
    drop: '<path d="M12 3c4.3 4.7 6.5 8.2 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 11.2 7.7 7.7 12 3zM9 14.5a3 3 0 0 0 3 3"/>',
    fire: '<path d="M12 3c1 4 6.5 6 6.5 11.5a6.5 6.5 0 0 1-13 0c0-2.5 1.2-4.2 2.5-5.5.2 1.8 1 3 2.3 3.5C9.8 9 10.5 6 12 3z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.7M12 18.8v2.7M2.5 12h2.7M18.8 12h2.7M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>',
    stop: '<path d="M6 6h12v12H6z"/>',
    undo: '<path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 0 1 0 10H9.5"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .7 : 0)}" stroke-linecap="square" stroke-linejoin="miter">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* over */
  /** The edges of two more plates beside one that came in from the left. */
  const beside = (far) => `inset -1.25px 0 0 var(--deck-edge),inset 0 1.25px 0 var(--deck-edge),inset 0 -1.25px 0 var(--deck-edge),${far * 4 + 5}px 0 0 -5px var(--deck-side),${far * 4 + 5}px 0 0 -3.75px var(--deck-edge),${far * 8 + 11}px 0 0 -11px var(--deck-under),${far * 8 + 11}px 0 0 -9.75px var(--deck-edge)`;
  // Brings something over the page and takes it away again. away() is how it looks while it waits, as a keyframe.
  const over = (el, { away, rest = { transform: "none" }, time = 420, dismiss, inside, pile }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 200, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
    };
    return {
      get shown() { return !!end; },
      show() {
        if (end) return;
        gone?.();
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = layer(el, dismiss);
        el.scrollTop = 0;
        go([away(), rest], { duration: time, easing: EASE });
        // The plates under it land a moment after it.
        if (pile && !calm.matches) el.animate?.([{ boxShadow: pile(0) }, { boxShadow: pile(0), offset: .35, easing: SPRING }, { boxShadow: pile(1) }], { duration: time + 260 });
        shade(0, 1);
        if (inside) follow(inside());
        el.focus({ preventScroll: true });
      },
      hide(why, from) {
        if (!end) return;
        end(why === "back");
        end = null;
        const done = gone = () => {
          if (gone !== done) return;
          gone = null;
          el.style.transform = "";
          try { el.hidePopover?.(); } catch { /* already hidden */ }
          el.toggleAttribute("data-shown", false);
          dim?.cancel();
        };
        const leaving = go([from ? { transform: from } : rest, away()], { duration: 190, easing: "cubic-bezier(.45,0,.85,.6)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 380, easing: SPRING }); },
      hold() { move?.cancel(); },
    };
  };
  /* end over */
  /* more-menu */
  // hold: a menu that opens by a long press on the thing in it, where the finger is. A tap still does what it did.
  const holdStyle = `
ui-menu[hold]>:not([data-ui]){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
ui-menu[hold][data-press]>:not([data-ui]){scale:.98;transition:scale .4s}`;
  const holdMenu = (el) => {
    let timer = 0, from = null;
    const stop = () => { clearTimeout(timer); timer = 0; from = null; el.toggleAttribute("data-press", false); };
    const open = (x, y) => {
      stop();
      if (el.open) return;
      el._finger = { left: x, right: x, top: y, bottom: y, width: 0, height: 0 };
      el.open = true;
      // Letting go is not a tap, neither on the thing nor beside the menu.
      const eat = (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, free = () => setTimeout(() => removeEventListener("click", eat, true), 60);
      addEventListener("click", eat, true);
      addEventListener("pointerup", free, { once: true, capture: true });
      addEventListener("pointercancel", free, { once: true, capture: true });
    };
    el.addEventListener("pointerdown", (e) => {
      if (!el.hold || el.open || e.button || !el.opener?.contains(e.target)) return;
      stop();
      from = { x: e.clientX, y: e.clientY };
      el.toggleAttribute("data-press", true);
      timer = setTimeout(() => { if (from) open(from.x, from.y); }, 480);
    });
    el.addEventListener("pointermove", (e) => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) stop(); });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, stop);
    addEventListener("scroll", stop, { capture: true, passive: true });
    // The phone's own long press, a mouse's other button, and the keyboard's menu key.
    el.addEventListener("contextmenu", (e) => {
      if (!el.hold || !el.opener?.contains(e.target)) return;
      e.preventDefault();
      if (from) return; // The finger is still down: the timer opens it.
      const box = el.opener.getBoundingClientRect();
      open(e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height / 2);
      if (e.pointerType !== "touch") dispatchEvent(new Event("pointercancel"));
    });
  };
  /* end more-menu */
  /* component */

  // A plate that opens out of the corner by its button, or from under the finger that held the thing; its lines are dealt onto it.
  style("deck-menu", `
ui-menu{position:relative;display:inline-block}
[data-deck-menu]:not(#_):not(#_){display:none;position:fixed;z-index:70;inset:auto;margin:0;box-sizing:border-box;min-width:228px;max-width:min(300px,calc(100vw - 24px));max-height:calc(100vh - 34px - var(--safe-top,0px) - var(--safe-bottom,0px));overflow:hidden auto;border:0;border-radius:14px;padding:5px;background:var(--deck-top);color:var(--ui-ink);font:530 calc(var(--ui-text)*1.0625)/1.2 var(--ui-font);letter-spacing:0;box-shadow:var(--deck-two);outline:0;-webkit-user-select:none;user-select:none}
[data-deck-menu]:not(#_):not(#_)[data-shown]{display:block}
[data-deck-menu]:not(#_):not(#_)::backdrop{background:transparent}
[data-deck-menu]:not(#_):not(#_)>button{all:unset;display:flex;align-items:center;gap:13px;box-sizing:border-box;width:100%;min-height:49px;padding:0 16px 0 12px;border-radius:9px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
[data-deck-menu]:not(#_):not(#_)>button::before{content:"";flex:none;width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-deck-menu]:not(#_):not(#_)>button:not([data-icon])::before{display:none}
[data-deck-menu]:not(#_):not(#_)>button:active{background:var(--ui-primary);color:var(--ui-on-primary)}
[data-deck-menu]:not(#_):not(#_)>button:focus-visible{outline:3px solid var(--deck-deep);outline-offset:-3px}
[data-deck-menu]:not(#_):not(#_)>button[data-tone="danger"]:not(:active){color:var(--deck-bad)}
[data-deck-menu]:not(#_):not(#_)>button:disabled{opacity:.45;pointer-events:none}
[data-deck-menu]:not(#_):not(#_)>hr{margin:5px 12px;border:0;border-top:1.25px solid var(--ui-line)}
${holdStyle}`);

  class Menu extends UI {
    static observedAttributes = ["open", "label", "hold"];
    build() {
      // The one component that moves the app's buttons: into its list, once. Ids and listeners stay.
      this.box = this.part("div", "menu-list", { role: "menu", "data-ui-holds": "", "data-deck-menu": "" });
      this.append(this.box);
      this.take();
      this.motion = over(this.box, { away: () => ({ transform: `translateY(${this._above ? 18 : -18}px) scale(.84)`, opacity: 0 }), rest: { transform: "none", opacity: 1 }, time: 300, inside: () => (this._above ? [...this.box.children].reverse() : [...this.box.children]), dismiss: (why) => { this._why = why; this.open = false; } });
      this.addEventListener("click", (e) => {
        const item = e.target.closest?.("button[value]");
        if (item && this.box.contains(item)) {
          this.open = false;
          this.tell("change", { value: item.value });
        } else if (!this.hold && (e.target === this || this.opener?.contains(e.target))) this.open = !this.open;
      });
      holdMenu(this);
      this.box.addEventListener("keydown", (e) => {
        const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        const all = [...this.box.querySelectorAll("button:not(:disabled)")];
        all[(all.indexOf(doc.activeElement) + by + all.length) % all.length]?.focus();
      });
    }
    take() {
      this.box.replaceChildren(...[...this.children].filter((el) => el.matches("button[value],hr")));
      this.opener = [...this.children].find((el) => el !== this.box);
      this.opener?.setAttribute("aria-haspopup", "menu");
    }
    mended() { this.take(); }
    /** Below the opener if it fits, above if not, and it grows out of that corner. */
    place() {
      const at = this.hold && this._finger || (this.opener || this).getBoundingClientRect();
      const w = this.box.offsetWidth, h = this.box.offsetHeight;
      const right = at.left + at.width / 2 > innerWidth / 2;
      const top = bar("top") + 12, end = innerHeight - bar("bottom") - 12;
      const above = at.bottom + 8 + h > end && at.top - 8 - h > top;
      const x = Math.min(innerWidth - w - 12, Math.max(12, right ? at.right - w : at.left));
      const y = Math.min(end - h, Math.max(top, above ? at.top - 8 - h : at.bottom + 8));
      Object.assign(this.box.style, { left: `${x}px`, top: `${y}px`, transformOrigin: `${right ? "88%" : "12%"} ${above ? "100%" : "0%"}` });
      this._above = above;
    }
    draw() {
      this.box.setAttribute("aria-label", this.label || "Menu");
      this.box.querySelectorAll("button").forEach((el) => { el.type = "button"; el.setAttribute("role", "menuitem"); if (el.dataset.icon) setIcon(el, el.dataset.icon); });
      this.opener?.setAttribute("aria-expanded", this.open);
      if (this.open === this.motion.shown) return;
      if (this.open) {
        this.box.toggleAttribute("data-shown", true);
        try { this.box.showPopover?.(); } catch { /* already in front */ }
        this.place();
        this.motion.show();
        this.tell("open");
      } else {
        const why = this._why || "choice";
        this._why = "";
        this.motion.hide(why);
        this.tell("close", { why });
      }
    }
  }
  reflect(Menu, ["label"], ["open", "hold"]);
  define("ui-menu", Menu);
})();
