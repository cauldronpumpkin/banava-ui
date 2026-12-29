/* Banava UI, Fold set. <ui-photo-picker> 1.0.1. How to use it: spec/notes/photo-picker.md */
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
  // Fold's own motion, and its paper: a sheet with one corner folded over, showing its other side.
  style("fold", `
:where(:root){--fold-spring:cubic-bezier(.3,1.5,.5,1);--fold-land:cubic-bezier(.3,.6,.3,1);--fold-out:cubic-bezier(.2,.85,.25,1)}
@supports (transition-timing-function:linear(0,1)){:where(:root){--fold-spring:linear(0,.21 7%,.53 16%,.83 26%,1.01 36%,1.07 45%,1.065 53%,1.02 65%,.99 76%,.988 84%,1);--fold-land:linear(0,.17 6%,.31 13%,.42 21%,.5 29%,.58 37%,.7 46%,.85 55%,1 64%,.968 71%,.958 77%,.97 84%,1 93%,1)}}
@property --_f{syntax:"<length>";inherits:true;initial-value:0px}
@property --_q{syntax:"<number>";inherits:true;initial-value:0}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_h{syntax:"<length-percentage>";inherits:true;initial-value:0px}
@keyframes fold-over{0%{transform:perspective(6em) rotateX(0deg) rotateY(0deg)}50%{transform:perspective(6em) rotateX(-180deg) rotateY(0deg)}100%{transform:perspective(6em) rotateX(-180deg) rotateY(-180deg)}}
@keyframes fold-breathe{50%{opacity:.3}}`);
  const curve = (name) => getComputedStyle(root).getPropertyValue(`--fold-${name}`).trim() || "ease-out";
  /** Backgrounds for a sheet in one colour whose top right corner, --_f big, is folded over to show the other. */
  const paper = (front, back) => `linear-gradient(to top right,${back},color-mix(in srgb,${back} 78%,#000) calc(50% - .5px),transparent calc(50% + .5px)) 100% 0/var(--_f) var(--_f) no-repeat,linear-gradient(225deg,transparent calc(var(--_f)*.7071 - .5px),${front} calc(var(--_f)*.7071 + .5px))`;
  /** Large type and figures: the theme's display font if it has one. */
  const big = "var(--ui-display,var(--ui-font))";
  /** Remembers where a press lands, from -1 to 1 each way, so the sheet can dip there. */
  const dips = (el) => el.addEventListener("pointerdown", (e) => {
    const box = el.getBoundingClientRect();
    el.style.setProperty("--_px", ((e.clientX - box.left) / box.width * 2 - 1).toFixed(2));
    el.style.setProperty("--_py", ((e.clientY - box.top) / box.height * 2 - 1).toFixed(2));
  });
  /** Turns something over in place, onto the look it has now. */
  const flip = (el, axis = "X", from = -100, time = 440) => {
    if (calm.matches || !el.animate) return;
    el.animate([{ transform: `perspective(520px) rotate${axis}(${from}deg)` }, { transform: `perspective(520px) rotate${axis}(0deg)` }], { duration: time, easing: curve("spring") });
  };
  /** How far, in degrees, a leaf of this size has to lean back to look that much shorter. */
  const lean = (size, less, far = 1200) => {
    let low = 0, high = 90;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2, a = mid * Math.PI / 180;
      if (size * Math.cos(a) * far / (far + size * Math.sin(a)) > size - less) low = mid; else high = mid;
    }
    return low;
  };
  /* end motion */
  /* icons: plus close file warn */
  // Fold's icons: straight cuts, square corners, and one shaded side where the paper turns away.
  const ICONS = {
    plus: '<path d="M12 4.5v15M4.5 12h15"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    file: '<path d="M5.5 3.5H14l4.5 4.5v12.5h-13zM14 3.5V8h4.5"/><path class="o" d="M14 3.5L18.5 8H14zM18.5 12v8.5H10z"/>',
    warn: '<path d="M12 3.5L21 20H3zM12 9.5v5"/><path class="f" d="M10.9 15.9h2.2v2.2h-2.2z"/><path class="o" d="M12 3.5L21 20h-9z"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.9" stroke-linejoin="miter"><style>.o{fill:#000;fill-opacity:.3;stroke:none}.f{fill:#000;stroke:none}</style>${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name) => name ? el.style.setProperty("--_icon", icon(name)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--ui-ink)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "color-mix(in srgb,var(--ui-ink) 42%,transparent)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "color-mix(in srgb,var(--ui-ink) 9%,var(--ui-bg))", well: "var(--ui-surface)", page: "var(--ui-surface)", mid: "color-mix(in srgb,var(--ui-ink) 46%,var(--ui-surface))", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--fold-out)", time: ".4s", round: "3px", small: "3px", strong: 700, plain: 500,
    title: (px) => `font:700 ${px}px/1.2 ${big};letter-spacing:-.01em`,
    figure: (px) => `font:750 ${px}px/1 ${big};letter-spacing:-.02em`,
    focus: "outline:3px solid var(--ui-ink);outline-offset:3px",
    /** Something to tap that can be chosen: a flap of paper; chosen, it is dark and its corner turns up. */
    key: (s, on) => `${s}{--_f:0px;--_face:var(--ui-surface);border-radius:3px;background:${paper("var(--_face)", "var(--ui-accent)")};box-shadow:inset 0 0 0 1.5px var(--ui-line);color:var(--ui-ink);transition:--_f .45s var(--fold-spring),transform .5s var(--fold-spring)}${s}${on}{--_f:13px;--_face:var(--ui-primary);box-shadow:none;color:var(--ui-on-primary);font-weight:700}${s}:active{transform:perspective(420px) rotateX(-9deg) scale(.985);transition-duration:.1s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{--_f:12px;border-radius:3px;background:${paper("var(--ui-primary)", "var(--ui-accent)")};color:var(--ui-on-primary);font-weight:650;transition:--_f .45s var(--fold-spring),transform .5s var(--fold-spring)}${s}:active{--_f:22px;transform:perspective(420px) rotateX(-9deg) scale(.985);transition-duration:.12s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** A small control beside other things: a piece of paper in shade. */
    knob: (s) => `${s}{border-radius:3px;background:linear-gradient(90deg,color-mix(in srgb,var(--ui-ink) 16%,var(--ui-surface)),color-mix(in srgb,var(--ui-ink) 6%,var(--ui-surface)));color:var(--ui-ink);transition:transform .42s var(--fold-spring)}${s}:active{transform:perspective(220px) rotateY(26deg);transition-duration:.09s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:3px;color:inherit;transition:transform .42s var(--fold-spring)}${s}:active{transform:perspective(220px) rotateY(34deg);transition-duration:.09s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:3px;background:var(--ui-surface);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 42%,transparent)}${busy}{box-shadow:inset 0 0 0 2.5px var(--ui-ink)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}`,
    /** A surface of its own on the page: a sheet on a pile. */
    group: (s) => `${s}{border-radius:3px;background:var(--ui-surface);box-shadow:0 1px 1.5px rgb(var(--ui-shade)/.2),0 6px 0 -3.5px color-mix(in srgb,var(--ui-surface) 80%,rgb(var(--ui-shade))),0 7px 2px -3.5px rgb(var(--ui-shade)/.3)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:3px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:0 0 0 1px var(--ui-line),0 10px 22px -8px rgb(var(--ui-shade)/.45)}`,
    /** Something new comes in: it folds down from its top edge. */
    arrive: (el, time = 460, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "perspective(700px) rotateX(-86deg)", transformOrigin: "50% 0" }, { transform: "perspective(700px) rotateX(0deg)", transformOrigin: "50% 0" }], { duration: time, delay, easing: curve("spring"), fill: "backwards" }); },
    /** Rings have twelve straight sides: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200. */
    ring: (t) => {
      const side = Math.min(11, Math.floor(t * 12 + 1e-9)), rest = t * 12 - side, at = (i) => [100 + 85 * Math.sin(i * Math.PI / 6), 100 - 85 * Math.cos(i * Math.PI / 6)], [a, b] = [at(side), at(side + 1)];
      return [a[0] + (b[0] - a[0]) * rest, a[1] + (b[1] - a[1]) * rest];
    }, band: 22, thick: 30, corners: 12,
  };
  /* end look */
  /* photo-picker */
  // Tiles for pictures or files somebody adds. The app's own <input type="file"> lies over the last tile and opens the phone's picker.
  const photoPickerStyle = `
