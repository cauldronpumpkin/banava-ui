/* Banava UI, Fold set. <ui-side-menu> 1.2.2. How to use it: spec/notes/side-menu.md */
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
  /* icons */
  // Fold's icons: straight cuts, square corners, and one shaded side where the paper turns away.
  const ICONS = {
    play: '<path d="M7 4.5v15L19.5 12z"/><path class="o" d="M7 12h12.5L7 19.5z"/>',
    plus: '<path d="M12 4.5v15M4.5 12h15"/>',
    minus: '<path d="M4.5 12h15"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    today: '<path d="M4 5.5h16v14.5H4zM4 10h16M8.5 3v4.5M15.5 3v4.5"/><path class="o" d="M13 20l7-7v7z"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path class="f" d="M3.7 5.2h2.6v2.6H3.7zM3.7 10.7h2.6v2.6H3.7zM3.7 16.2h2.6v2.6H3.7z"/>',
    chart: '<path stroke-width="3" d="M5.5 20v-7M12 20V4.5M18.5 20v-11"/>',
    settings: '<path d="M3.5 8h17M3.5 16h17"/><path class="f" d="M15 4.6L18.4 8 15 11.4 11.6 8zM9 12.6l3.4 3.4L9 19.4 5.6 16z"/>',
    clock: '<path d="M8.5 3.5h7l5 5v7l-5 5h-7l-5-5v-7zM12 7v5l3.5 2.5"/><path class="o" d="M20.5 15.5l-5 5h-7l-5-5z"/>',
    bell: '<path d="M6 17v-7l3.5-5.5h5L18 10v7zM3.5 17h17M10 20.5h4"/><path class="o" d="M12 4.5h2.5L18 10v7h-6z"/>',
    trash: '<path d="M4 7.5h16M6 7.5l1 12.5h10l1-12.5M9.5 7.5V4h5v3.5"/><path class="o" d="M12 7.5h6L17 20h-5z"/>',
    edit: '<path d="M4.5 19.5l1-4.5L16 4.5 19.5 8 9 18.5z"/><path class="o" d="M9 18.5L19.5 8l-1.8-1.8L5.2 18.7l-.7.8z"/>',
    music: '<path d="M9.3 17.5V6l10-2.5V15"/><path class="f" d="M6.5 14.3l3.2 3.2-3.2 3.2-3.2-3.2zM16.5 11.8l3.2 3.2-3.2 3.2-3.2-3.2z"/>',
    book: '<path d="M12 7L4 4.5v13L12 20l8-2.5v-13zM12 7v13"/><path class="o" d="M12 7l8-2.5v13L12 20z"/>',
    beat: '<path d="M9 4h6l4 16H5zM6.7 14.5h10.6M12 14.5L18 6"/><path class="o" d="M6.7 14.5h10.6L19 20H5z"/>',
    eye: '<path d="M2.5 12L8 6.5h8l5.5 5.5-5.5 5.5H8z"/><path class="f" d="M12 8.8l3.2 3.2-3.2 3.2L8.8 12z"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    up: '<path d="M5 15l7-7 7 7"/>',
    down: '<path d="M5 9l7 7 7-7"/>',
    more: '<path class="f" d="M5.5 9.9L7.6 12l-2.1 2.1L3.4 12zM12 9.9l2.1 2.1-2.1 2.1L9.9 12zM18.5 9.9l2.1 2.1-2.1 2.1-2.1-2.1z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h9"/>',
    search: '<path d="M8 4h5.5L17 7.5V13l-3.5 3.5H8L4.5 13V7.5zM15.3 14.8l5.2 5.2"/><path class="o" d="M17 7.5V13l-3.5 3.5H8z"/>',
    home: '<path d="M4.5 10.5L12 4l7.5 6.5V20h-15zM9.5 20v-6h5v6"/><path class="o" d="M12 4l7.5 6.5V20h-5v-6H12z"/>',
    user: '<path d="M9 3.5h6L17 7.5l-2 4H9l-2-4zM4 20l2.5-5h11l2.5 5z"/><path class="o" d="M12 3.5h3L17 7.5l-2 4h-3zM12 15h5.5l2.5 5h-8z"/>',
    people: '<path d="M6.5 5h5l1.7 3.3-1.7 3.2h-5L4.8 8.3zM2.5 19.5L5 14.8h8l2.5 4.7zM15.5 5h2.2l1.7 3.3-1.7 3.2h-2.2M16.3 14.8H19l2.5 4.7h-3"/><path class="o" d="M9 14.8h4l2.5 4.7H9z"/>',
    heart: '<path d="M12 20l-8.5-8.5v-4l3.5-3 5 3.5 5-3.5 3.5 3v4z"/><path class="o" d="M12 8l5-3.5 3.5 3v4L12 20z"/>',
    star: '<path d="M12 3l2.7 5.9 6.3.8-4.6 4.3 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.7l6.3-.8z"/><path class="o" d="M12 3l2.7 5.9 6.3.8-4.6 4.3 1.2 6.3L12 17.2z"/>',
    flag: '<path d="M6 21V4h13.5L16 8.5l3.5 4.5H6"/><path class="o" d="M6 8.5h10l3.5 4.5H6z"/>',
    tag: '<path d="M4 4h8.5l8 8-8.5 8.5-8-8z"/><path class="f" d="M8.3 6.5l1.8 1.8-1.8 1.8-1.8-1.8z"/><path class="o" d="M16.5 8l4 4-8.5 8.5-4-4z"/>',
    folder: '<path d="M3.5 5h6l2 3h9v11.5h-17z"/><path class="o" d="M20.5 8v11.5h-17z"/>',
    file: '<path d="M5.5 3.5H14l4.5 4.5v12.5h-13zM14 3.5V8h4.5"/><path class="o" d="M14 3.5L18.5 8H14zM18.5 12v8.5H10z"/>',
    image: '<path d="M3.5 5h17v14h-17zM3.5 17L9 11.5l4 4 3-3 4.5 4.5"/><path class="f" d="M15.5 6.9l1.7 1.7-1.7 1.7-1.7-1.7z"/><path class="o" d="M3.5 19v-2L9 11.5l4 4 3-3 4.5 4.5v2z"/>',
    camera: '<path d="M3.5 8h4L9 5h6l1.5 3h4v11.5h-17zM12 9.8l3.7 3.7-3.7 3.7-3.7-3.7z"/><path class="o" d="M8.3 13.5h7.4L12 17.2z"/>',
    mic: '<path d="M9 3.5h6V14H9zM5.5 11v4L9 18h6l3.5-3v-4M12 18v3"/><path class="o" d="M12 3.5h3V14h-3z"/>',
    phone: '<path d="M4.5 4.5H9l1.5 4.5L8 11l5 5 2-2.5 4.5 1.5v4.5H16L4.5 8z"/><path class="o" d="M4.5 4.5L19.5 19.5H16L4.5 8z"/>',
    mail: '<path d="M3.5 5.5h17v13h-17zM3.5 5.5L12 13l8.5-7.5"/><path class="o" d="M3.5 5.5h17L12 13z"/>',
    chat: '<path d="M4 4.5h16V16h-8.5L7 20.5V16H4z"/><path class="o" d="M20 4.5V16H8.5z"/>',
    send: '<path d="M3.5 10.5l17-7-7 17-3-7zM10.5 13.5l10-10"/><path class="o" d="M10.5 13.5l10-10-7 17z"/>',
    share: '<path d="M12 15V4M7.5 8L12 3.5 16.5 8M5 12.5V20h14v-7.5"/>',
    download: '<path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5M5 15v5h14v-5"/>',
    link: '<path d="M10.5 7.5H3.5v9h7M13.5 7.5h7v9h-7M8 12h8"/>',
    copy: '<path d="M8.5 8.5H20V20H8.5zM15.5 8.5V4H4v11.5h4.5"/><path class="o" d="M20 8.5V20H8.5z"/>',
    lock: '<path d="M5 10.5h14V20H5zM8 10.5v-4L10 4h4l2 2.5v4"/><path class="o" d="M12 10.5h7V20h-7z"/>',
    info: '<path d="M8.5 3.5h7l5 5v7l-5 5h-7l-5-5v-7zM12 11v6"/><path class="f" d="M10.8 6.7h2.4v2.4h-2.4z"/>',
    warn: '<path d="M12 3.5L21 20H3zM12 9.5v5"/><path class="f" d="M10.9 15.9h2.2v2.2h-2.2z"/><path class="o" d="M12 3.5L21 20h-9z"/>',
    refresh: '<path d="M19 9l-3.5-4h-7L5 8.5v7L8.5 19h7l3.5-3.5M19.5 3.5V9H14"/>',
    filter: '<path d="M4 5h16l-6.5 7.5V20l-3-2.5v-5z"/><path class="o" d="M12 5h8l-6.5 7.5V20L12 18.7z"/>',
    pin: '<path d="M12 21l-6.5-8.5V7L9 3.5h6L18.5 7v5.5z"/><path class="f" d="M12 7.2l2.4 2.4L12 12 9.6 9.6z"/><path class="o" d="M18.5 12.5L12 21l-6.5-8.5z"/>',
    cart: '<path d="M2.5 4.5H6L8.5 15h9.7l2.3-8H6.6"/><path class="f" d="M9.5 17l2 2-2 2-2-2zM17 17l2 2-2 2-2-2z"/>',
    money: '<path d="M3 6.5h18v11H3z"/><path class="f" d="M12 9.2l2.8 2.8-2.8 2.8L9.2 12z"/><path class="o" d="M21 6.5v11H3z"/>',
    bolt: '<path d="M13.5 3L5 13.5h6L10 21l9-11h-6.5z"/><path class="o" d="M12.5 10H19l-9 11 1-7.5z"/>',
    drop: '<path d="M12 3L5.5 11.5V16l3.5 4.5h6l3.5-4.5v-4.5z"/><path class="o" d="M12 3l6.5 8.5V16L15 20.5h-3z"/>',
    fire: '<path d="M12 3l5.5 7.5V16L14 20.5h-4L6.5 16v-5L9 8.5l1.5 2.5z"/><path class="o" d="M12 3l5.5 7.5V16L14 20.5h-2z"/>',
    moon: '<path d="M10.5 3.5L5 8v7.5l5 5h5.5l4-4.5H14l-3.5-4z"/>',
    sun: '<path d="M12 7.5l4.5 4.5-4.5 4.5L7.5 12zM12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"/><path class="o" d="M16.5 12L12 16.5 7.5 12z"/>',
    pause: '<path stroke-width="3.4" d="M8.5 5.5v13M15.5 5.5v13"/>',
    stop: '<path d="M6 6h12v12H6z"/><path class="o" d="M18 6v12H6z"/>',
    undo: '<path d="M9.5 4.5L4.5 9.5l5 5M4.5 9.5h11l4 3.5v3l-4 3.5H9"/>',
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
  /* component */
  // A cover hinged to the left edge: it swings open, and pushing it swings it shut.
  style("fold-side-menu", `
ui-side-menu{display:none;position:fixed;z-index:60;inset:0 auto 0 0;width:min(316px,86vw);height:auto;max-height:none;margin:0;box-sizing:border-box;border:solid transparent;border-width:var(--safe-top,0px) 0 var(--safe-bottom,0px);padding:30px 0 20px;overflow:hidden auto;overscroll-behavior:contain;background:linear-gradient(270deg,rgb(var(--ui-shade)/.16),transparent 16px),var(--ui-raised);color:var(--ui-ink);font:650 var(--ui-text)/1.2 var(--ui-font);transform-origin:0 50%;outline:0;touch-action:pan-y;-webkit-user-select:none;user-select:none}
ui-side-menu[data-shown]{display:block}
${veil("ui-side-menu","rgb(3 18 18/.56)")}
ui-side-menu>[data-ui="title"]{margin:0 20px 20px;font:750 38px/1.02 ${big}}
ui-side-menu>button{all:unset;position:relative;display:flex;align-items:center;gap:16px;box-sizing:border-box;width:100%;height:56px;padding:0 20px;box-shadow:inset 0 1px 0 var(--ui-line);background:linear-gradient(color-mix(in srgb,var(--ui-ink) 6%,transparent),transparent);color:var(--ui-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-side-menu>button:nth-of-type(even){background:none}
ui-side-menu>button::before,ui-side-menu [data-ui="sign"]{content:"";flex:none;width:25px;height:25px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-side-menu>button:not([data-icon])::before{display:none}
ui-side-menu>button[data-badge]::after,ui-side-menu [data-ui="count"]{content:attr(data-badge);margin-left:auto;font:700 21px/1 ${big};font-variant-numeric:tabular-nums}
ui-side-menu>button:active{background:color-mix(in srgb,var(--ui-ink) 12%,transparent)}
ui-side-menu>button:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px}
ui-side-menu>button[aria-current]:focus-visible{z-index:3;color:transparent;outline-color:var(--ui-accent)}
ui-side-menu>hr{margin:0;height:14px;border:0;box-shadow:inset 0 1px 0 var(--ui-line)}
ui-side-menu [data-fold-flaps]>span>i{--_f:18px;justify-content:flex-start;gap:16px;padding:0 24px 0 20px;border-radius:0 3px 3px 0}
ui-side-menu [data-fold-flaps] [data-ui="count"]{margin-right:10px}`);

  class SideMenu extends UI {
    static observedAttributes = ["open", "label", "value"];
    get places() { return [...this.children].filter((el) => el.matches("button:not([data-ui])")); }
    build() {
      this.setAttribute("role", "dialog");
      this.setAttribute("aria-modal", "true");
      this.heading = this.part("div", "title");
      this.flap = flaps(this);
      this.prepend(this.heading);
      const turn = (deg) => `perspective(1100px) rotateY(${deg}deg)`;
      this.motion = over(this, { ...hinge(this, turn, 540), dismiss: (why) => this.close(why) });
      this.addEventListener("click", (e) => {
        const place = this.places.find((el) => el.contains(e.target));
        if (!place) return;
        if (place.value && place.value !== this.value) { this.value = place.value; this.tell("change", { value: this.value }); }
        clearTimeout(this._soon);
        this._soon = setTimeout(() => this.close("choice"), calm.matches ? 0 : 330); // Once the flap has landed.
      });
      let from = null, pull = 0, last = 0, time = 0, speed = 0;
      this.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; pull = 0; last = e.clientX; time = e.timeStamp; speed = 0; });
      this.addEventListener("pointermove", (e) => {
        if (!from || e.pointerId !== from.id) return;
        const x = from.x - e.clientX;
        if (!from.on) {
          if (x < 10 || x < Math.abs(e.clientY - from.y)) return;
          from.on = true;
          this.setPointerCapture?.(e.pointerId);
        }
        speed = (last - e.clientX) / Math.max(1, e.timeStamp - time);
        last = e.clientX; time = e.timeStamp;
        pull = Math.max(0, x);
        this.motion.hold(turn(lean(this.offsetWidth, pull, 1100)));
      });
      const up = (e) => {
        if (!from) return;
        const on = from.on;
        from = null;
        if (!on) return;
        if (e.type === "pointerup" && (speed > .4 || pull > this.offsetWidth * .4)) this.close("drag");
        else this.motion.settle();
      };
      this.addEventListener("pointerup", up);
      this.addEventListener("pointercancel", up);
    }
    show() { this.open = true; }
    close(why = "app") {
      clearTimeout(this._soon);
      if (!this.open) return;
      this._why = why;
      this.open = false;
    }
    draw() {
      this.heading.textContent = this.label;
      this.heading.style.display = this.label ? "" : "none";
      this.setAttribute("aria-label", this.label || "Menu");
      if (this.open !== this.motion.shown) {
        if (this.open) { this.motion.show(); this.tell("open"); }
        else {
          const why = this._why || "app";
          this.motion.hide(why);
          this._why = undefined;
          this.tell("close", { why });
        }
      }
      const all = this.places;
      all.forEach((el) => {
        el.type = "button";
        if (el.dataset.icon) setIcon(el, el.dataset.icon);
        if (el.value && el.value === this.value) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
      });
      const on = all.find((el) => el.hasAttribute("aria-current"));
      if (!on) this.flap.clear();
      if (!on || !this.open) return;
      this.flap.lay({ left: "0px", right: "10px", top: `${on.offsetTop}px`, height: `${on.offsetHeight}px` }, (face) => {
        if (on.dataset.icon) { const sign = this.part("span", "sign"); setIcon(sign, on.dataset.icon); face.append(sign); }
        word(face, on.textContent.trim());
        if (on.dataset.badge) { const count = this.part("span", "count"); count.textContent = on.dataset.badge; face.append(count); }
      });
    }
  }
  reflect(SideMenu, ["label", "value"], ["open"]);
  define("ui-side-menu", SideMenu);
})();
