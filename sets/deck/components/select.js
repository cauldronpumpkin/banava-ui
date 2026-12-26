/* Banava UI, Deck set. <ui-select> 1.0.0. How to use it: spec/notes/select.md */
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
  /* icons: down check close warn */
  // Deck's icons: one firm line with square ends and sharp corners, like the edge of a plate. The icon of what is
  // chosen has a heavier line.
  const ICONS = {
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    down: '<path d="M4.5 8.5L12 16l7.5-7.5"/>',
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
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
  /* panel */
  // A panel that comes up from the bottom as the top plate of a pile; the two under it show along its upper edge and
  // land a moment later. What it holds is dealt onto it. A short bar shows that it can be pulled.
  const pile = (far) => `0 60px 0 var(--ui-raised),inset 0 1.25px 0 var(--deck-edge),0 ${-far * 4 - 5}px 0 -5px var(--deck-side),0 ${-far * 4 - 5}px 0 -3.75px var(--deck-edge),0 ${-far * 8 - 11}px 0 -11px var(--deck-under),0 ${-far * 8 - 11}px 0 -9.75px var(--deck-edge)`;
  style("deck-panel", `
[data-deck-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 34px);max-height:calc(100dvh - var(--safe-top,0px) - 34px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:20px 20px 0 0;padding:0 20px 24px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:${pile(1)};outline:0}
[data-deck-panel]:not(#_)[data-shown]{display:block}
${veil("[data-deck-panel]:not(#_)","rgb(4 5 6/.68)")}
[data-ui="deck-head"]:not(#_){position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:12px;margin:0 -20px 14px;padding:24px 16px 10px 20px;border-radius:20px 20px 0 0;background:linear-gradient(var(--deck-edge) 0 0) 50% 10px/38px 4px no-repeat var(--ui-raised);box-shadow:inset 0 1.25px 0 var(--deck-edge);touch-action:none;cursor:grab}
[data-ui="deck-title"]:not(#_){flex:1;min-width:0;margin:0;font:660 23px/1.25 var(--ui-font);letter-spacing:-.02em;color:inherit;overflow-wrap:break-word}
[data-ui="deck-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .34s var(--deck-spring),box-shadow .2s}
[data-ui="deck-close"]:not(#_)::before{content:"";width:21px;height:21px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="deck-close"]:not(#_):active{translate:0 3px;box-shadow:var(--deck-one-down);transition-duration:.05s}
[data-ui="deck-close"]:not(#_):focus-visible{outline:3px solid var(--deck-deep);outline-offset:4px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "deck-head");
    const title = make("h2", "deck-title");
    const close = make("button", "deck-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 2.1);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-deck-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { away: () => ({ transform: `translateY(${el.offsetHeight + 40}px)` }), dismiss, pile, inside: () => [...el.children].filter((one) => one !== head).flatMap((one) => (one.children.length > 1 && el.children.length < 4 ? [...one.children] : [one])) });
    let from = null, last = 0, time = 0, speed = 0, pull = 0;
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.button) return;
      from = { y: e.clientY, id: e.pointerId };
      last = e.clientY; time = e.timeStamp; speed = 0;
      head.setPointerCapture?.(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      speed = (e.clientY - last) / Math.max(1, e.timeStamp - time);
      last = e.clientY; time = e.timeStamp;
      const y = e.clientY - from.y;
      pull = y > 0 ? y : y / 8;
      motion.hold();
      el.style.transform = `translateY(${pull}px)`;
    });
    const up = (e) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      el.style.transform = "";
      if (e.type === "pointerup" && (speed > .5 || pull > el.offsetHeight * .35)) return dismiss("drag");
      if (pull) motion.settle(`translateY(${pull}px)`);
      pull = 0;
    };
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    return {
      get shown() { return motion.shown; },
      name(text) { title.textContent = text; el.setAttribute("aria-label", text || "Panel"); },
      show() { motion.show(); },
      hide(why) { const at = pull; pull = 0; motion.hide(why, at ? `translateY(${at}px)` : ""); },
    };
  };
  /* end panel */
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
  /* more-select */
  // <select multiple>: several choices, ticked one by one. And a box to search in when the list is long.
  const severalStyle = `
ui-select>select[multiple] option,ui-select>select[multiple] optgroup{display:none}
ui-select>[data-ui="chosen"]{position:absolute;z-index:1;pointer-events:none;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-select>[data-ui="chosen"][data-none]{color:${look.quiet}}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::before{content:"";position:static;order:-1;flex:none;box-sizing:border-box;width:25px;height:25px;border:2px solid ${look.mid};border-radius:${look.small};background:none;clip-path:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button[aria-selected="true"]{color:var(--ui-ink);background:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button[aria-selected="true"]::before{border-color:${look.pick};background:linear-gradient(${look.onPick} 0 0) no-repeat center/0,${look.pick}}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::after{position:absolute;left:var(--_tick,5px);width:16px;height:16px;margin:0;color:${look.onPick};transition:none!important}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{position:relative}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>[data-ui="patch"]{display:none}
[data-ui="choices-find"]:not(#_){position:relative;z-index:1;display:block;margin:0 0 10px}
[data-ui="choices-find"]:not(#_)>input{all:unset;position:relative;z-index:1;box-sizing:border-box;width:100%;height:50px;padding:0 16px;color:var(--ui-ink);caret-color:${look.ac};font:${look.plain} max(16px,var(--ui-text))/1.35 var(--ui-font)}
[data-ui="choices-find"]:not(#_)>input::placeholder{color:${look.quiet};opacity:1}
[data-ui="choices-find"]:not(#_)>input::-webkit-search-cancel-button{display:none}
[data-ui="choices-find"]:not(#_)>i{position:absolute;z-index:-1;inset:0}
[data-ui="choices"]:not(#_):not(#_):not(#_)>[data-ui="nothing"]{padding:22px 16px;color:${look.quiet};text-align:center}
[data-ui="choices"]:not(#_):not(#_):not(#_)>[hidden]{display:none}
[data-ui="choices-done"]:not(#_){all:unset;position:sticky;z-index:3;bottom:0;box-sizing:border-box;display:grid;place-items:center;width:100%;min-height:54px;margin-top:18px;font-size:calc(var(--ui-text)*1.0625);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
${look.solid('[data-ui="choices-done"]:not(#_)')}
${look.box('[data-ui="choices-find"]:not(#_)>i', '[data-ui="choices-find"]:not(#_):focus-within>i', "[data-never]>i")}`;
  const plainWords = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  /** Dresses the list each time it opens. */
  const dressChoices = (el) => {
    const { select, list, sheet } = el, all = [...list.querySelectorAll(":scope>button")];
    list.toggleAttribute("data-several", select.multiple);
    if (select.multiple) list.setAttribute("aria-multiselectable", "true"); else list.removeAttribute("aria-multiselectable");
    if (select.multiple && !el._done) {
      el._done = el.part("button", "choices-done");
      el._done.textContent = "Done";
      el._done.addEventListener("click", () => el.hide("button"));
    }
    if (select.multiple) list.after(el._done); else el._done?.remove();
    if (all.length > 12 && !el._find) {
      const find = el._find = el.part("div", "choices-find"), input = doc.createElement("input"), none = el._nothing = el.part("p", "nothing");
      none.textContent = "Nothing found";
      input.type = "search";
      input.placeholder = "Search";
      input.setAttribute("aria-label", "Search");
      input.autocomplete = "off";
      find.append(doc.createElement("i"), input);
      input.addEventListener("input", () => {
        const word = plainWords(input.value.trim());
        let group = null, some = false;
        for (const one of el.list.children) {
          if (one.localName === "b") { group = one; one.hidden = true; continue; }
          if (one.localName !== "button") continue;
          one.hidden = !!word && !plainWords(one.textContent).includes(word);
          if (!one.hidden) { some = true; if (group) group.hidden = false; }
        }
        el.list.querySelectorAll(':scope>[data-ui="patch"]').forEach((one) => { one.hidden = !!word; });
        none.hidden = some;
        el.sheet.scrollTop = 0;
      });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el.list.querySelector(":scope>button:not([hidden],:disabled)")?.click(); } });
    }
    if (all.length > 12) { list.before(el._find); el._find.lastChild.value = ""; el._nothing.hidden = true; list.append(el._nothing); } else el._find?.remove();
    // Its height stays as the list gets shorter, so the box doesn't move from under the finger.
    sheet.style.minHeight = all.length > 12 ? "min(620px,calc(100dvh - var(--safe-top,0px) - 28px))" : "";
  };
  /** A tap in a list where several can be chosen. */
  const tickChoice = (el, item) => {
    const option = el.select.options[+item.dataset.at];
    option.selected = !option.selected;
    item.setAttribute("aria-selected", option.selected);
    for (const type of ["input", "change"]) el.select.dispatchEvent(new Event(type, { bubbles: true }));
  };
  /** The closed box of such a list says what is chosen. */
  const drawChosen = (el) => {
    const { select } = el;
    if (!select?.multiple) { el._chosen?.remove(); return; }
    // It lies on the select, so it is laid again once that shows, for instance on another tab, and when it changes size.
    if (el._over !== select) { el._over = select; el._fits?.disconnect(); (el._fits = new ResizeObserver(() => drawChosen(el))).observe(select); }
    el._chosen ||= el.part("span", "chosen", { "aria-hidden": "true" });
    if (el._chosen.parentNode !== el) el.append(el._chosen);
    const on = [...select.selectedOptions].map((one) => one.label);
    el._chosen.textContent = on.length ? on.join(", ") : "None";
    el._chosen.toggleAttribute("data-none", !on.length);
    const look = getComputedStyle(select);
    Object.assign(el._chosen.style, { left: `${select.offsetLeft}px`, top: `${select.offsetTop}px`, width: `${select.offsetWidth}px`, height: `${select.offsetHeight}px`, padding: look.padding, font: look.font, lineHeight: look.lineHeight });
  };
  /* end more-select */
  /* component */

  // A plate that opens a pile of choices; the dark plate is carried to the line you pick, and then the list goes.
  style("deck-select", `
ui-select{--_strip:24px;position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-select:not([label]),ui-select[label=""]{--_strip:0px}
ui-select>[data-ui="box"]{position:absolute;top:var(--_strip);left:0;right:0;height:50px;border-radius:12px;background:var(--deck-top);box-shadow:var(--deck-one);pointer-events:none;transition:translate .34s var(--deck-spring),box-shadow .2s var(--deck-ease)}
ui-select:active>[data-ui="box"]{translate:0 3px;transition-duration:.05s;box-shadow:var(--deck-one-down)}
ui-select[error]:not([error=""])>[data-ui="box"]{box-shadow:inset 0 0 0 2.25px var(--deck-bad)}
ui-select>[data-ui="label"]{position:absolute;top:0;left:2px;right:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--deck-quiet);font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:560;line-height:20px;pointer-events:none}
ui-select>[data-ui="sign"]{position:absolute;top:calc(var(--_strip) + 14px);right:14px;width:22px;height:22px;background:var(--deck-quiet);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat;transition:translate .34s var(--deck-spring),box-shadow .2s var(--deck-ease)}
ui-select:active>[data-ui="sign"]{translate:0 3px;transition-duration:.05s}
@media (prefers-reduced-motion:reduce){ui-select>[data-ui]{transition:none!important}}
ui-select>[data-ui="help"]{margin:8px 2px 0;color:var(--deck-quiet);font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-select>[data-ui="help"]:empty{display:block;height:4px;margin:0}
ui-select[error]:not([error=""])>[data-ui="help"]{color:var(--deck-bad);font-weight:620}
ui-select[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-select>select{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:calc(var(--_strip) + 50px);padding:var(--_strip) 46px 1px 15px;color:var(--ui-ink);font:530 max(16px,calc(var(--ui-text)*1.0625))/49px var(--ui-font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-select:has(>select:focus-visible)>[data-ui="box"]{outline:3px solid var(--deck-deep);outline-offset:4px}
ui-select>select:disabled{opacity:.45}
ui-select>select option{color:#17181b;background:#fff}
[data-deck-choices]:not(#_):not(#_){all:unset;position:relative;isolation:isolate;display:grid;gap:6px;margin:0 -4px}
[data-deck-choices]:not(#_):not(#_)>[data-ui="patch"]{position:absolute;z-index:-1;top:0;left:0;right:0;border-radius:12px;background:var(--ui-primary);color:var(--ui-on-primary);box-shadow:var(--deck-main);transition:translate .32s var(--deck-ease)}
[data-deck-choices]:not(#_):not(#_)>button{all:unset;display:flex;align-items:center;gap:12px;box-sizing:border-box;min-height:49px;padding:8px 15px;border-radius:12px;color:var(--ui-ink);font:530 calc(var(--ui-text)*1.0625)/1.3 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .16s}
[data-deck-choices]:not(#_):not(#_)>button>span{flex:1}
[data-deck-choices]:not(#_):not(#_)>button::after{content:"";flex:none;width:21px;height:21px;background:currentColor;opacity:0;transform:translateY(-9px);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-deck-choices]:not(#_):not(#_)>button[aria-selected="true"]{color:var(--ui-on-primary);font-weight:660}
[data-deck-choices]:not(#_):not(#_)>button[aria-selected="true"]::after{opacity:1;transform:none;transition:opacity .1s .1s,transform .34s .1s var(--deck-spring)}
[data-deck-choices]:not(#_):not(#_)>button:not([aria-selected="true"]):active{background:var(--deck-slot)}
[data-deck-choices]:not(#_):not(#_)>button:focus-visible{outline:3px solid var(--deck-deep);outline-offset:4px;outline-offset:2px}
[data-deck-choices]:not(#_):not(#_)>button:disabled{opacity:.45;pointer-events:none}
[data-deck-choices]:not(#_):not(#_)>b{padding:16px 15px 4px;color:var(--deck-quiet);font:640 15px/1.2 var(--ui-font)}
${severalStyle}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::before{border-radius:7px}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{--_tick:19.5px}
@media (prefers-reduced-motion:reduce){[data-deck-choices]:not(#_):not(#_)>button::after,[data-deck-choices]:not(#_):not(#_)>[data-ui="patch"]{transition:none!important}}`);

  class Select extends UI {
    static needs = "select";
    static observedAttributes = ["label", "hint", "error"];
    get select() { return this.querySelector(":scope>select"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.labelText = this.part("span", "label", { "aria-hidden": "true" });
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      setIcon(this.sign, "down");
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box);
      this.append(this.labelText, this.sign, this.help);
      this.wire();
    }
    mended() { this.wire(); }
    /** The app's own <select> stays and holds the value. Only its list is replaced by a panel. */
    wire() {
      const select = this.select;
      if (!select || select === this._wired) return;
      this._wired = select;
      this.panel?.hide("app");
      this.sheet?.remove();
      this.sheet = this.panel = null;
      for (const type of ["input", "change"]) select.addEventListener(type, () => drawChosen(this));
      select.form?.addEventListener("reset", () => setTimeout(() => drawChosen(this)));
      select.addEventListener("mousedown", (e) => { e.preventDefault(); select.focus(); });
      select.addEventListener("click", () => this.show());
      // iPhones open their own list from the touch itself, so there the touch has to be taken.
      let touch = null;
      select.addEventListener("touchstart", (e) => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
      select.addEventListener("touchend", (e) => {
        const end = e.changedTouches[0];
        if (!touch || Math.hypot(end.clientX - touch.x, end.clientY - touch.y) > 10) return;
        e.preventDefault();
        this.show();
      });
      select.addEventListener("keydown", (e) => { if ([" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); this.show(); } });
    }
    /** Everything chosen in a <select multiple>, as values. */
    get values() { return [...this.select.selectedOptions].map((one) => one.value); }
    set values(list) { const on = [].concat(list).map(String); for (const one of this.select.options) one.selected = on.includes(one.value); this.draw(); }
    show() {
      const select = this.select;
      if (select.disabled || this.panel?.shown) return;
      if (!this.sheet) {
        this.sheet = doc.createElement("div");
        this.list = this.part("div", "choices", { role: "listbox", "data-deck-choices": "" });
        this.sheet.append(this.list);
        this.panel = panel(this.sheet, (why) => this.hide(why));
        this.list.addEventListener("click", (e) => {
          const item = e.target.closest("button");
          if (!item) return;
          if (select.multiple) return tickChoice(this, item);
          this.list.querySelectorAll("button").forEach((el) => el.setAttribute("aria-selected", el === item));
          this.mark();
          if (select.selectedIndex !== +item.dataset.at) {
            select.selectedIndex = +item.dataset.at;
            for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, { bubbles: true }));
          }
          setTimeout(() => this.hide("choice"), calm.matches ? 0 : 270);
        });
        this.list.addEventListener("keydown", (e) => {
          const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          const all = [...this.list.querySelectorAll("button:not(:disabled)")];
          all[Math.min(all.length - 1, Math.max(0, all.indexOf(doc.activeElement) + by))]?.focus();
        });
      }
      const items = [];
      let group = null;
      [...select.options].forEach((option, at) => {
        if (option.hidden) return;
        const parent = option.parentElement.localName === "optgroup" ? option.parentElement : null;
        if (parent && parent !== group) { const b = doc.createElement("b"); b.textContent = parent.label; items.push(b); }
        group = parent;
        const item = doc.createElement("button"), text = doc.createElement("span");
        item.type = "button";
        item.dataset.at = at;
        item.disabled = option.disabled;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", option.selected);
        setIcon(item, "check", 2.6);
        text.textContent = option.label;
        item.append(text);
        items.push(item);
      });
      this.patch ||= this.part("span", "patch", { "aria-hidden": "true" });
      this.list.replaceChildren(...items, this.patch);
      dressChoices(this);
      doc.body.append(this.sheet);
      this.panel.name(this.label);
      this.panel.show();
      this.mark(true);
      const on = this.list.querySelector('[aria-selected="true"]');
      if (on && on.offsetTop > this.sheet.clientHeight * .62) this.sheet.scrollTop = on.offsetTop - this.sheet.clientHeight / 2;
    }
    /** The dark plate under the chosen line. It is carried there, and the list closes when it has landed. */
    mark(jump) {
      const on = this.list.querySelector('[aria-selected="true"]');
      this.patch.style.opacity = on ? 1 : 0;
      if (on) settle(this.patch, { translate: `0 ${on.offsetTop}px`, height: `${on.offsetHeight}px` }, jump);
    }
    hide(why) { this.panel?.hide(why); }
    draw() {
      this.labelText.textContent = this.label;
      if (!this.select) return;
      this.select.setAttribute("aria-label", this.label);
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn", 2.2);
      this.select.setAttribute("aria-invalid", !!this.error);
      drawChosen(this);
    }
  }
  reflect(Select, ["label", "hint", "error"]);
  define("ui-select", Select);
})();
