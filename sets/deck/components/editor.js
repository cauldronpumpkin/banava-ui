/* Banava UI, Deck set. <ui-editor> 1.0.0. How to use it: spec/notes/editor.md */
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
  /* icons: list check undo */
  // Deck's icons: one firm line with square ends and sharp corners, like the edge of a plate. The icon of what is
  // chosen has a heavier line.
  const ICONS = {
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    list: '<path d="M9 6h11.5M9 12h11.5M9 18h11.5M3.5 6H5M3.5 12H5M3.5 18H5"/>',
    undo: '<path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 0 1 0 10H9.5"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .7 : 0)}" stroke-linecap="square" stroke-linejoin="miter">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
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
  /* editor */
  // Writing with bold, headings and lists. The app's own <div contenteditable> holds the text.
  const editorStyle = `
ui-editor{position:relative;z-index:0;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.5 var(--ui-font)}
ui-editor>[data-ui="label"]{display:block;margin:0 3px 5px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600;line-height:1.35}
ui-editor>[data-ui="label"]:empty{display:none}
ui-editor>[data-ui="tools"]{position:sticky;z-index:2;top:calc(var(--safe-top,env(safe-area-inset-top,0px)) + 4px);display:flex;gap:4px;margin-bottom:8px;padding:5px;overflow:auto hidden;scrollbar-width:none;background:var(--ui-bg)}
ui-editor>[data-ui="tools"]::-webkit-scrollbar{display:none}
ui-editor [data-ui="tool"]{all:unset;position:relative;box-sizing:border-box;flex:1 0 44px;display:grid;place-items:center;height:46px;max-width:76px;font:700 20px/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-editor [data-ui="tool"][data-icon]::before{content:"";width:23px;height:23px;${SIGN}}
ui-editor [data-ui="tool"][data-do="italic"]{font-style:italic;font-weight:600}
ui-editor [data-ui="tool"][data-do="italic"]>span{padding-right:2px}
${look.key('ui-editor [data-ui="tool"]', '[aria-pressed="true"]')}
ui-editor>[contenteditable]{position:relative;z-index:1;display:block;box-sizing:border-box;min-height:calc(var(--_lines,5)*1.5em + 33px);margin:0;padding:15px 16px 18px;outline:0;caret-color:${look.ac};font:${look.plain} max(16px,calc(var(--ui-text)*1.0625))/1.5 var(--ui-font);overflow-wrap:anywhere;white-space:pre-wrap;-webkit-user-select:text;user-select:text}
ui-editor>[contenteditable][data-empty]::before{content:attr(data-_hint);position:absolute;color:${look.quiet};pointer-events:none}
ui-editor>[contenteditable]>*{margin:0 0 .55em}
ui-editor>[contenteditable]>:last-child{margin-bottom:0}
ui-editor>[contenteditable] h3{${look.title(22)};margin-top:.3em}
ui-editor>[contenteditable] :is(ul,ol){padding:0 0 0 26px;list-style:none}
ui-editor>[contenteditable] li{position:relative;margin:.22em 0;min-height:1.5em}
ui-editor>[contenteditable] ul>li::before{content:"";position:absolute;left:-19px;top:.62em;width:7px;height:7px;border-radius:50%;background:${look.ac}}
ui-editor>[contenteditable] ul[data-check]{padding-left:36px}
ui-editor>[contenteditable] ul[data-check]>li{min-height:34px;padding-top:4px;margin:2px 0}
ui-editor>[contenteditable] ul[data-check]>li::before{left:-36px;top:4px;box-sizing:border-box;width:25px;height:25px;border:2px solid ${look.mid};border-radius:${look.small};background:none;cursor:pointer}
ui-editor>[contenteditable] ul[data-check]>li[data-done]::before{border-color:${look.pick};background:${look.pick}}
ui-editor>[contenteditable] ul[data-check]>li[data-done]::after{content:"";position:absolute;left:-29px;top:9px;width:11px;height:7px;border:solid ${look.onPick};border-width:0 0 2.5px 2.5px;rotate:-45deg;pointer-events:none}
ui-editor>[contenteditable] ul[data-check]>li[data-done]{color:${look.quiet};text-decoration:line-through 1.5px}
ui-editor>[data-ui="box"]{position:absolute;z-index:0;inset:var(--_top,0) 0 var(--_low,0);pointer-events:none}
${look.box('ui-editor>[data-ui="box"]', 'ui-editor:has(>[contenteditable]:focus)>[data-ui="box"]', "ui-editor[data-never]>i")}
ui-editor>[data-ui="help"]{margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.35}
ui-editor>[data-ui="help"]:empty{display:none}`;

  class SharedEditor extends UI {
    static needs = "[contenteditable]";
    static observedAttributes = ["label", "hint", "placeholder", "tools", "lines"];
    get area() { return this.querySelector(":scope>[contenteditable]"); }
    build() {
      this.name = this.part("span", "label");
      this.bar = this.part("div", "tools", { role: "toolbar" });
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.help = this.part("div", "help");
      this.prepend(this.name, this.bar);
      this.append(this.box, this.help);
      // A press on a tool must not take the caret away.
      this.bar.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); });
      this.bar.addEventListener("mousedown", (e) => e.preventDefault());
      this.bar.addEventListener("click", (e) => { const tool = e.target.closest("button"); if (tool) this.do(tool.dataset.do); });
      doc.addEventListener("selectionchange", () => { if (this.isConnected && this.area?.contains(getSelection().anchorNode)) { this._range = getSelection().getRangeAt(0).cloneRange(); this.state(); } });
      if (globalThis.ResizeObserver) this.sizes = new ResizeObserver(() => this.fit());
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const area = this.area;
      if (!area || area === this._wired) return;
      this._wired = area;
      this.sizes?.disconnect();
      this.sizes?.observe(area);
      area.setAttribute("role", "textbox");
      area.setAttribute("aria-multiline", "true");
      doc.execCommand?.("defaultParagraphSeparator", false, "p");
      area.addEventListener("input", () => { this.tidy(); this.state(); });
      // Only the words come along from elsewhere, not their looks.
      area.addEventListener("paste", (e) => { e.preventDefault(); doc.execCommand("insertText", false, e.clipboardData?.getData("text/plain") || ""); });
      area.addEventListener("drop", (e) => e.preventDefault());
      area.addEventListener("click", (e) => {
        const li = e.target.closest?.("ul[data-check]>li");
        if (!li || e.clientX > li.getBoundingClientRect().left - 2) return;
        li.toggleAttribute("data-done");
        this.said();
      });
      area.addEventListener("keydown", (e) => {
        // Enter in a heading goes on with normal text.
        if (e.key === "Enter" && !e.shiftKey && this.block("h3") && this.atEnd()) { e.preventDefault(); doc.execCommand("insertParagraph"); doc.execCommand("formatBlock", false, "p"); }
      });
      this.tidy();
    }
    said() { this.area.dispatchEvent(new Event("input", { bubbles: true })); }
    block(tag) { const at = getSelection().anchorNode, el = at?.nodeType === 1 ? at : at?.parentElement, found = el?.closest?.(tag); return this.area.contains(found) && found !== this.area ? found : null; }
    atEnd() { const now = getSelection().getRangeAt(0), rest = now.cloneRange(), h = this.block("h3"); rest.selectNodeContents(h); rest.setStart(now.endContainer, now.endOffset); return !rest.toString(); }
    /** What a tool does, also for buttons of the app: bold, italic, heading, list, check, undo. */
    do(what) {
      const area = this.area;
      if (!area?.isContentEditable) return;
      if (doc.activeElement !== area) {
        area.focus({ preventScroll: true });
        const at = getSelection();
        if (this._range && area.contains(this._range.startContainer)) { at.removeAllRanges(); at.addRange(this._range); } else { at.selectAllChildren(area); at.collapseToEnd(); }
      }
      if (what === "heading") doc.execCommand("formatBlock", false, this.block("h3") ? "p" : "h3");
      else if (what === "list" || what === "check") {
        const list = this.block("ul"), check = !!list?.hasAttribute("data-check");
        if (list && check !== (what === "check")) list.toggleAttribute("data-check", !check);
        else {
          if (!list && this.block("h3")) doc.execCommand("formatBlock", false, "p");
          doc.execCommand("insertUnorderedList");
          const made = this.block("ul");
          if (made) {
            made.toggleAttribute("data-check", what === "check");
            // Chrome leaves the list inside the paragraph it was made from.
            const p = made.parentElement;
            if (p !== area && p.matches("p,div") && p.childNodes.length === 1) { const now = getSelection().getRangeAt(0), keep = [now.startContainer, now.startOffset, now.endContainer, now.endOffset]; p.replaceWith(made); getSelection().setBaseAndExtent(...keep); }
          }
        }
        if (!this.block("ul")) this.area.querySelectorAll("p li,p p").forEach((el) => el.replaceWith(...el.childNodes));
      } else doc.execCommand(what);
      this.said();
    }
    /** Keeps the text in paragraphs, headings and lists. */
    tidy() {
      const area = this.area;
      area.querySelectorAll("li[data-done]").forEach((li) => { if (!li.parentElement.matches("[data-check]")) li.removeAttribute("data-done"); });
      // A new line under a done thing isn't done.
      const li = this._ready && doc.activeElement === area && this.block("li");
      if (li && !li.textContent && li.previousElementSibling) li.removeAttribute("data-done");
      area.toggleAttribute("data-empty", !area.textContent.trim() && !area.querySelector("li,h3"));
    }
    state() {
      const on = (what) => { try { return doc.queryCommandState(what); } catch { return false; } }, list = this.block("ul"), title = !!this.block("h3");
      const now = { bold: !title && on("bold"), italic: on("italic"), heading: title, list: !!list && !list.hasAttribute("data-check"), check: !!list?.hasAttribute("data-check") };
      for (const tool of this.bar.children) if (tool.dataset.do in now) tool.setAttribute("aria-pressed", now[tool.dataset.do]);
    }
    /** Copies only what the tools can make, so the text is safe to save and to show again. */
    static clean(from, to) {
      const kinds = { B: "strong", STRONG: "strong", I: "em", EM: "em", H1: "h3", H2: "h3", H3: "h3", H4: "h3", UL: "ul", OL: "ul", LI: "li", P: "p", DIV: "p", BR: "br" };
      for (const node of from.childNodes) {
        if (node.nodeType === 3) { to.append(node.data); continue; }
        if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG)$/i.test(node.nodeName)) continue;
        const heavy = node.nodeName === "SPAN" && +node.style?.fontWeight >= 600, slanted = node.nodeName === "SPAN" && node.style?.fontStyle === "italic", kind = heavy ? "strong" : slanted ? "em" : kinds[node.nodeName];
        const out = kind ? doc.createElement(kind) : to;
        if (kind === "ul" && node.hasAttribute("data-check")) out.setAttribute("data-check", "");
        if (kind === "li" && node.hasAttribute("data-done")) out.setAttribute("data-done", "");
        SharedEditor.clean(node, out);
        if (kind) to.append(out);
      }
      return to;
    }
    /** The text as plain HTML: p, h3, ul, li, strong, em. */
    get value() { return !this.area || this.area.hasAttribute("data-empty") ? "" : SharedEditor.clean(this.area, doc.createElement("div")).innerHTML; }
    set value(html) {
      if (!this._ready) { this.setAttribute("data-_value", html); return; }
      const page = new DOMParser().parseFromString(String(html ?? ""), "text/html");
      this.area.replaceChildren(...SharedEditor.clean(page.body, doc.createElement("div")).childNodes);
      this._range = null;
      this.tidy();
    }
    /** Only the words, for a preview or a search. */
    get text() { return this.area?.innerText.trim() || ""; }
    fit() {
      const area = this.area;
      if (!area) return;
      this.style.setProperty("--_top", `${area.offsetTop}px`);
      this.style.setProperty("--_low", `${this.offsetHeight - area.offsetTop - area.offsetHeight}px`);
    }
    draw(name) {
      const area = this.area;
      if (!area) return;
      if (this.hasAttribute("data-_value")) { const html = this.getAttribute("data-_value"); this.removeAttribute("data-_value"); this.value = html; }
      this.name.textContent = this.label;
      this.help.textContent = this.hint;
      this.style.setProperty("--_lines", Math.max(1, this.num("lines", 5)));
      area.setAttribute("aria-label", this.label || "Text");
      area.setAttribute("data-_hint", this.placeholder);
      this.bar.setAttribute("aria-label", "Style of the text");
      const all = { bold: ["Bold", "B"], italic: ["Italic", "I"], heading: ["Heading", "H"], list: ["List", "", "list"], check: ["Checklist", "", "check"], undo: ["Undo", "", "undo"] }, wanted = (this.tools || Object.keys(all).join(" ")).split(/\s+/).filter((one) => all[one]);
      if (name === "tools" || !this.bar.childElementCount) this.bar.replaceChildren(...wanted.map((one) => {
        const [label, letter, sign] = all[one], tool = this.part("button", "tool", { "aria-label": label, "data-do": one });
        if (sign) { tool.dataset.icon = sign; setIcon(tool, sign, 2); } else { const text = doc.createElement("span"); text.textContent = letter; tool.append(text); }
        if (one !== "undo") tool.setAttribute("aria-pressed", "false");
        return tool;
      }));
      this.tidy();
      this.fit();
    }
  }
  reflect(SharedEditor, ["label", "hint", "placeholder", "tools", "lines"]);
  /* end editor */
  /* component */

  style("deck-editor", editorStyle + `
ui-editor>[data-ui="tools"]{gap:7px;background:var(--deck-page);padding:6px 2px 9px}
ui-editor>[data-ui="box"]{margin-bottom:4px}
ui-editor>[contenteditable] ul>li::before{border-radius:2px}`);

  class Editor extends SharedEditor {}
  define("ui-editor", Editor);
})();
