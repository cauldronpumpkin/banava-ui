/* Banava UI, Deck set. <ui-timer> 1.0.0. How to use it: spec/notes/timer.md */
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
  /* icons: play pause refresh flag */
  // Deck's icons: one firm line with square ends and sharp corners, like the edge of a plate. The icon of what is
  // chosen has a heavier line.
  const ICONS = {
    play: '<path d="M7.5 4.8v14.4L19 12z"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h14l-3.5 5 3.5 5h-14"/>',
    refresh: '<path d="M19.8 13a8 8 0 1 1-2.5-7L20 8.5M20.5 3.5v5h-5"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>',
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

  style("deck-timer", timerStyle + `
ui-timer svg{filter:drop-shadow(0 4px 0 var(--deck-side))}
ui-timer>[data-ui="keys"]{gap:16px}
ui-timer[data-done] path[data-part="done"]{opacity:0}
ui-timer[data-done] path[data-part="way"]{stroke:var(--deck-good)}
ui-timer [data-ui="reset"],ui-timer [data-ui="lap"]{width:56px;height:53px;margin-bottom:3px}
ui-timer [data-ui="go"]{min-height:53px;margin-bottom:3px}
ui-timer [data-ui="laps"]>li{padding:0 10px}`);

  class Timer extends SharedTimer {}
  define("ui-timer", Timer);
})();
