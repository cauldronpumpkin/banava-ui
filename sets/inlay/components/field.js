/* Banava UI, Inlay set. <ui-field> 1.1.1. How to use it: spec/notes/field.md */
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
  // Inlay's own colours and motion. --inlay-frame is the frame: the primary colour, never lighter than white
  // text can stand on, and a deeper shade of it on a dark page. --inlay-on is what is written on the frame.
  // --inlay-out is the page around the frame, also inside the header, which turns the other colours round.
  // --inlay-page is what lies behind a component, so an opening can join it; --inlay-slot is a groove in that.
  // --inlay-ac is the accent as a tick on the page, dark or light enough to be seen there.
  // (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const lab = (from, l, by = "1") => `oklab(from var(${from}) ${l} calc(a*${by}) calc(b*${by}))`;
  const strong = "min(3.4,.052/max(hypot(a,b),.0001))"; // The pale primary colour of a dark page, back at full strength.
  style("inlay", `
:where(:root){--inlay-ease:cubic-bezier(.25,.8,.25,1);--inlay-out:var(--ui-bg);--inlay-dip:-.062;--inlay-frame:var(--ui-primary);--inlay-on:var(--ui-on-primary);--inlay-ac:var(--ui-accent);--inlay-page:var(--ui-bg)}
${nights("--inlay-dip:.075")}
:where(ui-card){--inlay-page:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-page:var(--ui-raised)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--inlay-page))}
@supports (color:oklab(from red l calc(a*${strong}) b)){:where(:root){--inlay-on:#fff;--inlay-frame:${lab("--ui-primary", "min(l,.45)")};--inlay-ac:${lab("--ui-accent", "min(l,.48)")}}${nights(`--inlay-frame:${lab("--ui-primary", ".38", strong)};--inlay-ac:${lab("--ui-accent", "max(l,.78)")}`)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:${lab("--inlay-page", "calc(l + var(--inlay-dip))", "1.35")}}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes inlay-turn{to{rotate:1turn}}
@keyframes inlay-breathe{50%{opacity:.4}}`);
  const EASE = "cubic-bezier(.25,.8,.25,1)";
  /* end motion */
  /* icons */
  // Inlay's icons: an even two-pixel line with small round corners. The icon of what is chosen is solid. In a
  // drawing, what stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    play: '<path d="M7.5 5.6v12.8a1 1 0 0 0 1.5.9l10.5-6.4a1 1 0 0 0 0-1.8L9 4.7a1 1 0 0 0-1.5.9z"/>~',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.8l4.6 4.6L19 7.6"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    today: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/>~<path d="M3.5 10.3h17M8 14.8h3.5"/>|<path d="M8 2.8V6M16 2.8V6"/>',
    list: '<rect x="3" y="4.5" width="4" height="4" rx="1"/><rect x="3" y="15.5" width="4" height="4" rx="1"/><path d="M11.5 6.5H21M11.5 17.5H21"/>~',
    chart: '<rect x="3.5" y="12" width="4" height="8" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="16.5" y="8.5" width="4" height="11.5" rx="1"/>~',
    settings: '<path d="M2.5 7.5h8M19 7.5h2.5M2.5 16.5H5M13.5 16.5h8"/><rect x="11.5" y="4.5" width="6.5" height="6" rx="1.8"/><rect x="6" y="13.5" width="6.5" height="6" rx="1.8"/>~',
    clock: '<circle cx="12" cy="12" r="8.5"/>~<path d="M12 7.2V12l3.3 2"/>',
    bell: '<path d="M6 10.3a6 6 0 0 1 12 0V14l1.9 2.5a.9.9 0 0 1-.7 1.4H4.8a.9.9 0 0 1-.7-1.4L6 14zM10 21h4"/>~',
    trash: '<path d="M5.8 6.5h12.4l-.8 12a2.2 2.2 0 0 1-2.2 2H8.8a2.2 2.2 0 0 1-2.2-2z"/>~<path d="M10 10.8v5.4M14 10.8v5.4"/>|<path d="M3.5 6.5h17M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6"/>',
    edit: '<path d="M4 20l.8-4.3L15.7 4.8a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.3 19.2z"/>~<path d="M13.3 7.2l3.5 3.5"/>',
    music: '<path d="M9.5 17.5V7a1.5 1.5 0 0 1 1.2-1.5l7-1.5A1.5 1.5 0 0 1 19.5 5.5v10"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/>',
    book: '<path d="M5 6a2.5 2.5 0 0 1 2.5-2.5H19v17H7.5A2.5 2.5 0 0 1 5 18z"/>~<path d="M5 17.7a2.5 2.5 0 0 1 2.5-2H19M9.5 7.8H15"/>',
    beat: '<path d="M9.3 3.5h5.4a1 1 0 0 1 1 .8l3.2 15a1 1 0 0 1-1 1.2H6.1a1 1 0 0 1-1-1.2l3.2-15a1 1 0 0 1 1-.8z"/>~<path d="M6.5 15h11M12 15l4-7.5"/>',
    eye: '<path d="M2.8 12.6a1.2 1.2 0 0 1 0-1.2C5 7.6 8.2 5.7 12 5.7s7 1.9 9.2 5.7a1.2 1.2 0 0 1 0 1.2C19 16.4 15.8 18.3 12 18.3s-7-1.9-9.2-5.7z"/>~<circle cx="12" cy="12" r="2.8"/>',
    left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    up: '<path d="M5.5 14.8L12 8.3l6.5 6.5"/>',
    down: '<path d="M5.5 9.2l6.5 6.5 6.5-6.5"/>',
    more: '<rect x="3.5" y="10.5" width="3" height="3" rx=".8" fill="#000"/><rect x="10.5" y="10.5" width="3" height="3" rx=".8" fill="#000"/><rect x="17.5" y="10.5" width="3" height="3" rx=".8" fill="#000"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.8 4.8"/>',
    home: '<path d="M4 11.2a2.2 2.2 0 0 1 .8-1.7l5.8-5a2.2 2.2 0 0 1 2.8 0l5.8 5a2.2 2.2 0 0 1 .8 1.7v7.1a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 18.3z"/>~<path d="M12 20.5v-5.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5v-1.2a4.5 4.5 0 0 1 4.5-4.5h6a4.5 4.5 0 0 1 4.5 4.5v1.2z"/>~',
    people: '<circle cx="9" cy="8" r="3.7"/><path d="M2.5 20v-1a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5v1z"/>~|<path d="M15.8 4.6a3.7 3.7 0 0 1 0 6.8M18.6 14.8A4.5 4.5 0 0 1 21.5 19v1"/>',
    heart: '<path d="M12 20c-5.7-3.8-8.7-7.2-8.7-10.7A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8.7 2.1c0 3.5-3 6.9-8.7 10.7z"/>~',
    star: '<path d="M11.1 4a1 1 0 0 1 1.8 0l2 4.3 4.7.6a1 1 0 0 1 .6 1.7l-3.5 3.2.9 4.7a1 1 0 0 1-1.5 1L12 17.2l-4.1 2.3a1 1 0 0 1-1.5-1l.9-4.7-3.5-3.2a1 1 0 0 1 .6-1.7l4.7-.6z"/>~',
    flag: '<path d="M6 4.5h11.7a.8.8 0 0 1 .7 1.2L16 9.5l2.4 3.8a.8.8 0 0 1-.7 1.2H6z"/>~|<path d="M6 21V3.5"/>',
    tag: '<path d="M3.5 5.5a2 2 0 0 1 2-2h6a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-6 6a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-.6-1.4z"/>~<path d="M8.2 8.2h.01"/>',
    folder: '<path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h3a2 2 0 0 1 1.6.8L12 7h6a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>~<path d="M3.5 11.5h17"/>',
    file: '<path d="M5.5 5.5A2 2 0 0 1 7.5 3.5h6L18.5 8.5v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z"/>~<path d="M9 12.5h6M9 16.3h4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/>~<path d="M4 16.5l4.3-4 3.7 3.2 3.7-3.7 4.3 3.8M8.5 9h.01"/>',
    camera: '<path d="M3.5 9.5A2.5 2.5 0 0 1 6 7h1.5l1.2-1.9A1.3 1.3 0 0 1 9.8 4.5h4.4a1.3 1.3 0 0 1 1.1.6L16.5 7H18a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>~<circle cx="12" cy="13" r="3.3"/>',
    mic: '<rect x="8.5" y="3" width="7" height="11.5" rx="3.5"/>~|<path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V21"/>',
    phone: '<path d="M8 3.5H5.8a2 2 0 0 0-2 2.2 16 16 0 0 0 14.5 14.5 2 2 0 0 0 2.2-2V16a1.5 1.5 0 0 0-1.1-1.4l-2.7-.8a1.5 1.5 0 0 0-1.5.4l-1 1.1a12 12 0 0 1-5.5-5.5l1.1-1a1.5 1.5 0 0 0 .4-1.5l-.8-2.7A1.5 1.5 0 0 0 8 3.5z"/>~',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/>~<path d="M3.8 7.5l6.9 5.3a2.2 2.2 0 0 0 2.6 0l6.9-5.3"/>',
    chat: '<path d="M6.5 4.5h11a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-5L8 20.5v-4H6.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"/>~<path d="M8 8.8h8M8 12.3h4.5"/>',
    send: '<path d="M20.8 3.9a.8.8 0 0 0-.9-.8L3.7 9a.8.8 0 0 0-.1 1.5l6.6 3.3 3.3 6.6a.8.8 0 0 0 1.5-.1z"/>~<path d="M10.5 13.5l4-4"/>',
    share: '<path d="M12 14.5v-11M7.8 7.5L12 3.5l4.2 4M8 11H7a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1"/>',
    download: '<path d="M12 3.5v11.3M7.5 10.7l4.5 4.3 4.5-4.3M4 17v1.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V17"/>',
    link: '<path d="M10 14l4-4M11.2 6.8l1.7-1.7a4.2 4.2 0 0 1 6 6l-1.7 1.7M12.8 17.2l-1.7 1.7a4.2 4.2 0 0 1-6-6l1.7-1.7"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/>~|<path d="M15.5 5.5A2 2 0 0 0 13.5 3.5h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/>~<path d="M12 14.5v2.2"/>|<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/>~<path d="M12 11.5V16M12 8h.01"/>',
    warn: '<path d="M10.6 4.3a1.6 1.6 0 0 1 2.8 0l7.4 13.3a1.6 1.6 0 0 1-1.4 2.4H4.6a1.6 1.6 0 0 1-1.4-2.4z"/>~<path d="M12 9.5v4M12 16.7h.01"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3l2.2 2.1M19.5 4v4.8h-4.8"/>',
    filter: '<path d="M4 5h16l-6 7.3v5.2l-4 2v-7.2z"/>~',
    pin: '<path d="M12 21c-4.5-4.3-7-7.7-7-11a7 7 0 0 1 14 0c0 3.3-2.5 6.7-7 11z"/>~<circle cx="12" cy="10" r="2.3"/>',
    cart: '<path d="M6 7.5h13.5a1 1 0 0 1 1 1.2l-1.2 5.5a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.6z"/>~|<path d="M2.8 4h1.7a1 1 0 0 1 1 .8L6 7.5M9.5 19.8h.01M16.5 19.8h.01"/>',
    money: '<rect x="2.8" y="5.5" width="18.4" height="13" rx="2.5"/>~<circle cx="12" cy="12" r="2.6"/>',
    bolt: '<path d="M13.3 2.9L5.2 12.7a.8.8 0 0 0 .6 1.3h5.2l-.9 7 8.7-10a.8.8 0 0 0-.6-1.3h-5.7z"/>~',
    drop: '<path d="M12 3.3c4.2 4.5 6.3 7.9 6.3 10.9a6.3 6.3 0 0 1-12.6 0C5.7 11.2 7.8 7.8 12 3.3z"/>~<path d="M9.2 14.5A2.8 2.8 0 0 0 12 17.3"/>',
    fire: '<path d="M12.5 3c.5 4 6 6 6 11.3a6.5 6.5 0 0 1-13 0c0-2.6 1.3-4.3 2.7-5.6.1 1.6.8 2.7 1.9 3.3C9.7 8.8 10.5 5.5 12.5 3z"/>~',
    moon: '<path d="M20 14.3A8.3 8.3 0 0 1 9.7 4a8.3 8.3 0 1 0 10.3 10.3z"/>~',
    sun: '<circle cx="12" cy="12" r="4"/>~|<path d="M12 2.8v1.7M12 19.5v1.7M2.8 12h1.7M19.5 12h1.7M5.5 5.5l1.2 1.2M17.3 17.3l1.2 1.2M5.5 18.5l1.2-1.2M17.3 6.7l1.2-1.2"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>~',
    stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5"/>~',
    undo: '<path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 0 1 0 10H9.5"/>',
  };
  const sign = (text, weight, solid) => {
    const [shape, rest] = text.split("~"), [cut = "", line = ""] = (rest || "").split("|");
    const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
    if (!solid || rest === undefined) return svg(shape + cut + line);
    return svg(`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path fill="#fff" stroke="none" d="M0 0h24v24H0z"/>${cut}</mask><g mask="url(#m)" fill="#000">${shape}</g>${line}`);
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(sign(ICONS[name], weight, solid))}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--inlay-ac)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--ui-ink-3)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "var(--inlay-slot)", well: "var(--inlay-page)", page: "var(--inlay-page)", mid: "var(--ui-ink-3)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--inlay-ease)", time: ".28s", round: "14px", small: "9px", strong: 700, plain: 450,
    title: (px) => `font:700 ${px}px/1.2 var(--ui-font);letter-spacing:-.015em`,
    figure: (px) => `font:700 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: "outline:3px solid var(--inlay-ac);outline-offset:2px",
    /** Something to tap that can be chosen: a tile in the page that turns solid. */
    key: (s, on) => `${s}{border-radius:12px;background:var(--inlay-slot);color:var(--ui-ink)}${s}${on}{background:var(--ui-primary);color:var(--ui-on-primary);font-weight:700}${s}:active{box-shadow:inset 0 0 0 3px color-mix(in srgb,currentColor 45%,transparent)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:12px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650}${s}:active{box-shadow:inset 0 0 0 4px color-mix(in srgb,currentColor 45%,transparent)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** A small control beside other things: a tile. */
    knob: (s) => `${s}{border-radius:10px;background:var(--inlay-slot);color:var(--ui-ink)}${s}:active{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:10px;color:inherit}${s}:active{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:12px;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}${busy}{box-shadow:inset 0 0 0 2.5px var(--ui-primary)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:14px;background:var(--ui-surface)}`,
    /** A list that lies over the page for a moment: a piece of the frame. */
    float: (s) => `${s}{border:0;border-radius:14px;background:var(--inlay-frame);color:var(--inlay-on)}`,
    /** Something new comes in: it slides out of its groove. */
    arrive: (el, time = 260, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(18px)", clipPath: "inset(0 -4px 18px -4px)" }, { transform: "none", clipPath: "inset(-4px)" }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings are squares with round corners: the point at t, 0 to 1 clockwise from the middle of the top, in a picture of 200 by 200. */
    ring: (t) => {
      const R = 56, flat = 176 - 2 * R, turn = R * Math.PI / 2, side = flat + turn;
      let d = t * 4 * side + flat / 2, i = Math.floor(d / side + 1e-9);
      d -= i * side;
      const a = Math.max(0, d - flat) / R, x = -flat / 2 + Math.min(d, flat) + R * Math.sin(a), y = -flat / 2 - R * Math.cos(a), k = (i % 4) * Math.PI / 2;
      return [100 + x * Math.cos(k) - y * Math.sin(k), 100 + x * Math.sin(k) + y * Math.cos(k)];
    }, band: 20, thick: 28,
  };
  /* end look */
  /* more-field */
  // reveal: an eye that shows a password. format: phone numbers in groups, money with its separators, as somebody types.
  const revealStyle = `
ui-field>button[data-ui="reveal"]{appearance:none;border:0;padding:0;background:none;color:inherit;position:relative;box-sizing:border-box;display:grid;place-items:center;width:46px;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-field>[data-ui="reveal"]::before{content:"";width:24px;height:24px;${SIGN}}
ui-field>[data-ui="reveal"][aria-pressed="true"]::after{content:"";position:absolute;left:calc(50% - 14px);top:calc(50% - 1px);width:28px;height:2px;rotate:-45deg;background:currentColor;box-shadow:0 2px 0 ${look.well}}
${look.bare('ui-field>button[data-ui="reveal"]')}`;
  const drawReveal = (el) => {
    const input = el.input;
    if (!el.reveal || !input) { el._eye?.remove(); return; }
    if (!el._eye) {
      const eye = el._eye = el.part("button", "reveal", { "data-end": "", "aria-label": "Show password", "aria-pressed": "false" });
      setIcon(eye, "eye", 1.9);
      eye.addEventListener("pointerdown", (e) => e.preventDefault()); // The keyboard stays.
      eye.addEventListener("click", () => {
        const input = el.input, show = input.type === "password", at = input.selectionStart;
        input.type = show ? "text" : "password";
        eye.setAttribute("aria-pressed", show);
        if (doc.activeElement === input) input.setSelectionRange(at, at);
      });
    }
    if (el._eye.parentNode !== el) el.append(el._eye);
  };
  const signs = () => { const parts = new Intl.NumberFormat().formatToParts(-12345.6), get = (type, or) => parts.find((one) => one.type === type)?.value || or; return { group: get("group", ","), point: get("decimal", ".") }; };
  const TWO = /^(2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58])/;
  const formats = {
    phone(text) {
      const plus = text.trim().startsWith("+"), all = text.replace(/\D/g, "").slice(0, 15);
      if (!plus) return /-(US|CA)$/.test(navigator.language) && all.length <= 10 ? all.length < 4 ? all : all.length < 7 ? `(${all.slice(0, 3)}) ${all.slice(3)}` : `(${all.slice(0, 3)}) ${all.slice(3, 6)}-${all.slice(6)}` : all.replace(/(\d{3})(?=\d)/g, "$1 ");
      const code = /^[17]/.test(all) ? 1 : TWO.test(all) ? 2 : 3;
      return `+${all.slice(0, code)}${all.length > code ? ` ${all.slice(code).replace(/(\d{3})(?=\d)/g, "$1 ")}` : ""}`;
    },
    money(text) {
      const { group, point } = signs(), minus = /^\s*-/.test(text) ? "-" : "", at = text.indexOf(point), whole = (at < 0 ? text : text.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15), part = at < 0 ? "" : point + text.slice(at + 1).replace(/\D/g, "").slice(0, 2);
      return minus + (whole || (part ? "0" : "")).replace(/\B(?=(\d{3})+$)/g, group) + part;
    },
  };
  /** The number in a text as formatted above, or NaN. */
  const numberIn = (text) => { const { point } = signs(), clean = text.replace(new RegExp(`[^\\d\\-\\${point}]`, "g"), "").replace(point, "."); return /\d/.test(clean) ? parseFloat(clean) : NaN; };
  /** Writes the field's text anew and leaves the caret where it was among the digits. */
  const reformat = (el, real) => {
    const input = el.input, make = formats[el.format];
    if (!make || !input || input.localName !== "input") return;
    if (!input.inputMode) input.inputMode = el.format === "phone" ? "tel" : "decimal";
    const was = real ?? input.value, now = make(was);
    if (now === input.value) return;
    const caret = input.selectionStart ?? was.length, before = was.slice(0, caret).replace(/[^\d+\-.,]/g, "").replace(new RegExp(`\\${signs().group}`, "g"), "").length;
    input.value = now;
    if (doc.activeElement !== input) return;
    let at = 0, seen = 0;
    const own = el.format === "money" ? signs().group : " ()-";
    while (at < now.length && seen < before) { if (!own.includes(now[at])) seen++; at++; }
    try { input.setSelectionRange(at, at); } catch { /* not a kind with a caret */ }
  };
  /** A text or number set by code, as the format shows it. A number is written as code writes it: 1234.5 */
  const formatted = (format, value) => { const text = String(value ?? ""); return format === "money" && /^-?\d+(\.\d+)?$/.test(text) ? formats.money(text.replace(".", signs().point)) : format === "phone" ? formats.phone(text) : text; };
  /* end more-field */
  /* component */

  // The label stands on a strip of its own, always in view. While you write, that strip takes the colour of the frame.
  style("inlay-field", `
ui-field{--_strip:27px;position:relative;display:grid;grid-template:var(--_strip) auto auto/auto minmax(0,1fr) auto;box-sizing:border-box;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-field:not([label]),ui-field[label=""]{--_strip:0px}
ui-field>[data-ui="box"]{grid-area:1/1/3/4;border-radius:12px;background:linear-gradient(var(--inlay-slot) 0 0) 0 0/100% var(--_strip) no-repeat;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}
ui-field:focus-within>[data-ui="box"]{background-image:linear-gradient(var(--inlay-frame) 0 0);box-shadow:inset 0 0 0 2.5px var(--ui-primary)}
ui-field[error]:not([error=""])>[data-ui="box"]{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}
ui-field>[data-ui="icon"]{grid-area:2/1;z-index:1;align-self:start;width:24px;height:24px;margin:11px 0 0 14px;background:var(--ui-ink-2);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-field:not([icon])>[data-ui="icon"]{display:none}
ui-field>input,ui-field>textarea{all:unset;grid-area:2/2;z-index:1;box-sizing:border-box;width:100%;min-width:0;height:46px;padding:0 14px 1px;color:var(--ui-ink);caret-color:var(--inlay-ac);font:450 max(16px,calc(var(--ui-text)*1.0625))/1.35 var(--ui-font);text-align:start;overflow:hidden;text-overflow:ellipsis}
ui-field[icon]>input,ui-field[icon]>textarea{padding-left:11px}
ui-field>textarea{height:auto;min-height:84px;padding-top:11px;padding-bottom:12px;field-sizing:content;white-space:pre-wrap;overflow-wrap:break-word;overflow:auto}
ui-field>input::placeholder,ui-field>textarea::placeholder{color:var(--ui-ink-2);opacity:1;font-weight:400}
ui-field>label{grid-area:1/1/2/4;z-index:2;align-self:stretch;padding:0 14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink-2);font:600 max(14px,calc(var(--ui-text)*.875))/calc(var(--_strip) + 2px) var(--ui-font);cursor:text;-webkit-user-select:none;user-select:none}
ui-field:focus-within>label{color:var(--inlay-on)}
ui-field>[data-end]{grid-area:2/3;z-index:2;align-self:start;margin:1px 5px 0 0}
ui-field>[data-ui="help"]{grid-column:1/4;margin:7px 14px 0;color:var(--ui-ink-2);font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-field>[data-ui="help"]:empty{display:none}
ui-field[error]:not([error=""])>[data-ui="help"]{color:var(--ui-bad);font-weight:600}
ui-field[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-field>input:disabled,ui-field>textarea:disabled{opacity:.42}
ui-field>input[type="number"]{appearance:textfield;-moz-appearance:textfield}
ui-field>input::-webkit-inner-spin-button{display:none}
${revealStyle}`);

  let count = 0;
  class Field extends UI {
    static needs = "input,textarea";
    static observedAttributes = ["label", "hint", "error", "icon", "reveal", "format"];
    get input() { return this.querySelector(":scope>input,:scope>textarea"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.tile = this.part("span", "icon", { "aria-hidden": "true" });
      this.labelText = this.part("label", "label");
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box, this.tile);
      this.append(this.labelText, this.help);
      this.wire();
      // Before the app hears of it, so it reads the text as it stands.
      this.addEventListener("input", () => reformat(this), true);
      for (const type of ["input", "change", "focusin", "focusout"]) this.addEventListener(type, () => this.fill());
    }
    mended() { this.wire(); }
    /** The number in a field with format="money". */
    get number() { return numberIn(this.input?.value || ""); }
    set number(value) { this.input.value = value === null || Number.isNaN(+value) ? "" : String(+value); }
    /** Ties the label and hint to the app's input, once for each input it is given. */
    wire() {
      const input = this.input;
      if (input === this._wired) return;
      this._wired = input;
      if (input) {
        if (!input.id || input.id.startsWith("ui-field-")) input.id = `ui-field-${++count}`; // A copy gets its own.
        this.labelText.htmlFor = input.id;
        this.help.id = `${input.id}-help`;
        input.setAttribute("aria-describedby", this.help.id);
      }
      // form.reset() and input.value = "" send no event, so look again when they could have happened.
      input?.form?.addEventListener("reset", () => setTimeout(() => this.fill()));
      if (input) {
        const real = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value");
        Object.defineProperty(input, "value", { configurable: true, get() { return real.get.call(this); }, set: (text) => { real.set.call(input, formatted(this.format, text)); this.fill(); } });
      }
    }
    fill() {
      const input = this.input;
      if (!input) return;
      this.toggleAttribute("data-full", !!input.value || /^(date|time|datetime-local|month|week|color)$/.test(input.type));
      if (input.localName === "textarea" && !CSS.supports("field-sizing", "content")) { input.style.height = "auto"; input.style.height = `${input.scrollHeight}px`; }
    }
    draw(name) {
      this.labelText.textContent = this.label;
      setIcon(this.tile, this.icon);
      const wrong = this.error;
      setIcon(this.help, wrong && "warn", 2.2);
      this.help.textContent = wrong || this.hint;
      this.input?.setAttribute("aria-invalid", !!wrong);
      if (name === "error" && wrong && !calm.matches && this.animate) this.help.animate([{ transform: "translateY(-60%)", clipPath: "inset(60% 0 0 0)" }, { transform: "none", clipPath: "inset(0)" }], { duration: 240, easing: EASE });
      drawReveal(this);
      if (name === undefined || name === "format") reformat(this);
      this.fill();
    }
  }
  reflect(Field, ["label", "hint", "error", "icon", "format"], ["reveal"]);
  define("ui-field", Field);
})();
