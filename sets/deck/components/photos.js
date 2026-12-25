/* Banava UI, Deck set. <ui-photos> 1.0.0. How to use it: spec/notes/photos.md */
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
  /* icons: close */
  // Deck's icons: one firm line with square ends and sharp corners, like the edge of a plate. The icon of what is
  // chosen has a heavier line.
  const ICONS = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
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
  /* photos */
  // Pictures in a grid. A tap opens one over the whole screen, to swipe through and to zoom. The app's own <img> stay as they are.
  const photosStyle = `
ui-photos{display:grid;grid-template-columns:repeat(var(--_cols,3),minmax(0,1fr));gap:5px;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-photos>img{display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:${look.small};background:${look.slot};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-user-drag:none}
ui-photos>img:active{opacity:.8}
ui-photos>img:focus-visible{${look.focus}}
ui-photos>[data-ui="view"]{all:unset;position:fixed;z-index:80;inset:0;display:none;grid-template-rows:auto minmax(0,1fr) auto;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;padding:var(--safe-top,env(safe-area-inset-top,0px)) 0 var(--safe-bottom,env(safe-area-inset-bottom,0px));background:var(--ui-bg);color:var(--ui-ink)}
ui-photos>[data-ui="view"][data-shown]{display:grid}
ui-photos [data-ui="top"]{position:relative;z-index:2;display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 14px 8px 20px}
ui-photos [data-ui="count"]{flex:1;font-weight:600;font-variant-numeric:tabular-nums}
ui-photos [data-ui="top"] button{all:unset;position:relative;box-sizing:border-box;display:grid;place-items:center;min-width:48px;height:48px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photos [data-ui="act"]{padding:0 18px;font-weight:600}
${look.knob('ui-photos [data-ui="act"]')}
${look.knob('ui-photos [data-ui="shut"]')}
ui-photos [data-ui="shut"]::before{content:"";width:22px;height:22px;${SIGN}}
ui-photos [data-ui="track"]{display:flex;overflow:auto hidden;scroll-snap-type:x mandatory;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-x}
ui-photos [data-ui="track"]::-webkit-scrollbar{display:none}
ui-photos [data-ui="track"][data-near]{overflow:hidden;touch-action:none}
ui-photos [data-ui="track"]>div{flex:0 0 100%;display:grid;place-items:center;box-sizing:border-box;min-width:0;height:100%;padding:4px 0;overflow:hidden;scroll-snap-align:center;scroll-snap-stop:always}
ui-photos [data-ui="track"] img{display:block;max-width:100%;max-height:100%;min-height:0;object-fit:contain;transform-origin:50% 50%;-webkit-user-drag:none;-webkit-user-select:none;user-select:none}
ui-photos [data-ui="note"]{position:relative;z-index:2;min-height:48px;box-sizing:border-box;padding:12px 24px 16px;text-align:center;text-wrap:balance}
ui-photos [data-ui="note"] b{display:block;font-weight:600}
ui-photos [data-ui="note"] span{color:${look.quiet}}`;

  class SharedPhotos extends UI {
    static observedAttributes = ["label", "columns", "value", "open", "action"];
    get images() { return [...this.children].filter((el) => el.localName === "img" && !el.dataset.ui); }
    get value() { return Math.min(Math.max(0, this.num("value", 0)), Math.max(0, this.images.length - 1)); }
    set value(at) { this.setAttribute("value", at); }
    build() {
      this.setAttribute("role", "group");
      this.view = this.part("div", "view", { role: "dialog", "aria-modal": "true", tabindex: "-1" });
      if (this.view.showPopover) this.view.popover = "manual";
      const top = this.part("div", "top");
      this.count = this.part("span", "count", { "aria-live": "polite" });
      this.act = this.part("button", "act");
      this.shut = this.part("button", "shut", { "aria-label": "Close", "data-ui-exit": "" });
      setIcon(this.shut, "close");
      this.track = this.part("div", "track");
      this.note = this.part("div", "note");
      top.append(this.count, this.act, this.shut);
      this.view.append(top, this.track, this.note);
      this.append(this.view);
      this.act.addEventListener("click", () => this.tell("action", { index: this.value, image: this.images[this.value] }));
      this.shut.addEventListener("click", () => this.close("button"));
      this.addEventListener("click", (e) => { const at = this.images.indexOf(e.target); if (at >= 0) this.show(at); });
      this.addEventListener("keydown", (e) => {
        const at = this.images.indexOf(e.target);
        if (at >= 0 && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.show(at); }
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (by && this.open) { e.preventDefault(); this.go(this.value + by); }
      });
      let wait = 0;
      this.track.addEventListener("scroll", () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { if (this.open && this.track.clientWidth) this.seen(Math.round(this.track.scrollLeft / this.track.clientWidth)); }); }, { passive: true });
      this.fingers();
      new MutationObserver(() => { this.dress(); if (this.open) { if (this.images.length) this.fill(); else this.close("app"); } }).observe(this, { childList: true });
      this.dress();
    }
    dress() {
      this.images.forEach((img, i) => {
        img.setAttribute("role", "button");
        img.tabIndex = 0;
        if (!img.alt) img.setAttribute("aria-label", `Photo ${i + 1}`);
        img.draggable = false;
        img.decoding = "async";
      });
    }
    show(at = this.value) {
      if (!this.images.length) return;
      this.value = at;
      if (!this.open) { this.open = true; return; }
      this.go(at);
    }
    close(why = "app") { this._why = why; this.open = false; }
    go(at) { this.track.children[at]?.scrollIntoView({ block: "nearest", inline: "center", behavior: calm.matches ? "instant" : "smooth" }); }
    seen(at) {
      if (at === this.value || !this.images[at]) return;
      this.value = at;
      this.tell("slide", { index: at });
    }
    fill() {
      this.track.replaceChildren(...this.images.map((img) => {
        const box = doc.createElement("div"), big = doc.createElement("img");
        big.src = img.dataset.full || img.currentSrc || img.src;
        big.alt = img.alt;
        big.draggable = false;
        big.style.aspectRatio = img.naturalWidth ? `${img.naturalWidth}/${img.naturalHeight}` : "";
        box.append(big);
        return box;
      }));
      this.track.scrollTo({ left: this.value * this.track.clientWidth, behavior: "instant" });
      this.zoom(1, 0, 0);
    }
    zoom(scale, x, y, smooth) {
      const img = this.track.children[this.value]?.firstElementChild;
      if (!img) return;
      const box = this.track, w = Math.max(0, (img.offsetWidth * scale - box.clientWidth) / 2), h = Math.max(0, (img.offsetHeight * scale - box.clientHeight) / 2);
      x = Math.min(w, Math.max(-w, x)); y = Math.min(h, Math.max(-h, y));
      this._near = { scale, x, y };
      this.track.toggleAttribute("data-near", scale > 1.01);
      img.style.transition = smooth && !calm.matches ? "transform .28s cubic-bezier(.22,.8,.2,1)" : "";
      img.style.transform = scale > 1.01 ? `translate(${x}px,${y}px) scale(${scale})` : "";
    }
    /** One finger swipes on, or moves a near picture; two zoom; two quick taps go near and back; a pull down closes. */
    fingers() {
      const on = new Map(), track = this.track;
      let start = null, pull = 0, tapped = 0, moved = false;
      const middle = () => { const all = [...on.values()], n = all.length || 1; return { x: all.reduce((s, p) => s + p.x, 0) / n, y: all.reduce((s, p) => s + p.y, 0) / n, far: n > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 }; };
      const again = () => { start = on.size ? { ...middle(), ...this._near, sx: this._near.x, sy: this._near.y, px: middle().x, py: middle().y } : null; };
      track.addEventListener("pointerdown", (e) => {
        on.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (on.size === 1) moved = false;
        if (on.size === 2 || this._near.scale > 1) track.setPointerCapture?.(e.pointerId);
        if (on.size === 2) track.toggleAttribute("data-near", true);
        again();
      });
      track.addEventListener("pointermove", (e) => {
        if (!on.has(e.pointerId) || !start) return;
        on.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const now = middle(), x = now.x - start.px, y = now.y - start.py;
        if (Math.hypot(x, y) > 6) moved = true;
        if (on.size > 1 && start.far) {
          const scale = Math.min(5, Math.max(1, start.scale * now.far / start.far)), box = track.getBoundingClientRect(), cx = start.px - box.left - box.width / 2, cy = start.py - box.top - box.height / 2, by = scale / start.scale;
          this.zoom(scale, cx - (cx - start.sx) * by + x, cy - (cy - start.sy) * by + y);
        } else if (this._near.scale > 1.01) this.zoom(this._near.scale, start.sx + x, start.sy + y);
        else if (y > 8 && y > Math.abs(x) * 1.4) { pull = y; track.style.transform = `translateY(${y}px)`; this.note.style.opacity = Math.max(0, 1 - y / 160); }
      });
      const end = (e) => {
        if (!on.delete(e.pointerId)) return;
        if (this._near.scale <= 1.01) track.toggleAttribute("data-near", false);
        if (pull && !on.size) {
          const far = pull > 110 && e.type === "pointerup";
          pull = 0;
          this.note.style.opacity = "";
          if (far) return this.close("drag");
          const from = track.style.transform;
          track.style.transform = "";
          if (!calm.matches) track.animate?.([{ transform: from }, { transform: "none" }], { duration: 220, easing: "ease-out" });
        }
        if (!on.size && !moved && e.type === "pointerup") {
          if (e.timeStamp - tapped < 320) {
            tapped = 0;
            const box = track.getBoundingClientRect();
            if (this._near.scale > 1.01) this.zoom(1, 0, 0, true);
            else this.zoom(2.5, (box.left + box.width / 2 - e.clientX) * 1.5, (box.top + box.height / 2 - e.clientY) * 1.5, true);
          } else tapped = e.timeStamp;
        }
        again();
      };
      track.addEventListener("pointerup", end);
      track.addEventListener("pointercancel", end);
      this._near = { scale: 1, x: 0, y: 0 };
    }
    draw(name) {
      const images = this.images, now = images[this.value];
      this.style.setProperty("--_cols", Math.min(6, Math.max(1, this.num("columns", 3))));
      this.setAttribute("aria-label", this.label || "Photos");
      this.view.setAttribute("aria-label", this.label || "Photo");
      this.count.textContent = `${this.value + 1} of ${images.length}`;
      this.act.hidden = !this.action;
      this.act.style.display = this.action ? "" : "none";
      this.act.textContent = this.action;
      const title = doc.createElement("b"), more = doc.createElement("span");
      title.textContent = now?.alt || "";
      more.textContent = now?.dataset.note || "";
      this.note.replaceChildren(title, more);
      if (name === "value" && this.open) this.zoom(1, 0, 0);
      const shown = !!this._end;
      if (this.open === shown) return;
      if (this.open && now) {
        this.view.toggleAttribute("data-shown", true);
        try { this.view.showPopover?.(); } catch { /* already in front */ }
        this._end = layer(this.view, (why) => this.close(why));
        this.fill();
        this.view.focus({ preventScroll: true });
        // The picture grows out of its place in the grid.
        const box = now.getBoundingClientRect(), big = this.track.children[this.value]?.firstElementChild, to = big?.getBoundingClientRect();
        if (!calm.matches && this.view.animate) {
          this.view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
          if (to?.width) big.animate([{ transform: `translate(${box.left + box.width / 2 - to.left - to.width / 2}px,${box.top + box.height / 2 - to.top - to.height / 2}px) scale(${box.width / to.width})` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.22,.8,.2,1)" });
        }
        this.tell("open", { index: this.value });
      } else if (!this.open && shown) {
        const why = this._why || "app", end = this._end;
        this._why = ""; this._end = null;
        end(why === "back");
        const gone = () => { if (this._end) return; this.track.style.transform = ""; try { this.view.hidePopover?.(); } catch { /* already hidden */ } this.view.toggleAttribute("data-shown", false); this.track.replaceChildren(); };
        const leave = calm.matches || !this.view.animate ? null : this.view.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" });
        if (leave) leave.onfinish = () => { gone(); leave.cancel(); }; else gone();
        this.tell("close", { why });
      }
    }
  }
  reflect(SharedPhotos, ["label", "columns", "action"], ["open"]);
  /* end photos */
  /* component */

  style("deck-photos", photosStyle + `
ui-photos{gap:10px 8px}
ui-photos>img{border-radius:10px;box-shadow:${slab("var(--deck-side)","var(--deck-edge)",3,2)};margin-bottom:3px;transition:translate .34s var(--deck-spring),box-shadow .2s}
ui-photos>img:active{opacity:1;translate:0 3px;box-shadow:${slab("var(--deck-side)","var(--deck-edge)",0,2)};transition-duration:.05s}
@media (prefers-reduced-motion:reduce){ui-photos>img{transition:none}}`);

  class Photos extends SharedPhotos {}
  define("ui-photos", Photos);
})();
