/* Banava UI, Drift set. <ui-row> 1.3.1. How to use it: spec/notes/row.md */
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
  // Drift's own motion.
  style("drift", `
:where(:root){--drift-spring:cubic-bezier(.3,1.4,.5,1);--drift-glide:cubic-bezier(.2,.9,.25,1)}
@supports (transition-timing-function:linear(0,1)){:where(:root){--drift-spring:linear(0,.083,.269,.486,.689,.852,.968,1.04,1.075,1.084,1.076,1.06,1.042,1.025,1.012,1.002,.996,.994,.993,.994,.995,.997,1);--drift-glide:linear(0,.053,.176,.327,.479,.616,.732,.825,.895,.945,.979,1,1.013,1.018,1.02,1.019,1.016,1.013,1.01,1.008,1.005,1.003,1)}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_b{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_h{syntax:"<length-percentage>";inherits:true;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}`);
  /* end motion */
  /* icons */
  const ICONS = {
    play: '<path fill="#000" d="M8 6v12c0 .8.9 1.3 1.6.8l8.7-6c.6-.4.6-1.2 0-1.6l-8.7-6C8.9 4.7 8 5.2 8 6z"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    minus: '<path d="M5.5 12h13"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    right: '<path d="M9.5 6l6 6-6 6"/>',
    today: '<rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
    chart: '<path d="M5.5 19v-6M12 19V5M18.5 19v-9"/>',
    settings: '<path d="M4 8h8.5M17.5 8H20M4 16h2.5M11.5 16H20"/><circle cx="15" cy="8" r="2.5"/><circle cx="9" cy="16" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="8.25"/><path d="M12 7.5V12l3 2"/>',
    bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10.5 21h3"/>',
    trash: '<path d="M5 7h14M10 4h4M7 7l.8 11.2a2 2 0 0 0 2 1.8h4.4a2 2 0 0 0 2-1.8L17 7M10.5 11v5M13.5 11v5"/>',
    edit: '<path d="M5 19l.8-3.8L15.5 5.5a2.12 2.12 0 0 1 3 3L8.8 18.2z"/>',
    music: '<path d="M9 17.5V6.5l10-2v11"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    book: '<path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2zM12 6.5v13"/>',
    beat: '<path d="M9.5 4h5L18 20H6zM7.5 15h9M12 15l5.5-8.5"/>',
    eye: '<path d="M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>',
    left: '<path d="M14.5 6l-6 6 6 6"/>',
    up: '<path d="M6 14.5l6-6 6 6"/>',
    down: '<path d="M6 9.5l6 6 6-6"/>',
    more: '<path stroke-width="2.6" d="M6 12h.01M12 12h.01M18 12h.01"/>',
    menu: '<path d="M4.5 8h15M4.5 16h10"/>',
    search: '<circle cx="11" cy="11" r="6.25"/><path d="M15.7 15.7L20 20"/>',
    home: '<path d="M4.5 11.2L12 4.5l7.5 6.7V18a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM9.8 20v-5h4.4v5"/>',
    user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.8 20c.8-3.6 3.6-5.3 7.2-5.3s6.4 1.7 7.2 5.3"/>',
    people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.5c.7-3.2 3-4.8 6.2-4.8s5.5 1.6 6.2 4.8M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 15c2 .6 3.3 2.1 3.8 4.5"/>',
    heart: '<path d="M12 19.5S4.2 15 4.2 9.5A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.8 2.2C19.8 15 12 19.5 12 19.5z"/>',
    star: '<path d="M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8z"/>',
    flag: '<path d="M6 20.5V4.5M6 5.5c4-2 7 2 12 0v8.5c-5 2-8-2-12 0"/>',
    tag: '<path d="M4.5 5.5a1 1 0 0 1 1-1h6l8 8a1.5 1.5 0 0 1 0 2.1l-4.9 4.9a1.5 1.5 0 0 1-2.1 0l-8-8zM8.5 8.5h.01"/>',
    folder: '<path d="M3.8 7.5a2 2 0 0 1 2-2h3.7l2 2.3h6.7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2z"/>',
    file: '<path d="M6 5.5a2 2 0 0 1 2-2h5.5L18 8v10.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM13.5 3.5V8H18"/>',
    image: '<rect x="4" y="5" width="16" height="14" rx="3.5"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l4.5-4 3 2.5 3-3 4 4"/>',
    camera: '<path d="M4 9.5a2 2 0 0 1 2-2h2l1.3-2h5.4l1.3 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.2"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>',
    phone: '<path d="M8.5 4.5l1.7 4-2 1.5a11 11 0 0 0 5.8 5.8l1.5-2 4 1.7V18a2 2 0 0 1-2 2C10.5 20 4 13.5 4 6.5a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3.8" y="5.5" width="16.4" height="13" rx="3"/><path d="M4.5 7.5l7.5 6 7.5-6"/>',
    chat: '<path d="M12 4.5c4.7 0 8.2 3 8.2 7s-3.5 7-8.2 7c-1 0-2-.1-2.9-.4L4.8 19.7l1-3.5A6.5 6.5 0 0 1 3.8 11.5c0-4 3.5-7 8.2-7z"/>',
    send: '<path d="M20 4L3.8 10.5l6.7 3 3 6.7zM10.5 13.5L20 4"/>',
    share: '<path d="M12 14.5V4M8 7.5L12 3.5l4 4M5 12.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5"/>',
    download: '<path d="M12 4v10.5M8 11l4 4 4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="3"/><path d="M15.5 5.5a2 2 0 0 0-2-1h-6a3 3 0 0 0-3 3v6a2 2 0 0 0 1 2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.250"/><path d="M12 11.5V16M12 8.2h.01"/>',
    warn: '<path d="M10.6 5L3.8 17a1.6 1.6 0 0 0 1.4 2.5h13.6a1.6 1.6 0 0 0 1.4-2.5L13.4 5a1.6 1.6 0 0 0-2.8 0zM12 10v3.5M12 16.3h.01"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15"/>',
    filter: '<path d="M4.5 7h15M7.5 12h9M10.5 17h3"/>',
    pin: '<path d="M12 20.5s-6.5-5.5-6.5-10.5a6.5 6.5 0 0 1 13 0c0 5-6.5 10.5-6.5 10.5z"/><circle cx="12" cy="10" r="2.3"/>',
    cart: '<path d="M3.5 5h2l2 10h10l2-7.5H6.5"/><circle cx="9" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>',
    money: '<rect x="3.5" y="6.5" width="17" height="11" rx="3"/><circle cx="12" cy="12" r="2.5"/><path d="M6.8 12h.01M17.2 12h.01"/>',
    bolt: '<path d="M13 3.5L5.5 13.5H11l-1 7 7.5-10H12z"/>',
    drop: '<path d="M12 3.5s6 6 6 10.5a6 6 0 0 1-12 0c0-4.5 6-10.5 6-10.5z"/>',
    fire: '<path d="M12 3.5c.5 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.5 1 2.3 1.8 2.5C10 9 10.5 6 12 3.5z"/>',
    moon: '<path d="M19.5 14A7.8 7.8 0 0 1 10 4.5a7.8 7.8 0 1 0 9.5 9.5z"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v1.5M12 19v1.5M3.5 12H5M19 12h1.5M6 6l1 1M17 17l1 1M6 18l1-1M17 7l1-1"/>',
    pause: '<path stroke-width="3" d="M9 7v10M15 7v10"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2.5" fill="#0"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name) => name ? el.style.setProperty("--_icon", icon(name)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* component */

  style("drift-row", `
ui-row{--_n:1;position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;box-sizing:border-box;min-height:68px;padding:10px 18px 10px 16px;overflow:hidden;color:var(--ui-ink);font:400 var(--ui-text)/1.25 var(--ui-font);touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:--_pull .5s var(--drift-glide),background .3s}
ui-row[data-drag]{transition:none}
ui-row[data-pulled]>:not([data-swipe]){translate:calc(var(--_pull)*-1) 0}
ui-row[data-pulled]>[data-ui="text"]{translate:calc(min(var(--_pull),var(--_shift))*-1) 0;max-width:calc(var(--_wide) - var(--_pull) - 32px)}
ui-row[open]>[data-ui="value"]{opacity:0}
ui-row+ui-row::before{content:"";position:absolute;top:0;left:72px;right:18px;height:1px;background:var(--ui-line);translate:calc(var(--_pull)*-1) 0}
ui-row:not([icon])+ui-row:not([icon])::before{left:18px}
ui-row[pressable]{cursor:pointer}
ui-row[pressable]:active{background:var(--ui-fill);transition-duration:.05s}
ui-row:focus-visible{outline:3px solid var(--ui-accent);outline-offset:-3px;border-radius:20px}
ui-row>[data-ui="icon"]{grid-column:1;display:grid;place-items:center;width:42px;height:42px;margin-right:14px;border-radius:14px;corner-shape:superellipse(1.4);background:var(--ui-fill)}
ui-row>[data-ui="icon"]::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-ui="text"]{grid-column:2;display:grid;gap:3px}
ui-row [data-ui="label"]{font-weight:600;letter-spacing:-.012em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-row [data-ui="note"]{color:var(--ui-ink-2);font-size:calc(var(--ui-text)*.875);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-row [data-ui="note"]:empty,ui-row>[data-ui="value"]:empty{display:none}
ui-row>[data-ui="value"]{grid-column:3;margin-left:12px;color:var(--ui-ink-2);font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;transition:opacity .2s}
ui-row>[data-end]{grid-column:4;margin-left:14px}
ui-row>[data-swipe]{all:unset;position:absolute;z-index:1;top:6px;bottom:6px;right:calc(var(--_pull)/var(--_n)*var(--_i) + 6px);width:max(0px,calc(var(--_pull)/var(--_n) - 6px));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;overflow:hidden;visibility:hidden;border-radius:18px;corner-shape:superellipse(1.4);background:var(--ui-fill);color:var(--ui-ink);font:600 12px/1 var(--ui-font);cursor:pointer;white-space:nowrap}
ui-row[data-pulled]>[data-swipe]{visibility:visible}
ui-row>[data-swipe]::before{content:"";width:22px;height:22px;flex:none;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-swipe="danger"]{background:var(--ui-bad);color:var(--ui-surface)}
ui-row>[data-swipe]:active{filter:brightness(.92)}
@media (prefers-reduced-motion:reduce){ui-row{transition:none}}`);

  const SLOT = 84;

  class Row extends UI {
    static observedAttributes = ["label", "note", "icon", "value", "pressable", "open"];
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
        const end = this.querySelector(":scope > [data-end]");
        if (end && !end.contains(e.target) && end.matches("ui-switch,ui-checkbox,ui-radio")) end.click();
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
        if (!this.actions.length || e.target.closest("[data-swipe],[data-end]") || e.button) return;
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
      this.style.setProperty("--_shift", this.tile.hidden ? "0px" : "56px");
    }
    settle(open) {
      if (this.open !== open) this.open = open; else this.place();
      this.tell("swipe", { open });
    }
    place() {
      const px = this.open ? this.actions.length * SLOT : 0;
      if (px) { this.measure(); this.toggleAttribute("data-pulled", true); }
      else setTimeout(() => { if (!this.open) this.toggleAttribute("data-pulled", false); }, calm.matches ? 0 : 420);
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
      this.labelText.textContent = this.getAttribute("label") || "";
      this.noteText.textContent = this.getAttribute("note") || "";
      this.valueText.textContent = this.getAttribute("value") || "";
      this.tile.hidden = !this.getAttribute("icon");
      this.tile.style.display = this.tile.hidden ? "none" : "";
      setIcon(this.tile, this.getAttribute("icon"));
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
  reflect(Row, ["label", "note", "icon", "value"], ["pressable", "open"]);
  define("ui-row", Row);
})();
