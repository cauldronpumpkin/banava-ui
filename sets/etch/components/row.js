/* Banava UI, Etch set. <ui-row> 2.0.1. How to use it: spec/notes/row.md */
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
  // Etch's own motion and lines. --etch-ac is the app's accent as a line, a tick or a word on the page:
  // the same colour, made darker on a light page or lighter on a dark one when it would be hard to read.
  const clear = (limit) => `--etch-ac:oklch(from var(--ui-accent) ${limit} c h)`;
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  style("etch", `
:where(:root){--etch-ease:cubic-bezier(.2,.75,.2,1);--etch-ac:var(--ui-accent)}
@supports (color:oklch(from red l c h)){:where(:root){${clear("min(l,.46)")}}${nights(clear("max(l,.78)"))}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@property --_dot{syntax:"<length>";inherits:false;initial-value:0px}
@keyframes etch-turn{to{rotate:1turn}}
@keyframes etch-breathe{50%{opacity:.35}}`);
  const EASE = "cubic-bezier(.2,.75,.2,1)";
  /** Titles and large figures: the theme's display font if it has one. */
  const big = "var(--ui-display,var(--ui-font))";
  /* end motion */
  /* icons */
  // Etch's icons: one fine, even line, open where a shape doesn't need closing. weight makes the line of
  // a chosen one heavier.
  const ICONS = {
    play: '<path d="M7.5 4.8v14.4L19 12z"/>',
    plus: '<path d="M12 4.5v15M4.5 12h15"/>',
    minus: '<path d="M4.5 12h15"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    today: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8M8 15h3"/>',
    list: '<path d="M9 6h11.5M9 12h11.5M9 18h11.5M3.5 6H5M3.5 12H5M3.5 18H5"/>',
    chart: '<path d="M3 20.5h18M6.5 16.5v-4M12 16.5V4.5M17.5 16.5V9"/>',
    settings: '<path d="M2.5 7.5h9M18.5 7.5h3M2.5 16.5h3M12.5 16.5h9"/><circle cx="15" cy="7.5" r="3.2"/><circle cx="9" cy="16.5" r="3.2"/>',
    clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 6.5V12l4 2.5"/>',
    bell: '<path d="M5.5 17v-7a6.5 6.5 0 0 1 13 0v7M3 17h18M9.5 20.8h5"/>',
    trash: '<path d="M3.5 6.5h17M9 6.5v-3h6v3M5.8 6.5l1 14h10.4l1-14M10 10.5v6M14 10.5v6"/>',
    edit: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM13.5 7l3.5 3.5"/>',
    music: '<path d="M9.5 17.5V5.5L20 3.5v12"/><circle cx="6.7" cy="17.5" r="2.8"/><circle cx="17.2" cy="15.5" r="2.8"/>',
    book: '<path d="M12 6.5C10 4.8 7 4.3 3 4.5v14c4-.2 7 .3 9 2 2-1.7 5-2.2 9-2v-14c-4-.2-7 .3-9 2zM12 6.5v14"/>',
    beat: '<path d="M9 3.5h6l4 17H5zM6.5 14.5h11M12 14.5L18.5 6"/>',
    eye: '<path d="M2.5 12C5 7.8 8.2 5.8 12 5.8s7 2 9.5 6.2c-2.5 4.2-5.7 6.2-9.5 6.2S5 16.2 2.5 12z"/><circle cx="12" cy="12" r="2.9"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
    up: '<path d="M4.5 15.5L12 8l7.5 7.5"/>',
    down: '<path d="M4.5 8.5L12 16l7.5-7.5"/>',
    more: '<circle cx="5" cy="12" r="1.2" fill="#000"/><circle cx="12" cy="12" r="1.2" fill="#000"/><circle cx="19" cy="12" r="1.2" fill="#000"/>',
    menu: '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.5 15.5l5.5 5.5"/>',
    home: '<path d="M3.5 11L12 3.5l8.5 7.5M5.5 9.5v11h13v-11M12 20.5v-6"/>',
    user: '<circle cx="12" cy="8" r="4.3"/><path d="M4 20.5v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"/>',
    people: '<circle cx="9" cy="8" r="3.8"/><path d="M2 20.5V19a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1.5M16 4.5a3.8 3.8 0 0 1 0 7M18.5 14.5A5 5 0 0 1 22 19.2v1.3"/>',
    heart: '<path d="M12 20.3C6 16.3 3 12.8 3 9.2a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 3.6-3 7.1-9 11.1z"/>',
    star: '<path d="M12 3l2.7 6 6.3.700-4.7 4.3 1.3 6.3L12 17.2l-5.6 3.1L7.7 14 3 9.7 9.3 9z"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h14l-3.5 5 3.5 5h-14"/>',
    tag: '<path d="M3.5 3.5H12l8.5 8.5-8.5 8.5L3.5 12z"/><circle cx="8" cy="8" r="1.3"/>',
    folder: '<path d="M3 19.5V5h6.5l2 3H21v11.5zM3 11h18"/>',
    file: '<path d="M5.5 3.5H14L18.5 8v12.5h-13zM14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
    image: '<path d="M3 5h18v14.5H3zM3 16l5-4.5 4 3.5 4-4 5 4.5"/><circle cx="8.3" cy="8.8" r="1.3"/>',
    camera: '<path d="M3 7.5h4.5l1.7-3h5.6l1.7 3H21v12H3z"/><circle cx="12" cy="13" r="3.7"/>',
    mic: '<rect x="8.8" y="3" width="6.4" height="11.5" rx="3.2"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V21M8.5 21h7"/>',
    phone: '<path d="M8.7 3.5l2 5-2.5 1.8a12 12 0 0 0 5.5 5.5l1.8-2.5 5 2v3.2a2 2 0 0 1-2.2 2C10.5 19.8 4.2 13.5 3.5 5.7a2 2 0 0 1 2-2.2z"/>',
    mail: '<path d="M3 5.5h18v13.5H3zM3 6l9 7.5L21 6"/>',
    chat: '<path d="M4 4.5h16v12h-8.5L7 20.5v-4H4zM8 8.7h8M8 12.3h5"/>',
    send: '<path d="M21 3L3 10l7 4 4 7zM10 14L21 3"/>',
    share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M7.5 11.5H5v9h14v-9h-2.5"/>',
    download: '<path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5M4 16v4.5h16V16"/>',
    link: '<path d="M9.5 14.5l5-5M11 6.5l1.8-1.8a4.6 4.6 0 0 1 6.5 6.5L17.5 13M13 17.5l-1.8 1.8a4.6 4.6 0 0 1-6.5-6.5L6.5 11"/>',
    copy: '<path d="M8.5 8.5h12v12h-12zM15.5 5.5v-2h-12v12h2"/>',
    lock: '<path d="M4.5 10.5h15v10h-15zM8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.5M12 7.3v.4"/>',
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8L20 8.5M20 3.5v5h-5"/>',
    filter: '<path d="M3 6h18M6.5 12h11M10 18h4"/>',
    pin: '<path d="M12 21.5C7.5 16.7 5 13.2 5 10a7 7 0 0 1 14 0c0 3.2-2.5 6.7-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
    cart: '<path d="M2.5 4h3l2.3 11.5h10.7L21 7.5H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    money: '<path d="M2.5 6h19v12h-19zM6 12h.500M17.5 12h.500"/><circle cx="12" cy="12" r="2.8"/>',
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
  const icon = (name, weight = 1.9) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight) => name ? el.style.setProperty("--_icon", icon(name, weight)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--etch-ac)", pick: "var(--ui-accent)", onPick: "var(--ui-on-accent)", edge: "var(--ui-ink-3)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "color-mix(in srgb,var(--ui-ink) 7%,var(--ui-bg))", well: "var(--ui-raised)", page: "var(--ui-bg)", mid: "var(--ui-ink-3)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--etch-ease)", time: ".3s", round: "22px", small: "13px", strong: 700, plain: 500,
    title: (px) => `font:450 ${px}px/1.25 ${big};letter-spacing:-.015em`,
    figure: (px) => `font:450 ${px}px/1 ${big};letter-spacing:-.035em`,
    focus: "outline:3px solid var(--ui-ink);outline-offset:3px",
    /** Something to tap that can be chosen: the thin line goes round it, and turns heavy. */
    key: (s, on) => `${s}{border-radius:20px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);color:var(--ui-ink);transition:box-shadow .2s var(--etch-ease)}${s}:active{box-shadow:inset 0 0 0 4px var(--etch-ac)}${s}${on}{box-shadow:inset 0 0 0 5px var(--etch-ac);color:var(--etch-ac);font-weight:700}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:32px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:700}${s}:active{box-shadow:inset 0 0 0 60px color-mix(in srgb,currentColor 16%,transparent)}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** A small control beside other things: ringed. */
    knob: (s) => `${s}{border-radius:24px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);color:var(--ui-ink)}${s}:active{box-shadow:inset 0 0 0 5px var(--etch-ac);color:var(--etch-ac)}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:24px;color:var(--ui-ink)}${s}:active{box-shadow:inset 0 0 0 5px var(--etch-ac);color:var(--etch-ac)}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-2px}`,
    /** The frame of something you write in. */
    box: (s, busy, wrong) => `${s}{border-radius:22px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);transition:box-shadow .2s var(--etch-ease)}${busy}{box-shadow:inset 0 0 0 4px var(--etch-ac)}${wrong}{box-shadow:inset 0 0 0 4px var(--ui-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:22px;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:2px solid var(--ui-ink-3);border-radius:22px;background:var(--ui-raised);color:var(--ui-ink)}`,
    /** Something new comes in: it is uncovered from its left, as a line is drawn. */
    arrive: (el, time = 320, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ clipPath: "inset(-6px 100% -6px -6px)" }, { clipPath: "inset(-6px)" }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 12, thick: 20,
  };
  /* end look */
  /* more-row */
  // A picture at the start of a row in place of the icon.
  const pictureStyle = `
ui-row[src]:not([src=""])>[data-ui="icon"]{width:46px;height:46px;margin-right:14px;border-radius:${look.small};background:${look.slot} var(--_picture) center/cover no-repeat;-webkit-mask:none;mask:none}
ui-row>[data-start]{grid-area:1/1;margin-right:14px}
ui-row:has(>[data-start])>[data-ui="icon"]{display:none!important}
ui-row [data-ui="label"]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow-wrap:break-word}
ui-row>[data-ui="value"]{min-width:0;overflow:hidden;text-overflow:ellipsis;padding-block:.25em;margin-block:-.25em}
/* A long list's rows are all one height. */
ui-long-list ui-row [data-ui="label"]{display:block;white-space:nowrap}`;
  /* end more-row */
  /* line */
  // The one line. Components that stand under each other share it: it crosses one, goes down the side, comes back across the
  // next, and ends in the main button or in a small ring. Each component says in _rail() where the line crosses it; the column
  // they stand in draws it as one path, in the first of them. Alone, a component keeps its own piece, with both ends finished.
  const EDGE = 1, TURN = 18, SIDE = 20;
  style("etch-line", `