ui-photo-picker{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font)}
ui-photo-picker>[data-ui="label"]{grid-column:1/-1;margin:0 3px -4px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-photo-picker>[data-ui="label"]:empty,ui-photo-picker>[data-ui="help"]:empty{display:none}
ui-photo-picker>[data-ui="help"]{grid-column:1/-1;order:9;margin:-3px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-photo-picker[error]:not([error=""])>[data-ui="help"]{color:${look.bad};font-weight:600}
ui-photo-picker[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;${SIGN}}
ui-photo-picker>[data-ui="item"],ui-photo-picker>[data-ui="add"]{position:relative;box-sizing:border-box;min-width:0;aspect-ratio:1}
ui-photo-picker [data-ui="face"]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:7px;box-sizing:border-box;padding:10px;overflow:hidden;border-radius:${look.round};background:${look.slot};text-align:center;font-size:14px;line-height:1.2}
ui-photo-picker [data-ui="face"] img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
ui-photo-picker [data-ui="face"]>i{width:28px;height:28px;${SIGN}}
ui-photo-picker [data-ui="face"]>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
ui-photo-picker [data-ui="way"]{position:absolute;z-index:1;left:10px;right:10px;bottom:10px;height:8px;border-radius:4px;overflow:hidden;background:var(--ui-bg);box-shadow:0 0 0 2px var(--ui-bg)}
ui-photo-picker [data-ui="way"]::before{content:"";display:block;width:calc(var(--_part)*100%);height:100%;background:${look.ac};transition:width .3s ${look.ease}}
ui-photo-picker [data-ui="remove"]{all:unset;position:absolute;z-index:2;top:-6px;right:-6px;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photo-picker [data-ui="remove"]::before{content:"";position:absolute;inset:7px;border-radius:${look.small === "9px" ? "9px" : "50%"};background:var(--ui-ink);box-shadow:0 0 0 2.5px var(--ui-bg)}
ui-photo-picker [data-ui="remove"]::after{content:"";position:relative;width:18px;height:18px;background:var(--ui-bg);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-photo-picker [data-ui="remove"]:active::before{inset:9px}
ui-photo-picker [data-ui="remove"]:focus-visible{outline:0}
ui-photo-picker [data-ui="remove"]:focus-visible::before{outline:3px solid ${look.ac};outline-offset:3px}
ui-photo-picker>[data-ui="add"]{display:grid;align-content:center;justify-items:center;gap:7px;padding:8px;pointer-events:none;text-align:center;font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-photo-picker>[data-ui="add"]::before{content:"";width:28px;height:28px;${SIGN}}
${look.key('ui-photo-picker>[data-ui="add"]', "[data-never]")}
ui-photo-picker>input[type="file"]{all:unset;position:relative;z-index:3;box-sizing:border-box;width:100%;min-width:0;aspect-ratio:1;opacity:0;cursor:pointer;font-size:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photo-picker>input[type="file"]::file-selector-button{display:none}
ui-photo-picker>input[type="file"],ui-photo-picker>[data-ui="add"]{grid-area:var(--_row)/var(--_col)}
ui-photo-picker:has(>input:active)>[data-ui="add"]{opacity:.7}
ui-photo-picker:has(>input:focus-visible)>[data-ui="add"]{${look.focus}}
ui-photo-picker[data-full]>input,ui-photo-picker[data-full]>[data-ui="add"]{display:none}
@media (prefers-reduced-motion:reduce){ui-photo-picker *,ui-photo-picker *::before{transition:none!important}}`;

  class SharedPhotoPicker extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error", "max", "text"];
    get input() { return this.querySelector(":scope>input"); }
    build() {
      this.items = [];
      this.labelText = this.part("span", "label");
      this.tile = this.part("span", "add", { "aria-hidden": "true" });
      this.help = this.part("div", "help", { "aria-live": "polite" });
      setIcon(this.tile, "plus");
      this.prepend(this.labelText);
      this.append(this.tile, this.help);
      // First of all listeners, so the app finds the new files in picker.files whichever way it listens.
      this.addEventListener("change", (e) => { if (e.target === this.input) this.take([...this.input.files]); }, true);
      this.addEventListener("click", (e) => {
        const cross = e.target.closest?.('[data-ui="remove"]');
        if (!cross) return;
        const at = this.items.findIndex((item) => item.el.contains(cross));
        if (at < 0) return;
        const { file, src, name } = this.items[at];
        this.drop(at);
        this.tell("remove", { index: at, file, src, name });
      });
    }
    mended() { this.lay(); }
    /** Every file in the tiles, oldest first. */
    get files() { return this.items.map((item) => item.file).filter(Boolean); }
    take(files) {
      if (!this.input.multiple) while (this.items.length) this.drop(0);
      for (const file of files) if (!this.max || this.items.length < +this.max) this.add({ file });
    }
    /** Shows a picture the app has already: a src, or { src, name }. Returns its number. */
    add(what) {
      const item = typeof what === "string" ? { src: what } : { ...what }, { file } = item;
      item.name ||= file?.name || "";
      if (file && !item.src && file.type.startsWith("image/")) item.src = item.own = URL.createObjectURL(file);
      const el = item.el = this.part("span", "item"), face = this.part("span", "face"), cross = this.part("button", "remove", { "aria-label": `Remove ${item.name || "picture"}` });
      setIcon(cross, "close", 2.4);
      const plain = () => { const sign = doc.createElement("i"), name = doc.createElement("span"); setIcon(sign, "file"); name.textContent = item.name || "File"; face.replaceChildren(sign, name); };
      if (item.src) { const img = doc.createElement("img"); img.alt = item.name; img.onerror = plain; img.src = item.src; face.append(img); } else plain();
      el.append(face, cross);
      this.items.push(item);
      this.lay();
      look.arrive(el);
      return this.items.length - 1;
    }
    drop(at) {
      const [item] = this.items.splice(at, 1);
      if (!item) return;
      item.el.remove();
      if (item.own) setTimeout(() => URL.revokeObjectURL(item.own), 1000);
      this.lay();
    }
    clear() { while (this.items.length) this.drop(0); }
    /** How far one is on its way, 0 to 1; 1 takes the bar away. which: its number, or its File. */
    progress(which, part) {
      const item = typeof which === "number" ? this.items[which] : this.items.find((one) => one.file === which);
      if (!item) return;
      let way = item.el.querySelector('[data-ui="way"]');
      if (part >= 1) return void way?.remove();
      if (!way) item.el.append(way = this.part("span", "way", { role: "progressbar" }));
      way.style.setProperty("--_part", Math.max(0, part));
      way.setAttribute("aria-valuenow", Math.round(part * 100));
    }
    lay() {
      const n = this.items.length, from = this.label ? 2 : 1;
      this.items.forEach(({ el }, i) => { const next = this.items[i + 1]?.el || this.tile; if (!el.isConnected || !(el.compareDocumentPosition(next) & 4)) this.tile.before(el); });
      this.style.setProperty("--_row", from + Math.floor(n / 3));
      this.style.setProperty("--_col", n % 3 + 1);
      this.toggleAttribute("data-full", !!+this.max && n >= +this.max && (this.input?.multiple ?? true));
      // The input holds what the tiles show, as a form expects.
      try { const all = new DataTransfer(); this.files.forEach((file) => all.items.add(file)); if (this.input) this.input.files = all.files; } catch { /* the tiles still have them */ }
    }
    draw() {
      const input = this.input;
      if (!input) return;
      this.labelText.textContent = this.label;
      const image = /image/.test(input.accept);
      this.tile.textContent = this.text || (image ? "Add photo" : "Add file");
      input.setAttribute("aria-label", this.label || this.tile.textContent);
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn");
      input.setAttribute("aria-invalid", !!this.error);
      this.lay();
    }
  }
  reflect(SharedPhotoPicker, ["label", "hint", "error", "max", "text"]);
  /* end photo-picker */
  /* component */

  style("fold-photo-picker", photoPickerStyle + `
ui-photo-picker>[data-ui="add"]{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 42%,transparent);--_f:16px}
ui-photo-picker [data-ui="remove"]::before{border-radius:3px}`);

  class PhotoPicker extends SharedPhotoPicker {}
  define("ui-photo-picker", PhotoPicker);
})();
