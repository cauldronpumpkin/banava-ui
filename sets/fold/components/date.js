/* Banava UI, Fold set. <ui-date> 1.3.1. How to use it: spec/notes/date.md */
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
  /* icons: today clock left right close */
  // Fold's icons: straight cuts, square corners, and one shaded side where the paper turns away.
  const ICONS = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    today: '<path d="M4 5.5h16v14.5H4zM4 10h16M8.5 3v4.5M15.5 3v4.5"/><path class="o" d="M13 20l7-7v7z"/>',
    clock: '<path d="M8.5 3.5h7l5 5v7l-5 5h-7l-5-5v-7zM12 7v5l3.5 2.5"/><path class="o" d="M20.5 15.5l-5 5h-7l-5-5z"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.9" stroke-linejoin="miter"><style>.o{fill:#000;fill-opacity:.3;stroke:none}.f{fill:#000;stroke:none}</style>${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name) => name ? el.style.setProperty("--_icon", icon(name)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* turn */
  // What is chosen is a flap of paper. To choose something else, the flap turns over onto it: one 3D
  // turn around the line halfway between the two places.
  style("fold-turn", `
[data-fold-flaps]:not(#_){position:absolute;inset:0;z-index:2;display:block;pointer-events:none}
[data-fold-flaps]:not(#_)>span{position:absolute;display:block;-webkit-transform-style:preserve-3d;transform-style:preserve-3d}
[data-fold-flaps]:not(#_)>span>i{--_f:12px;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:3px;background:${paper("var(--ui-primary)", "var(--ui-accent)")};color:var(--ui-on-primary);font-style:normal;white-space:nowrap;-webkit-backface-visibility:hidden;backface-visibility:hidden}
[data-fold-flaps]:not(#_)>span>i::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--ui-accent);opacity:0}
[data-fold-flaps]:not(#_)>span>i>*{position:relative}`);

  const flaps = (host) => {
    const box = doc.createElement("span");
    box.dataset.ui = "flaps";
    box.toggleAttribute("data-fold-flaps", true);
    box.setAttribute("aria-hidden", "true");
    host.append(box);
    let now = null, key = "";
    const middle = (el) => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2];
    return {
      box,
      clear() { box.replaceChildren(); now = null; key = ""; },
      /** at: where it lies, as styles. write(face) puts words on it. */
      lay(at, write, move = true) {
        if (box.parentNode !== host) host.append(box);
        const next = Object.values(at).join();
        if (now && key === next) { now.lastChild.replaceChildren(); write(now.lastChild); return; }
        const el = doc.createElement("span"), front = doc.createElement("i"), old = now;
        Object.assign(el.style, at);
        write(front);
        el.append(front);
        now = el; key = next;
        if (!old || !move || calm.matches || !el.animate) { box.replaceChildren(el); return; }
        box.append(el);
        const [x, y] = middle(old), [x2, y2] = middle(el), dx = x2 - x, dy = y2 - y;
        if (!dx && !dy) { box.replaceChildren(el); return; }
        const axis = `${-dy},${dx},0`, back = old.lastChild.cloneNode(true);
        back.style.transform = `rotate3d(${axis},180deg)`;
        el.prepend(back);
        // One still in the air when the next takes off fades where it is.
        for (const other of [...box.children]) {
          if (other === el) continue;
          if (!other.getAnimations().length) { other.remove(); continue; }
          for (const side of other.children) side.animate({ opacity: 0 }, { duration: 120, fill: "forwards" });
          setTimeout(() => other.remove(), 120);
        }
        el.style.transformOrigin = `calc(50% - ${dx / 2}px) calc(50% - ${dy / 2}px)`;
        const far = Math.max(520, 1.9 * (Math.hypot(dx, dy) + Math.max(el.offsetWidth, el.offsetHeight)));
        const turn = el.animate([{ transform: `perspective(${far}px) rotate3d(${axis},-180deg)` }, { transform: `perspective(${far}px) rotate3d(${axis},0deg)` }], { duration: 500, easing: curve("land") });
        // It lands accent side up, and the accent folds away into its corner.
        const full = el.offsetWidth + el.offsetHeight, corner = (px) => `polygon(calc(100% - ${px}px) 0,100% 0,100% ${px}px)`;
        front.animate([{ opacity: 1, clipPath: corner(full) }, { opacity: 1, clipPath: corner(full), offset: .45, easing: "cubic-bezier(.5,0,.3,1)" }, { opacity: 1, clipPath: corner(0) }], { duration: 640, pseudoElement: "::before" });
        front.animate([{ color: "var(--ui-on-accent)" }, { color: "var(--ui-on-accent)", offset: .62 }, { color: getComputedStyle(front).color, offset: .74 }, { color: getComputedStyle(front).color }], 640);
        turn.onfinish = () => { back.remove(); if (el !== now) el.remove(); };
      },
    };
  };
  const word = (face, text) => { const el = doc.createElement("span"); el.textContent = text; face.append(el); return el; };
  /* end turn */
  /* over */
  // Brings something over the page and takes it away again, from wherever it is at that moment.
  // enter(from) and leave(from) return animations, the longest first; from is a transform, or "" at rest.
  const over = (el, { enter, leave, dismiss }) => {
    let end = null, live = [], dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const run = (list) => { live.forEach((one) => one.cancel()); live = calm.matches || !el.animate ? [] : list(); };
    const still = () => live.some((one) => one.playState === "running") ? getComputedStyle(el).transform.replace("none", "") : el.style.transform;
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 240, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
    };
    return {
      get shown() { return !!end; },
      show() {
        if (end) return;
        const from = still();
        gone?.();
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = layer(el, dismiss);
        el.scrollTop = 0;
        run(() => enter(from));
        shade(0, 1);
        el.focus({ preventScroll: true });
      },
      hide(why) {
        if (!end) return;
        const from = still();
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
        run(() => leave(from));
        shade(1, 0);
        const last = live[0];
        if (last) last.onfinish = () => { if (gone === done) { done(); run(() => []); } }; else done();
      },
      /** While a finger holds it, and when the finger lets go. */
      hold(transform) { live.forEach((one) => one.cancel()); live = []; el.style.transform = transform; },
      settle() { const from = still(); el.style.transform = ""; run(() => enter(from)); },
    };
  };
  /** A leaf on a hinge: a pair of enter and leave. turn(deg) gives its transform, 0 when open. */
  const hinge = (el, turn, time = 520) => ({
    enter: (from) => [el.animate([{ transform: from || turn(88) }, { transform: turn(0) }], { duration: time, easing: curve("spring") })],
    leave: (from) => [el.animate([{ transform: from || turn(0) }, { transform: turn(90) }], { duration: 210, easing: "cubic-bezier(.45,0,.9,.6)", fill: "forwards" })],
  });
  /* end over */
  /* panel */
  // A leaf that stands up from the bottom edge. Its folded corner closes it; pull its head and it lies down.
  style("fold-panel", `
[data-fold-panel]:not(#_){--_f:50px;display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 28px);max-height:calc(100dvh - var(--safe-top,0px) - 28px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:0;padding:0 20px 22px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);clip-path:polygon(0 0,calc(100% - var(--_f)) 0,100% var(--_f),100% 100%,0 100%);transform-origin:50% 100%;outline:0;transition:--_f .4s var(--fold-spring)}
[data-fold-panel]:not(#_)[data-shown]{display:block}
[data-fold-panel]:not(#_):has([data-ui="leaf-close"]:active){--_f:64px;transition-duration:.12s}
${veil("[data-fold-panel]:not(#_)","rgb(3 18 18/.56)")}
[data-ui="leaf-head"]:not(#_){position:sticky;z-index:4;top:0;display:block;margin:0 -20px 14px;padding:26px 72px 14px 20px;background:linear-gradient(color-mix(in srgb,var(--ui-ink) 9%,transparent),transparent 12px),var(--ui-raised);box-shadow:0 1px 0 var(--ui-line);touch-action:none;cursor:grab}
[data-ui="leaf-title"]:not(#_){margin:0;font:700 30px/1.05 ${big};letter-spacing:-.005em;color:var(--ui-ink);overflow-wrap:break-word}
[data-ui="leaf-close"]:not(#_){all:unset;position:absolute;top:0;right:0;width:var(--_f);height:var(--_f);background:linear-gradient(to top right,var(--ui-accent),color-mix(in srgb,var(--ui-accent) 78%,#000) calc(50% - .5px),transparent calc(50% + .5px));cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-ui="leaf-close"]:not(#_)::before{content:"";position:absolute;left:14%;bottom:14%;width:18px;height:18px;background:var(--ui-on-accent);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="leaf-close"]:not(#_):focus-visible{outline:3px solid var(--ui-ink);outline-offset:-5px}
@media (prefers-reduced-motion:reduce){[data-fold-panel]:not(#_){transition:none}}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "leaf-head"), title = make("h2", "leaf-title"), close = make("button", "leaf-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close");
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-fold-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const turn = (deg) => `perspective(1200px) rotateX(${deg}deg)`;
    const motion = over(el, { ...hinge(el, turn, 560), dismiss });
    let from = null, last = 0, time = 0, speed = 0, pull = 0, tall = 0;
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.button) return;
      from = { y: e.clientY, id: e.pointerId };
      last = e.clientY; time = e.timeStamp; speed = pull = 0; tall = el.offsetHeight;
      head.setPointerCapture?.(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      speed = (e.clientY - last) / Math.max(1, e.timeStamp - time);
      last = e.clientY; time = e.timeStamp;
      pull = e.clientY - from.y;
      motion.hold(turn(pull > 0 ? lean(tall, pull) : Math.max(-4, pull / 24)));
    });
    const up = (e) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      if (e.type === "pointerup" && (speed > .5 || pull > tall * .35)) return dismiss("drag");
      if (pull) motion.settle();
    };
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    return {
      get shown() { return motion.shown; },
      name(text) { title.textContent = text; el.setAttribute("aria-label", text || "Panel"); },
      show() { motion.show(); },
      hide(why) { motion.hide(why); },
    };
  };
  /* end panel */
  /* month */
  // A month of days, printed like a tear-off calendar. The chosen day is a flap that turns over to the
  // next one you pick, and another month swings down from the top edge.
  style("fold-month", `
[data-fold-month]:not(#_){display:block;color:var(--ui-ink);font:600 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-fold-month]:not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;margin:0 0 6px}
[data-fold-month]:not(#_) [data-ui="month-name"]{all:unset;flex:1;padding-left:10px;font:700 27px/1.1 ${big}}
[data-fold-month]:not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;width:44px;height:44px;background:color-mix(in srgb,var(--ui-ink) 8%,transparent);cursor:pointer;transform-origin:100% 50%;-webkit-tap-highlight-color:transparent;transition:transform .4s var(--fold-spring)}
[data-fold-month]:not(#_) [data-ui="month-turn"]:last-child{background:color-mix(in srgb,var(--ui-ink) 13%,transparent);transform-origin:0 50%}
[data-fold-month]:not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-fold-month]:not(#_) [data-ui="month-turn"]:active{transform:perspective(200px) rotateY(-28deg);transition-duration:.1s}
[data-fold-month]:not(#_) [data-ui="month-turn"]:last-child:active{transform:perspective(200px) rotateY(28deg)}
[data-fold-month]:not(#_) [data-ui="month-turn"]:disabled{opacity:.3;pointer-events:none}
[data-fold-month]:not(#_) [data-ui="month-turn"]:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px}
[data-fold-month]:not(#_) [data-ui="month-week"],[data-fold-month]:not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-fold-month]:not(#_) [data-ui="month-week"]{border-bottom:2px solid var(--ui-ink)}
[data-fold-month]:not(#_) [data-ui="month-week"]>span{all:unset;padding:9px 0 7px;text-align:center;color:var(--ui-ink-2);font-size:12.5px;font-weight:650}
[data-fold-month]:not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;transform-origin:50% 0}
[data-fold-month]:not(#_) [data-ui="month-days"]{grid-auto-rows:44px}
[data-fold-month]:not(#_) [data-ui="month-days"]>button{all:unset;position:relative;display:grid;place-items:center;text-align:center;box-shadow:0 1px 0 var(--ui-line);cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[data-out]{color:var(--ui-ink-2);opacity:.86;font-weight:450}
[data-fold-month]:not(#_) [data-ui="month-days"]>button:disabled{opacity:.25;pointer-events:none}
[data-fold-month]:not(#_) [data-ui="month-days"]>button::before,[data-fold-month]:not(#_) [data-ui="month-days"]>button::after{all:unset}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:800}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[aria-current]::before{content:"";position:absolute;bottom:8px;left:calc(50% - 9px);width:18px;height:2.5px;background:var(--ui-ink)}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";position:absolute;top:3px;right:3px;width:10px;height:10px;background:linear-gradient(to bottom left,var(--ui-accent) calc(50% - .5px),transparent calc(50% + .5px))}
[data-fold-month]:not(#_) [data-ui="month-days"]>button:active{background:color-mix(in srgb,var(--ui-ink) 9%,transparent)}
[data-fold-month]:not(#_) [data-ui="month-days"]>button:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-2px;z-index:3}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[aria-pressed="true"]:focus-visible{color:transparent;outline-color:var(--ui-accent)}
[data-fold-month]:not(#_) [data-fold-flaps]>span>i{font-weight:750;--_f:13px}
@media (prefers-reduced-motion:reduce){[data-fold-month]:not(#_) [data-ui="month-turn"]{transition:none!important;transform:none!important}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days");
    box.toggleAttribute("data-fold-month", true);
    const flap = flaps(grid);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(days, flap.box); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "";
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
      const same = shown === now;
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 44, tall = base + (plan.lines ? plan.lines * 9 + 5 : 0);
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
      // Appear in place on a new month; turn over only within one that was already showing.
      if (at < 0) flap.clear();
      else {
        const col = at % 7, row = Math.floor(at / 7);
        flap.lay({ left: `calc(${col / 7 * 100}% + 2px)`, top: `${row * tall + 1}px`, width: `calc(${100 / 7}% - 4px)`, height: "42px" }, (face) => word(face, list[at].getDate()), same);
      }
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) grid.animate([{ transform: `perspective(700px) rotateX(${moved > 0 ? -84 : 62}deg)`, opacity: moved > 0 ? 1 : 0 }, { transform: "perspective(700px) rotateX(0deg)", opacity: 1 }], { duration: 460, easing: curve("spring") });
    };
  };
  /* end month */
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
  style("fold-date", `
ui-date{position:relative;display:block;padding-top:26px;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-date>[data-ui="box"]{position:absolute;top:26px;left:0;right:0;height:50px;border-radius:3px;background:var(--ui-surface);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 42%,transparent);pointer-events:none}
ui-date[error]:not([error=""])>[data-ui="box"]{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}
ui-date>[data-ui="label"]{position:absolute;top:6px;left:14px;right:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink-2);font:650 calc(var(--ui-text)*.84)/1.2 var(--ui-font);pointer-events:none}
ui-date[error]:not([error=""])>[data-ui="label"]{color:var(--ui-bad)}
ui-date>[data-ui="sign"]{position:absolute;top:26px;right:0;width:44px;height:50px;border-radius:0 3px 3px 0;background:linear-gradient(90deg,color-mix(in srgb,var(--ui-ink) 16%,transparent),color-mix(in srgb,var(--ui-ink) 6%,transparent));transform-origin:0 50%;pointer-events:none;transition:transform .45s var(--fold-spring)}
ui-date>[data-ui="sign"]::before{content:"";position:absolute;inset:13px 10px;background:var(--ui-ink);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-date:active>[data-ui="sign"]{transform:perspective(220px) rotateY(34deg);transition-duration:.1s}
ui-date>[data-ui="help"]{margin:7px 14px 0;color:var(--ui-ink-2);font-size:calc(var(--ui-text)*.85)}
ui-date>[data-ui="help"]:empty{display:none}
ui-date[error]:not([error=""])>[data-ui="help"]{color:var(--ui-bad);font-weight:600}
ui-date>input{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:50px;color:transparent!important;caret-color:transparent;font:500 max(16px,var(--ui-text))/1.35 var(--ui-font);cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-date>input::-webkit-calendar-picker-indicator,ui-date>input::-webkit-datetime-edit{opacity:0;pointer-events:none}
ui-date>input:focus-visible{outline:3px solid var(--ui-ink);outline-offset:1px;border-radius:3px}
ui-date>[data-ui="shown"]{position:absolute;top:40px;left:14px;right:48px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 max(16px,var(--ui-text))/1.35 var(--ui-font);pointer-events:none}
ui-date>[data-ui="shown"][data-none]{color:var(--ui-ink-2)}
[data-ui="wheels"]:not(#_){position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px;height:220px;margin:8px 0 0;font:700 40px/44px ${big};font-variant-numeric:tabular-nums}
[data-ui="wheels"]:not(#_)::before,[data-ui="wheels"]:not(#_)::after{content:"";position:absolute;left:0;right:0;pointer-events:none}
[data-ui="wheels"]:not(#_)::before{top:84px;height:52px;background:linear-gradient(color-mix(in srgb,var(--ui-ink) 17%,transparent) 50%,color-mix(in srgb,var(--ui-ink) 9%,transparent) 50%)}
[data-ui="wheels"]:not(#_)::after{z-index:1;top:109px;height:2px;background:var(--ui-raised)}
[data-ui="wheel"]:not(#_){position:relative;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;padding:88px 0;text-align:center;-webkit-mask:linear-gradient(transparent,#0006 30%,#000 38%,#000 62%,#0006 70%,transparent);mask:linear-gradient(transparent,#0006 30%,#000 38%,#000 62%,#0006 70%,transparent);outline:0}
[data-ui="wheel"]:not(#_)::-webkit-scrollbar{display:none}
[data-ui="wheel"]:not(#_)>span{display:block;height:44px;scroll-snap-align:center;cursor:pointer}
[data-ui="wheel"]:not(#_):focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px}
[data-ui="date-foot"]:not(#_){display:grid;grid-template-columns:1fr 1.6fr;gap:8px;margin-top:20px}
[data-ui="date-foot"]:not(#_)>button{all:unset;--_f:11px;--_face:color-mix(in srgb,var(--ui-ink) 10%,transparent);--_back:color-mix(in srgb,var(--ui-ink) 30%,var(--ui-bg));box-sizing:border-box;height:52px;border-radius:3px;background:${paper("var(--_face)", "var(--_back)")};text-align:center;font:650 var(--ui-text)/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:--_f .45s var(--fold-spring),transform .5s var(--fold-spring)}
[data-ui="date-foot"]:not(#_)>button:last-child{--_f:14px;--_face:var(--ui-primary);--_back:var(--ui-accent);color:var(--ui-on-primary)}
[data-ui="date-foot"]:not(#_)>button:active{--_f:27px;transform:perspective(520px) rotateX(-9deg);transition-duration:.12s}
[data-ui="date-foot"]:not(#_)>button:focus-visible{outline:3px solid var(--ui-ink);outline-offset:2px}
${rangeStyle}
ui-date>input~input{display:none}
@media (prefers-reduced-motion:reduce){ui-date>[data-ui="sign"],[data-ui="date-foot"]:not(#_)>button{transition:none;transform:none!important}}`);

  const two = (n) => String(n).padStart(2, "0");
  class DatePick extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error"];
    get input() { return this.querySelector(":scope>input"); }
    /** A second input makes it a range of days. */
    get last() { return this.querySelector(":scope>input~input"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.labelText = this.part("span", "label", { "aria-hidden": "true" });
      this.shown = this.part("span", "shown", { "aria-hidden": "true" });
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box);
      this.append(this.labelText, this.shown, this.sign, this.help);
      this.wire();
    }
    mended() { this.wire(); }
    /** The app's own <input> stays and holds the value. Read-only keeps the phone's picker away. */
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      this.kind = input.type === "time" ? "time" : /datetime/.test(input.type) ? "both" : "date";
      setIcon(this.sign, this.kind === "time" ? "clock" : "today");
      this.panel?.hide("app");
      this.sheet?.remove();
      this.sheet = this.panel = this.view = this.spin = null;
      input.readOnly = true;
      input.addEventListener("click", (e) => { e.preventDefault(); this.show(); });
      input.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); this.show(); } });
      for (const type of ["input", "change"]) input.addEventListener(type, () => this.draw());
      input.form?.addEventListener("reset", () => setTimeout(() => this.draw()));
      const real = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      for (const one of [input, this.last]) if (one) Object.defineProperty(one, "value", { configurable: true, get() { return real.get.call(this); }, set: (text) => { real.set.call(one, text); this.draw(); } });
    }
    show() {
      const input = this.input;
      if (input.disabled || this.panel?.shown) return;
      const now = new Date(Math.round(Date.now() / 3e5) * 3e5); // The nearest five minutes.
      const [day, time] = this.kind === "time" ? ["", input.value] : input.value.split("T");
      this.day = day || isoDay(now);
      this.month = this.day.slice(0, 7);
      this.span = this.last && { from: input.value, to: this.last.value };
      this.time = time?.slice(0, 5) || `${two(now.getHours())}:${two(now.getMinutes())}`;
      if (!this.sheet) this.make();
      doc.body.append(this.sheet);
      this.panel.name(this.label);
      this.view?.();
      this.clear.textContent = input.required ? "Cancel" : "Clear";
      this.panel.show();
      this.spin?.();
    }
    make() {
      const input = this.input;
      this.sheet = doc.createElement("div");
      const inside = doc.createElement("div");
      this.sheet.append(inside);
      if (this.kind !== "time") this.view = monthView(inside, () => ({ value: this.span ? "" : this.day, month: this.month, min: input.min, max: input.max, range: this.span }), (day) => { if (this.span) this.span = nextRange(this.span, day); this.day = day; this.month = day.slice(0, 7); this.view(); }, (month) => { this.month = month; this.view(); });
      if (this.kind !== "date") this.wheels(inside);
      const foot = this.part("div", "date-foot");
      this.clear = this.part("button", "clear");
      const done = this.part("button", "done");
      done.textContent = "Done";
      this.clear.addEventListener("click", () => { if (!input.required) { this.keep(""); if (this.last) this.keep("", this.last); } this.panel.hide("button"); });
      done.addEventListener("click", () => {
        if (this.span?.from) { this.keep(this.span.from); this.keep(this.span.to || this.span.from, this.last); }
        else if (!this.span) this.keep({ date: this.day, time: this.time, both: `${this.day}T${this.time}` }[this.kind]);
        this.panel.hide("choice");
      });
      foot.append(this.clear, done);
      this.sheet.append(foot);
      this.panel = panel(this.sheet, (why) => this.panel.hide(why));
    }
    keep(value, input = this.input) {
      if (input.value === value) return;
      input.value = value;
      for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
    }
    wheels(host) {
      const half = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
      const step = Math.max(1, Math.round((parseFloat(this.input.step) || 300) / 60));
      const box = this.part("div", "wheels");
      const lists = [
        half ? ["Hour", Array.from({ length: 12 }, (_, i) => String(i || 12))] : ["Hour", Array.from({ length: 24 }, (_, i) => two(i))],
        ["Minute", Array.from({ length: Math.ceil(60 / step) }, (_, i) => two(i * step))],
      ];
      if (half) lists.push(["Half of the day", ["AM", "PM"]]);
      const wheels = lists.map(([name, items]) => {
        const wheel = this.part("div", "wheel", { role: "listbox", "aria-label": name, tabindex: 0 });
        items.forEach((text) => { const el = doc.createElement("span"); el.textContent = text; wheel.append(el); });
        wheel.addEventListener("click", (e) => { const i = [...wheel.children].indexOf(e.target); if (i >= 0) wheel.scrollTo({ top: i * 44, behavior: calm.matches ? "auto" : "smooth" }); });
        wheel.addEventListener("scroll", () => read(), { passive: true });
        wheel.addEventListener("keydown", (e) => { const by = { ArrowDown: 44, ArrowUp: -44 }[e.key]; if (by) { e.preventDefault(); wheel.scrollBy({ top: by }); } });
        box.append(wheel);
        return wheel;
      });
      const at = (i) => Math.min(wheels[i].children.length - 1, Math.max(0, Math.round(wheels[i].scrollTop / 44)));
      const read = () => {
        if (this._setting) return;
        const h = half ? at(0) + (at(2) ? 12 : 0) : at(0);
        this.time = `${two(h)}:${two(at(1) * step)}`;
      };
      this.spin = () => {
        this._setting = true;
        const [h, m] = this.time.split(":").map(Number);
        wheels[0].scrollTop = (half ? h % 12 : h) * 44;
        wheels[1].scrollTop = Math.round(m / step) * 44;
        if (half) wheels[2].scrollTop = h >= 12 ? 44 : 0;
        requestAnimationFrame(() => requestAnimationFrame(() => { this._setting = false; read(); }));
      };
      host.append(box);
    }
    draw() {
      const input = this.input;
      this.labelText.textContent = this.label;
      if (!input) return;
      input.setAttribute("aria-label", this.label);
      input.setAttribute("aria-invalid", !!this.error);
      this.help.textContent = this.error || this.hint;
      const text = input.value;
      let words = this.kind === "time" ? "Pick a time" : this.last ? "Pick two days" : "Pick a date";
      if (text) {
        const [day, time] = this.kind === "time" ? ["2000-01-01", text] : text.split("T");
        const at = readDay(day);
        if (time) at.setHours(...time.split(":").map(Number));
        const year = Math.abs(at - Date.now()) < 300 * 864e5 ? undefined : "numeric"; // Only when it could be mistaken.
        const say = (at, short) => new Intl.DateTimeFormat(undefined, { ...(this.kind !== "time" && { weekday: short ? undefined : "short", day: "numeric", month: "short", year }), ...(this.kind !== "date" && { hour: "numeric", minute: "2-digit" }) }).format(at), end = this.last && readDay(this.last.value);
        words = end && this.last.value !== text ? `${say(at, true)} to ${say(end, true)}` : say(at);
      }
      this.shown.textContent = words;
      this.shown.toggleAttribute("data-none", !text);
    }
  }
  reflect(DatePick, ["label", "hint", "error"]);
  define("ui-date", DatePick);
})();