svg[data-ui="line"]:not(#_){position:absolute;top:0;left:0;width:1px;height:1px;margin:0;overflow:visible;pointer-events:none;rotate:none}
svg[data-ui="line"]:not(#_) path{fill:none;stroke:var(--ui-ink-3);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:none;opacity:1}
svg[data-ui="line"]:not(#_) circle{fill:var(--etch-page,var(--ui-bg));stroke:var(--ui-ink-3);stroke-width:2.25}`);
  const n1 = (v) => Math.round(v * 10) / 10;
  /** A path through [x, y] points with round turns; a third number is the radius of that turn. */
  const bend = (all, r = TURN) => {
    const p = all.filter((a, i) => !i || Math.hypot(a[0] - all[i - 1][0], a[1] - all[i - 1][1]) > .4);
    return p.map((a, i) => {
      const b = p[i - 1], c = p[i + 1];
      if (!b) return `M${n1(a[0])} ${n1(a[1])}`;
      const before = Math.hypot(b[0] - a[0], b[1] - a[1]), after = c && Math.hypot(c[0] - a[0], c[1] - a[1]);
      const turn = c && Math.min(a[2] ?? r, before / 2, after / 2), flat = c && Math.abs((a[0] - b[0]) * (c[1] - a[1]) - (a[1] - b[1]) * (c[0] - a[0])) < .5;
      if (!c || flat || turn < .5) return `L${n1(a[0])} ${n1(a[1])}`;
      const at = (q, long) => `${n1(a[0] + (q[0] - a[0]) / long * turn)} ${n1(a[1] + (q[1] - a[1]) / long * turn)}`;
      return `L${at(b, before)}Q${n1(a[0])} ${n1(a[1])} ${at(c, after)}`;
    }).join("");
  };
  /** The same way as points close to each other. `turns` has, for each of the given points, how far along its bend starts, is halfway and ends. */
  const along = (all, r = TURN) => {
    const seat = [], p = [];
    for (const a of all) { const b = p.at(-1); if (!b || Math.hypot(a[0] - b[0], a[1] - b[1]) > .4) p.push(a); seat.push(p.length - 1); }
    const way = [[p[0][0], p[0][1]]], far = [0], turns = [[0, 0, 0]];
    const to = (x, y) => { const [a, b] = way.at(-1), long = Math.hypot(x - a, y - b); if (long > .05) { way.push([x, y]); far.push(far.at(-1) + long); } };
    p.slice(1).forEach((a, i) => {
      const b = p[i], c = p[i + 2];
      if (!c) { to(a[0], a[1]); turns.push([far.at(-1), far.at(-1), far.at(-1)]); return; }
      const before = Math.hypot(b[0] - a[0], b[1] - a[1]), after = Math.hypot(c[0] - a[0], c[1] - a[1]), turn = Math.min(a[2] ?? r, before / 2, after / 2), mark = [];
      const s = [a[0] + (b[0] - a[0]) / before * turn, a[1] + (b[1] - a[1]) / before * turn], e = [a[0] + (c[0] - a[0]) / after * turn, a[1] + (c[1] - a[1]) / after * turn], n = 2 * Math.ceil(turn / 2);
      to(s[0], s[1]); mark.push(far.at(-1));
      for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; to(u * u * s[0] + 2 * t * u * a[0] + t * t * e[0], u * u * s[1] + 2 * t * u * a[1] + t * t * e[1]); if (k === n / 2) mark.push(far.at(-1)); }
      turns.push([mark[0], mark[1] ?? mark[0], far.at(-1)]);
    });
    return { way, far, turns: seat.map((k) => turns[k]) };
  };
  /**
   * The line getting heavy on its way, from `from` to `to`, and thin again in the same easy curve on both sides and both edges, over
   * `ease`: one filled shape, so that it is the line itself that swells and nothing lies on top of it with an end of its own.
   */
  const swell = ({ way, far }, from, to, ease, wide, thin = 2) => {
    const all = far.at(-1), start = Math.max(0, from - ease), end = Math.min(all, to + ease), n = Math.max(2, Math.ceil((end - start) / 1.5)), left = [], right = [];
    let i = 1;
    const at = (d) => { while (i > 1 && far[i - 1] > d) i--; while (i < far.length - 1 && far[i] < d) i++; const a = way[i - 1], b = way[i], k = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const f = (v) => +v.toFixed(2);
    for (let s = 0; s <= n; s++) {
      const d = start + (end - start) * s / n, [x, y] = at(d), [a, b] = at(Math.max(0, d - 2)), [c, e] = at(Math.min(all, d + 2)), size = Math.hypot(c - a, e - b) || 1;
      const k = Math.max(0, Math.min(1, (d - from) / ease + 1, (to - d) / ease + 1)), half = (thin + (wide - thin) * (1 - Math.cos(Math.PI * k)) / 2) / 2, nx = -(e - b) / size * half, ny = (c - a) / size * half;
      left.push(`${f(x + nx)} ${f(y + ny)}`); right.push(`${f(x - nx)} ${f(y - ny)}`);
    }
    return `M${left.join("L")}L${right.reverse().join("L")}Z`;
  };
  /** From where to where the line is heavy as it runs over points i and i + 1, and how much room it has to get there: the same on both sides. */
  const heft = ({ far, turns }, i, reach = 64) => {
    const from = turns[i][1], to = turns[i + 1][1];
    return [from, to, Math.max(20, Math.min(reach, from - (turns[i - 1]?.[0] ?? 0), (turns[i + 2]?.[2] ?? far.at(-1)) - to))];
  };
  /** Heavy where the line leaves its course and goes round something, along points i and i + 1; `deep` keeps it heavy down the sides too. */
  const pocket = (path, points, i, wide = 6, r = TURN, deep = false) => {
    const way = along(points, r);
    let [from, to, ease] = heft(way, i, deep ? 1e3 : undefined);
    if (deep && ease > 48) { from -= ease - 48; to += ease - 48; ease = 48; }
    put(path, "d", swell(way, from, to, ease, wide));
    return points;
  };
  /** A piece of line a component draws itself, heavy or dark, over the thin one. */
  const stroke = (host, name = "art", count = 1) => {
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.dataset.ui = name;
    svg.setAttribute("aria-hidden", "true");
    svg.append(...Array.from({ length: count }, () => doc.createElementNS("http://www.w3.org/2000/svg", "path")));
    host?.append(svg);
    return svg;
  };
  const put = (el, name, value) => { if (el.getAttribute(name) !== String(value)) el.setAttribute(name, value); };

  const theirs = (el) => [...el.children].filter((one) => !one.dataset.ui && !one.matches("script,style,template,link,[data-end],[data-start]") && one.getClientRects().length && !/fixed|absolute/.test(getComputedStyle(one).position));
  const isCard = (el) => el.localName === "ui-card";
  /** Says where the line crosses it. One that could not be built says nothing, and the line goes round it. */
  const joins = (el) => el._ready && !!el._rail;
  /** A card that holds nothing but pieces of the line lets it through. One of another set is a room of its own. */
  const through = (el) => { if (!isCard(el) || !joins(el) || el.hasAttribute("pressable")) return false; const all = theirs(el); return all.length > 0 && all.every(joins); };
  /** A wrapper of the app's own whose pieces stand side by side: their box for each row, if all rows are as wide. */
  const beside = (el) => {
    if (joins(el) || el.localName.includes("-") || !/^(div|section|form|li|ul|main|article)$/.test(el.localName)) return null;
    const all = theirs(el);
    if (all.length < 2 || all.length > 12 || !all.every(joins)) return null;
    const rows = [];
    for (const one of all) { const box = one.getBoundingClientRect(), row = rows.at(-1); if (row && Math.abs(row.top - box.top) < 2 && box.left > row.right - 2) { row.parts.push(one); row.right = box.right; row.bottom = Math.max(row.bottom, box.bottom); } else rows.push({ parts: [one], top: box.top, bottom: box.bottom, left: box.left, right: box.right }); }
    return rows[0].parts.length > 1 && rows.every((row) => Math.abs(row.left - rows[0].left) < 2 && Math.abs(row.right - rows[0].right) < 2) ? rows : null;
  };
  /** What stands in a column, from top to bottom; null where something else stands between. */
  const standing = (col) => theirs(col).flatMap((el) => {
    if (through(el)) { el.toggleAttribute("data-through", true); return standing(el); }
    if (isCard(el)) el.toggleAttribute("data-through", false);
    if (joins(el)) { const { top, bottom, left, right } = el.getBoundingClientRect(); return [{ parts: [el], top, bottom, left, right }]; }
    return beside(el) || [{ none: el }];
  });

  class Column {
    constructor(el) {
      this.el = el;
      if (globalThis.ResizeObserver) this.size = new ResizeObserver(() => this.soon());
      this.size?.observe(el);
      this.kids = new MutationObserver((list) => { if (list.some((one) => [...one.addedNodes, ...one.removedNodes].some((node) => node.nodeType === 1 && node.dataset?.ui !== "line"))) this.soon(); });
      this.kids.observe(el, { childList: true });
      this.seen = new WeakSet([el]);
      doc.fonts?.ready.then(() => this.soon());
    }
    soon() { this._next ||= requestAnimationFrame(() => { this._next = 0; this.draw(); }); }
    draw() {
      if (!this.el.isConnected || !this.el.getClientRects().length || through(this.el) || beside(this.el)) return; // Seen through: the column round it draws.
      if (this.el.closest("ui-letters,ui-long-list,ui-swipe-deck,ui-board,ui-leaderboard")) return this.clear(standing(this.el).filter((one) => !one.none)); // These have lines of their own.
      if (joins(this.el) && !isCard(this.el)) { const all = standing(this.el).filter((one) => !one.none); for (const one of all) this.sides(one, "", "", "", true); return this.clear(all); } // A piece of the line with rows in it, such as a list to sort.
      const room = isCard(this.el); // Lines round things in a card would be frames in a frame; what the line itself says stays.
      const runs = [[]];
      for (const one of standing(this.el)) {
        if (one.none) { runs.at(-1).after = one.none; runs.push([]); continue; }
        for (const part of one.parts) for (const el of [part, part.parentElement]) if (!this.seen.has(el)) { this.seen.add(el); this.size?.observe(el); if (el !== part) this.kids.observe(el, { childList: true }); }
        one.row = one.parts.every((el) => el.localName === "ui-row");
        const run = runs.at(-1), last = run.at(-1), near = last && one.top - last.bottom > -2 && one.top - last.bottom < 44 && Math.abs(last.left - one.left) < 3 && Math.abs(last.right - one.right) < 3;
        if (near && last.row && one.row && one.top - last.bottom < 21 && one.parts[0].parentElement === last.parts.at(-1).parentElement) { last.parts.push(...one.parts); last.bottom = one.bottom; continue; }
        if (!last || near && !room) run.push(one); else { run.after = one.parts[0]; runs.push([one]); }
      }
      for (const run of runs) if (run.length) this.run(run, room);
    }
    /** Draws one stretch. Inside a card the pieces stay apart. */
    run(all, inside) {
      const host = all[0].parts[0], o = host.getBoundingClientRect();
      // What only goes along with the line draws none by itself, and neither does a frame in a card.
      for (const one of all) one.room = one.parts[0]._room;
      if (all.every((one) => one.room === "soft") || inside && all[0].room) { for (const one of all) this.sides(one, "", "", "", true); this.clear(all); return; }
      const points = [], lone = all.length < 2;
      let side = lone && all[0].room ? "r" : "l", ring = null;
      const from = side;
      all.forEach((one, i) => {
        const x = [one.left - o.left, one.top - o.top], under = one.room && i && all[i - 1].parts.length === 1 && all[i - 1].parts[0]._lid, above = i && !under ? side : ""; // Under a lid a room needs no line of its own over it.
        let rail;
        if (under) rail = [];
        else if (one.row || one.room) rail = [[one.left - o.left + EDGE, x[1] + EDGE], [one.right - o.left - EDGE, x[1] + EDGE]];
        else rail = one.parts.flatMap((el, k) => {
          // Of several side by side only the outer ones have an end.
          const box = el.getBoundingClientRect(), many = one.parts.length - 1, way = many && lone && k === many ? "r" : side, end = !many || (lone ? k === 0 || k === many : i === 0 && k === (side === "r" ? many : 0));
          return el._rail(way, lone && !many, i === 0 && end, i === all.length - 1).map(([a, b, r]) => r === undefined ? [a + box.left - o.left, b + box.top - o.top] : [a + box.left - o.left, b + box.top - o.top, r]); });
        if (side === "r" && !under && rail[0][0] < rail.at(-1)[0]) rail.reverse();
        points.push(...rail);
        const was = side;
        if (!under) side = rail.at(-1)[0] > (one.left + one.right) / 2 - o.left ? "r" : "l";
        const last = i === all.length - 1;
        this.sides(one, above, one.room || !last ? side : "", one.room ? "" : was);
        if (!last) return;
        const end = this.button(all.after, one, side, o), low = one.bottom - o.top - EDGE, edge = (at) => (at === "r" ? one.right - o.left - EDGE : one.left - o.left + EDGE);
        if (one.room) {
          if (end && end.side === side) points.push([edge(side), end.y]);
          else {
            const over = side === "r" ? "l" : "r";
            points.push([edge(side), low], [edge(over), low]);
            if (end) points.push([edge(over), end.y]); else ring = [edge(over), low];
          }
        } else if (end && end.side === side) points.push([edge(side), end.y]);
        else if (!lone && !one.parts.at(-1)._ends) ring = rail.at(-1);
      });
      if (ring) { const over = points.at(-1), before = points.at(-2), long = Math.hypot(over[0] - before[0], over[1] - before[1]) || 1; points[points.length - 1] = [over[0] - (over[0] - before[0]) / long * 5, over[1] - (over[1] - before[1]) / long * 5]; }
      const svg = host._line ||= (() => { const art = stroke(null, "line"); art.append(doc.createElementNS("http://www.w3.org/2000/svg", "circle")); return art; })();
      if (svg.parentNode !== host) host.append(svg); // Last, so that the app finds its own children first; what is heavy lies over it by z-index.
      svg.style.display = "";
      const fresh = !svg._once;
      svg._once = true;
      put(svg.firstChild, "d", bend(points));
      const dot = svg.lastChild;
      dot.style.display = ring ? "" : "none";
      if (ring) { put(dot, "cx", n1(ring[0] + (ring[0] > o.width / 2 ? -1 : 1))); put(dot, "cy", n1(ring[1])); put(dot, "r", 5); }
      if (fresh && !calm.matches && svg.animate) { svg.firstChild.setAttribute("pathLength", 1); svg.firstChild.animate([{ strokeDasharray: "0 2" }, { strokeDasharray: "1 2" }], { duration: 700, easing: "cubic-bezier(.3,.1,.2,1)" }).onfinish = () => svg.firstChild.removeAttribute("pathLength"); }
      this.clear(all, host);
    }
    clear(all, host) { for (const one of all) for (const el of one.parts) if (el !== host && el._line) el._line.style.display = "none"; }
    /** Room for the line where it goes down beside what a piece holds: above its crossing and below it. */
    sides(one, above, below, was, apart) {
      one.parts.forEach((el, i) => {
        const first = i === 0 || one.row, last = i === one.parts.length - 1 || one.row, room = (way, at, end) => (way === at && end ? SIDE : 0);
        const set = (name, px) => { px += "px"; if (el.style.getPropertyValue(name) !== px) el.style.setProperty(name, px); };
        set("--etch-al", room(above, "l", first)); set("--etch-ar", room(above, "r", last)); set("--etch-bl", room(below, "l", first)); set("--etch-br", room(below, "r", last));
        if (!one.room) return;
        set("--etch-pad", one.room === "soft" && !apart ? 18 : 0);
        put(el, "data-down", below);
      });
    }
    /** The main button right under a stretch, if the line can run down into it. */
    button(el, one, side, o) {
      const all = !el ? [] : el.localName === "ui-button" || el.localName === "ui-action-bar" ? [el] : el.localName.includes("-") ? [] : [...el.querySelectorAll("ui-button,ui-action-bar")];
      for (const button of all) {
        const box = button.getBoundingClientRect();
        if (/quiet|plain|danger/.test(button.getAttribute("kind")) || box.top - one.bottom > 44 || box.top < one.bottom - 2) continue;
        for (const way of [side, side === "r" ? "l" : "r"]) if (way === "l" ? Math.abs(box.left - one.left) < 4 : Math.abs(box.right - one.right) < 4) return { side: way, y: box.top - o.top + 15 };
      }
      return null;
    }
  }
  /** Draws the line again around el: where it stands may have changed, or what it shows. now: in this frame, while it moves. */
  const lineUp = (el, now) => {
    let col = el.parentElement;
    while (col && (through(col) || beside(col))) col = col.parentElement;
    if (!col) return;
    col._etchLine ||= new Column(col);
    if (now) col._etchLine.draw(); else col._etchLine.soon();
  };
  /** Moves el._x (or another number) to a new place and draws on the way, so that the heavy piece and the thin line it leaves move as one. */
  /** Words the line has to cross on its way keep a little of the page round their letters, so that it goes behind them. */
  const behind = ["2px 0", "-2px 0", "0 2px", "0 -2px"].map((at, i) => `${i ? "" : "filter:"}drop-shadow(${at} 0 var(--etch-page,var(--ui-bg)))`).join(" ");
  const glide = (el, to, draw, time = 300, key = "_x") => {
    const from = el[key], runs = el._runs ||= {};
    cancelAnimationFrame(runs[key]);
    if (from === undefined || from === to || calm.matches || !el.isConnected) { el[key] = to; el.removeAttribute("data-moving"); return draw(false); }
    el.setAttribute("data-moving", "");
    const start = performance.now(), go = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / time));
      el[key] = from + (to - from) * (1 - (1 - k) ** 3);
      draw(true);
      if (k < 1) runs[key] = requestAnimationFrame(go); else el.removeAttribute("data-moving");
    };
    runs[key] = requestAnimationFrame(go);
  };
  /** Where you write, the line lies like a tray: an end that leads nowhere is turned up. */
  const tray = (el, y, side, lone, first) => {
    const w = el.offsetWidth, l = lone || first && side === "l", r = lone || first && side === "r";
    return [...(l ? [[EDGE, y - 13]] : []), [EDGE, y], [w - EDGE, y], ...(r ? [[w - EDGE, y - 13]] : [])];
  };
  /** The heavy line of a tray: it runs out while you write, and stays red while something is wrong. */
  const trayStyle = (box, busy, wrong) => `${box}{border-radius:0;box-shadow:none;background:none}${box}::after{content:"";position:absolute;z-index:1;left:10px;right:10px;bottom:-1.5px;height:5px;border-radius:26px/2.5px;background:var(--etch-ac);transform:scaleX(0);transform-origin:0 50%;transition:transform .3s var(--etch-ease)}${busy}::after{transform:none}${wrong}::after{transform:none;background:var(--ui-bad)}@media (prefers-reduced-motion:reduce){${box}::after{transition:none}}`;
  /* end line */
  /* component */

  // A row draws no line of its own but the faint one between two; the line of its list goes down beside it.
  style("etch-row", `
ui-row{--_n:1;--_pull:0px;position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;box-sizing:border-box;min-height:62px;padding:9px 0;color:var(--ui-ink);font:400 var(--ui-text)/1.25 var(--ui-font);touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:--_pull .28s var(--etch-ease)}
ui-row{padding-inline:var(--etch-bl,0px) var(--etch-br,0px)}
ui-row[data-pulled]{overflow:hidden}
ui-row[data-drag]{transition:none}
ui-row[data-pulled]>:not([data-swipe]){translate:calc(var(--_pull)*-1) 0}
ui-row[data-pulled]>[data-ui="text"]{translate:calc(min(var(--_pull),var(--_shift))*-1) 0;max-width:calc(var(--_wide) - var(--_pull) - 16px)}
ui-row[open]>[data-ui="value"]{opacity:0}
ui-row+ui-row::before{content:"";position:absolute;top:-1px;left:var(--etch-bl,0px);right:var(--etch-br,0px);height:1.5px;border-radius:1px;background:var(--ui-line)}
ui-row[pressable]{cursor:pointer}
ui-row[pressable]:active{color:var(--etch-ac)}
ui-row[pressable]::after{content:"";position:absolute;left:var(--etch-bl,0px);right:var(--etch-br,0px);bottom:-1px;height:5px;border-radius:3px;background:var(--etch-ac);transform:scaleX(0);transform-origin:0 50%}
ui-row[pressable]:active::after{transform:none;transition:transform .2s var(--etch-ease)}
ui-row:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px;border-radius:14px}
ui-row>[data-ui="icon"]{grid-column:1;width:24px;height:24px;margin-right:16px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-ui="text"]{grid-column:2;display:grid;gap:4px}
ui-row [data-ui="label"]{font-weight:600;font-size:calc(var(--ui-text)*1.0625);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-row [data-ui="note"]{color:var(--ui-ink-2);font-size:calc(var(--ui-text)*.9375);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-row [data-ui="note"]:empty,ui-row>[data-ui="value"]:empty{display:none}
ui-row>[data-ui="value"]{grid-column:3;margin-left:12px;color:var(--ui-ink);font:450 calc(var(--ui-text)*1.0625)/1.25 ${big};letter-spacing:-.01em;white-space:nowrap}
ui-row>[data-end]{grid-column:4;margin-left:14px}
ui-row>[data-swipe]{all:unset;position:absolute;z-index:1;top:7px;bottom:7px;right:calc(var(--_pull)/var(--_n)*var(--_i));width:max(0px,calc(var(--_pull)/var(--_n) - 8px));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;overflow:hidden;visibility:hidden;border-radius:18px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);color:var(--ui-ink);font:600 14px/1 var(--ui-font);cursor:pointer;white-space:nowrap}
ui-row[data-pulled]>[data-swipe]{visibility:visible}
ui-row>[data-swipe]::before{content:"";width:22px;height:22px;flex:none;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-swipe="danger"]{background:var(--ui-bad);color:var(--ui-surface);box-shadow:none}
ui-row>[data-swipe]:active{box-shadow:inset 0 0 0 5px var(--etch-ac)}
${pictureStyle}
@media (prefers-reduced-motion:reduce){ui-row,ui-row::after{transition:none!important}}`);

  const SLOT = 84;

  class Row extends UI {
    static observedAttributes = ["label", "note", "icon", "value", "pressable", "open", "src"];
    get _room() { return true; }
    _rail() { return []; }
    get actions() { return [...this.children].filter((el) => el.hasAttribute("data-swipe")); }
    build() {
      this.tile = this.part("span", "icon", { "aria-hidden": "true" });
      const text = this.part("span", "text");
      this.labelText = this.part("span", "label");
      this.noteText = this.part("span", "note");
      this.valueText = this.part("span", "value");
      text.append(this.labelText, this.noteText);
      this.prepend(this.tile, text, this.valueText);
      this.swipe();
      this.addEventListener("click", (e) => {
        const action = this.actions.find((el) => el.contains(e.target));
        if (action) { this.open = false; return; }
        // A tap anywhere on a row that ends in a switch or a checkbox turns it.
        const end = this.querySelector(":scope > [data-end]") || (!this.pressable && this.querySelector(":scope > [data-start]"));
        if (end && !e.target.closest("[data-start],[data-end]") && end.matches("ui-switch,ui-checkbox,ui-radio")) end.click();
      });
      this.addEventListener("contextmenu", (e) => { if (this.actions.length) { e.preventDefault(); this.open = true; } });
      this.addEventListener("keydown", (e) => {
        if (e.target !== this) { if (e.key === "Escape" && this.open) { e.stopPropagation(); this.open = false; this.focus(); } return; }
        if ((e.key === "Enter" || e.key === " ") && this.pressable) { e.preventDefault(); if (!e.repeat) this.click(); }
        else if (e.key === "ArrowLeft" && this.actions.length) { this.open = true; this.actions[0].focus(); }
        else if ((e.key === "ArrowRight" || e.key === "Escape") && this.open) { e.stopPropagation(); this.open = false; }
      });
    }
    /** Pull left to see the actions. A long pull runs the last one. */
    swipe() {
      let from = null, base = 0, pull = 0, last = 0, speed = 0, time = 0;
      const set = (px) => { pull = px; this.toggleAttribute("data-pulled", px > 0); this.style.setProperty("--_pull", `${px}px`); };
      this.addEventListener("pointerdown", (e) => {
        if (!this.actions.length || e.target.closest("[data-swipe],[data-start],[data-end]") || e.button) return;
        from = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
        base = this.open ? this.actions.length * SLOT : 0;
        last = e.clientX; time = e.timeStamp; speed = 0;
      });
      this.addEventListener("pointermove", (e) => {
        if (!from || e.pointerId !== from.id) return;
        const x = from.x - e.clientX;
        if (!from.on) {
          if (Math.abs(x) < 8 || Math.abs(x) < Math.abs(e.clientY - from.y)) return;
          from.on = true;
          this.measure();
          this.setPointerCapture(e.pointerId);
          this.toggleAttribute("data-drag", true);
        }
        speed = (last - e.clientX) / Math.max(1, e.timeStamp - time);
        last = e.clientX; time = e.timeStamp;
        const want = base + x;
        set(want < 0 ? 0 : want);
      });
      const end = (e) => {
        if (!from || e.pointerId !== from.id) return;
        const dragged = from.on;
        from = null;
        if (!dragged) return;
        this.toggleAttribute("data-drag", false);
        const eat = (click) => { click.stopImmediatePropagation(); click.preventDefault(); };
        this.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => this.removeEventListener("click", eat, true), 60);
        if (e.type === "pointerup" && pull > this.offsetWidth * .68) {
          const action = this.actions.at(-1);
          setTimeout(() => action.click(), 80);
          this.settle(false);
        } else this.settle(speed > .35 || (speed > -.35 && pull > SLOT * this.actions.length * .5));
      };
      this.addEventListener("pointerup", end);
      this.addEventListener("pointercancel", end);
    }
    /** The label stays in view while the rest moves out, so you see what you're about to delete. */
    measure() {
      this.style.setProperty("--_wide", `${this.offsetWidth}px`);
      this.style.setProperty("--_shift", this.tile.hidden ? "0px" : "40px");
    }
    settle(open) {
      if (this.open !== open) this.open = open; else this.place();
      this.tell("swipe", { open });
    }
    place() {
      const px = this.open ? this.actions.length * SLOT : 0;
      if (px) { this.measure(); this.toggleAttribute("data-pulled", true); }
      else setTimeout(() => { if (!this.open) this.toggleAttribute("data-pulled", false); }, calm.matches ? 0 : 300);
      this.style.setProperty("--_pull", `${px}px`);
    }
    /** Closes the gap, then takes the row off the page. Await it before you redraw the list. */
    async leave() {
      if (!calm.matches && this.animate) {
        const h = this.offsetHeight;
        await this.animate([{ height: `${h}px`, minHeight: `${h}px`, opacity: 1 }, { height: `${h}px`, minHeight: `${h}px`, opacity: 0, offset: .35 }, { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 }], { duration: 340, easing: "cubic-bezier(.3,.8,.3,1)" }).finished.catch(() => {});
      }
      this.remove();
    }
    draw(name) {
      lineUp(this);
      this.labelText.textContent = this.getAttribute("label") || "";
      this.noteText.textContent = this.getAttribute("note") || "";
      this.valueText.textContent = this.getAttribute("value") || "";
      this.tile.hidden = !this.icon && !this.src;
      this.tile.style.display = this.tile.hidden ? "none" : "";
      setIcon(this.tile, this.icon);
      if (this.src) this.tile.style.setProperty("--_picture", `url(${JSON.stringify(new URL(this.src, doc.baseURI).href)})`);
      const actions = this.actions;
      this.style.setProperty("--_n", actions.length || 1);
      actions.forEach((el, i) => {
        el.style.setProperty("--_i", actions.length - 1 - i);
        el.tabIndex = this.open ? 0 : -1;
        setIcon(el, el.dataset.icon);
      });
      if (this.pressable) this.setAttribute("role", "button");
      if (this.pressable || actions.length) this.tabIndex = 0;
      if (name === undefined || name === "open") this.place();
      if (name === "open" && this.open && this.parentElement) {
        for (const other of this.parentElement.querySelectorAll(":scope > ui-row[open]")) if (other !== this) other.open = false;
      }
    }
  }
  reflect(Row, ["label", "note", "icon", "value", "src"], ["pressable", "open"]);
  define("ui-row", Row);
})();
