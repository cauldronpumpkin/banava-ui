/* Banava UI, Fan set. <ui-stat> 1.0.1. How to use it: spec/notes/stat.md */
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
  // Fan's shapes, tones and motion. Everything is a blade of a hand fan or a band of its curve, drawn as a clip-path
  // whose corners follow the element's own size. Colours are flat and solid; nothing casts a shadow.
  // --fan-page is what a component stands on, --fan-other the band next to it, --fan-sky the header, the tab bar and
  // quiet fills, --fan-well the inside of what you write in. --fan-pick is what is chosen, --fan-face a main button.
  // --fan-line draws edges, --fan-mid fills what isn't chosen in a chart,
  // --fan-dim is a quiet ground for words.
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const TONED = ":root,ui-card,ui-sheet,ui-dialog,ui-side-menu,[data-fan-panel],[data-fan-on]";
  const ARC = Array.from({ length: 13 }, (_, i) => i / 12), bow = (t) => +((2 * t - 1) ** 2).toFixed(4);
  /**
   * A blade: its top edge curves up by `rise`, its foot follows the same curve, and its sides lean in by `lean`.
   * With no lean it is a piece of a band. `out` lets a band reach past its box, to the left and to the right.
   */
  const blade = (lean, rise, { flat = "", out = "" } = {}) => {
    const x = (t) => out ? `calc(${+(t * 100).toFixed(2)}% + ${t}*var(${out}-r,0px) - ${1 - t}*var(${out}-l,0px))` : `${+(t * 100).toFixed(2)}%`;
    const top = ARC.map((t) => `${x(t)} ${flat === "top" ? "0" : `calc(${rise}*${bow(t)})`}`);
    const foot = [...ARC].reverse().map((t) => `${lean ? `calc(${+(t * 100).toFixed(2)}% + ${lean}*${+(1 - 2 * t).toFixed(4)})` : x(t)} ${flat === "foot" ? "calc(100% + 400px)" : flat === "over" ? `calc(100% + ${rise}*${bow(t)})` : `calc(100% - ${rise}*${+(1 - bow(t)).toFixed(4)})`}`);
    return `polygon(${[...top, ...foot].join(",")})`;
  };
  /** Only the line along the top of a band. */
  const brim = (rise, thick = "1.6px", out = "") => {
    const x = (t) => out ? `calc(${+(t * 100).toFixed(2)}% + ${t}*var(${out}-r,0px) - ${1 - t}*var(${out}-l,0px))` : `${+(t * 100).toFixed(2)}%`;
    return `polygon(${[...ARC.map((t) => `${x(t)} calc(${rise}*${bow(t)})`), ...[...ARC].reverse().map((t) => `${x(t)} calc(${rise}*${bow(t)} + ${thick})`)].join(",")})`;
  };
  /** The left (0) or the right (1) half of a band's curve, for two buttons that share one arch. */
  const half = (side, rise) => `polygon(${ARC.map((t) => `${+(t * 100).toFixed(2)}% calc(${rise}*${bow((t + side) / 2)})`).join(",")},100% 100%,0 100%)`;
  style("fan", `
:where(:root){--fan-ease:cubic-bezier(.3,1.12,.4,1);--fan-d:20px;--fan-page:var(--ui-bg);--fan-other:var(--ui-surface);--fan-sky:color-mix(in srgb,var(--ui-ink) 8%,var(--ui-surface));--fan-well:color-mix(in srgb,var(--ui-bg) 40%,#fff);--fan-line:color-mix(in srgb,var(--ui-ink-2) 71%,var(--ui-surface));--fan-mid:var(--fan-line);--fan-dim:color-mix(in srgb,var(--ui-ink-2) 90%,var(--ui-surface));--fan-on-mid:#fff;--fan-pick:var(--ui-primary);--fan-on-pick:var(--ui-on-primary);--fan-face:var(--ui-primary);--fan-on-face:var(--ui-on-primary);--fan-veil:color-mix(in srgb,var(--ui-bg) 82%,transparent);--fan-good:color-mix(in srgb,var(--ui-good) 88%,#000);--fan-warn:color-mix(in srgb,var(--ui-warn) 88%,#000);--fan-bad:color-mix(in srgb,var(--ui-bad) 88%,#000);--fan-on-bad:#fff}
${nights("--fan-well:var(--ui-bg);--fan-line:color-mix(in srgb,var(--ui-ink-2) 78%,var(--ui-surface));--fan-dim:var(--fan-line);--fan-on-mid:#120d16;--fan-face:color-mix(in srgb,var(--ui-primary) 34%,var(--ui-bg));--fan-on-face:#fff;--fan-veil:rgb(0 0 0/.66);--fan-good:var(--ui-good);--fan-warn:var(--ui-warn);--fan-bad:var(--ui-bad);--fan-on-bad:#1d0908")}
@supports (color:oklab(from red l calc(a*2) b)){${nights("--fan-face:oklab(from var(--ui-primary) .41 calc(a*1.4) calc(b*1.4))")}}
:where(ui-card,[data-fan-on="1"]){--fan-page:var(--ui-surface);--fan-other:var(--fan-sky)}
:where(ui-card[data-deep="2"],[data-fan-on="2"]){--fan-page:var(--fan-sky);--fan-other:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-fan-panel]){--fan-page:var(--ui-raised);--fan-other:var(--ui-surface)}
:where(ui-side-menu){--fan-page:var(--fan-sky);--fan-other:var(--ui-surface)}
:where(ui-card:not([data-wide]),ui-sheet,ui-dialog,[data-fan-panel]){--fan-l:0px;--fan-r:0px;--fan-d:14px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_turn{syntax:"<number>";inherits:true;initial-value:0}
@keyframes fan-breathe{50%{opacity:.4}}
@keyframes fan-grow{0%{transform:scale(.4);opacity:0}}
@keyframes fan-open{0%{transform:rotate(-38deg) scale(.7);opacity:0}}`);
  const EASE = "cubic-bezier(.22,.9,.24,1)";
  /** Puts a piece in its place. The first time it is simply there; after that it swings over from where it is. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a panel holds unfolds just after it, one thing after the other, turning about a point far below. */
  const follow = (things, { by = 5, wait = 60, apart = 30, time = 380 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => {
      if (!el.animate) return;
      const pivot = "50% 620px";
      el.animate([{ transform: `rotate(${by}deg)`, transformOrigin: pivot, opacity: 0 }, { transform: "none", transformOrigin: pivot, opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" });
    });
  };
  /* end motion */
  /* icons */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    play: '<path d="M7.5 5.6v12.8a1 1 0 0 0 1.5.9l10.5-6.4a1 1 0 0 0 0-1.8L9 4.7a1 1 0 0 0-1.5.9z"/>~',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.8l4.6 4.6L19 7.6"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    today: '<path d="M3.5 6.8q8.5-3.2 17 0v13.7q-8.5-3.2-17 0z"/>~<path d="M3.5 11.8q8.5-3.2 17 0"/>',
    list: '<path d="M3 8.5q9-4.5 18 0M3 14.5q9-4.5 18 0M3 20.5q9-4.5 18 0"/>',
    chart: '<path d="M2.8 17.5a9.2 9.2 0 0 1 18.4 0h-5.7a3.5 3.5 0 0 0-7 0z"/>~<path d="M9.5 15L6.2 10.3M14.5 15l3.3-4.7"/>',
    settings: '<path d="M2.5 7.5h8M19 7.5h2.5M2.5 16.5H5M13.5 16.5h8"/><rect x="11.5" y="4.5" width="6.5" height="6" rx="3"/><rect x="6" y="13.5" width="6.5" height="6" rx="3"/>~',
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
    home: '<path d="M4 11L12 3.8 20 11v9.5H4z"/>~<path d="M12 20.5v-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5v-1.2a4.5 4.5 0 0 1 4.5-4.5h6a4.5 4.5 0 0 1 4.5 4.5v1.2z"/>~',
    people: '<circle cx="9" cy="8" r="3.7"/><path d="M2.5 20v-1a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5v1z"/>~|<path d="M15.8 4.6a3.7 3.7 0 0 1 0 6.8M18.6 14.8A4.5 4.5 0 0 1 21.5 19v1"/>',
    heart: '<path d="M12 20c-5.7-3.8-8.7-7.2-8.7-10.7A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8.7 2.1c0 3.5-3 6.9-8.7 10.7z"/>~',
    star: '<path d="M11.1 4a1 1 0 0 1 1.8 0l2 4.3 4.7.6a1 1 0 0 1 .6 1.7l-3.5 3.2.9 4.7a1 1 0 0 1-1.5 1L12 17.2l-4.1 2.3a1 1 0 0 1-1.5-1l.9-4.7-3.5-3.2a1 1 0 0 1 .6-1.7l4.7-.6z"/>~',
    flag: '<path d="M6 4.5h11.7a.8.8 0 0 1 .7 1.2L16 9.5l2.4 3.8a.8.8 0 0 1-.7 1.2H6z"/>~|<path d="M6 21V3.5"/>',
    tag: '<path d="M3.5 5.5a2 2 0 0 1 2-2h6a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-6 6a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-.6-1.4z"/>~<path d="M8.2 8.2h.01"/>',
    folder: '<path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h3a2 2 0 0 1 1.6.8L12 7h6a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>~<path d="M3.5 11.5h17"/>',
    file: '<path d="M5.5 5.5A2 2 0 0 1 7.5 3.5h6L18.5 8.5v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z"/>~<path d="M9 12.5h6M9 16.3h4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="6"/>~<path d="M4 16.5l4.3-4 3.7 3.2 3.7-3.7 4.3 3.8M8.5 9h.01"/>',
    camera: '<path d="M3.5 9.5A2.5 2.5 0 0 1 6 7h1.5l1.2-1.9A1.3 1.3 0 0 1 9.8 4.5h4.4a1.3 1.3 0 0 1 1.1.6L16.5 7H18a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>~<circle cx="12" cy="13" r="3.3"/>',
    mic: '<rect x="8.5" y="3" width="7" height="11.5" rx="3.5"/>~|<path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V21"/>',
    phone: '<path d="M8 3.5H5.8a2 2 0 0 0-2 2.2 16 16 0 0 0 14.5 14.5 2 2 0 0 0 2.2-2V16a1.5 1.5 0 0 0-1.1-1.4l-2.7-.8a1.5 1.5 0 0 0-1.5.4l-1 1.1a12 12 0 0 1-5.5-5.5l1.1-1a1.5 1.5 0 0 0 .4-1.5l-.8-2.7A1.5 1.5 0 0 0 8 3.5z"/>~',
    mail: '<rect x="3" y="5" width="18" height="14" rx="6"/>~<path d="M3.8 7.5l6.9 5.3a2.2 2.2 0 0 0 2.6 0l6.9-5.3"/>',
    chat: '<path d="M6.5 4.5h11a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-5L8 20.5v-4H6.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"/>~<path d="M8 8.8h8M8 12.3h4.5"/>',
    send: '<path d="M20.8 3.9a.8.8 0 0 0-.9-.8L3.7 9a.8.8 0 0 0-.1 1.5l6.6 3.3 3.3 6.6a.8.8 0 0 0 1.5-.1z"/>~<path d="M10.5 13.5l4-4"/>',
    share: '<path d="M12 14.5v-11M7.8 7.5L12 3.5l4.2 4M8 11H7a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1"/>',
    download: '<path d="M12 3.5v11.3M7.5 10.7l4.5 4.3 4.5-4.3M4 17v1.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V17"/>',
    link: '<path d="M10 14l4-4M11.2 6.8l1.7-1.7a4.2 4.2 0 0 1 6 6l-1.7 1.7M12.8 17.2l-1.7 1.7a4.2 4.2 0 0 1-6-6l1.7-1.7"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="5"/>~|<path d="M15.5 5.5A2 2 0 0 0 13.5 3.5h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="5"/>~<path d="M12 14.5v2.2"/>|<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/>~<path d="M12 11.5V16M12 8h.01"/>',
    warn: '<path d="M10.6 4.3a1.6 1.6 0 0 1 2.8 0l7.4 13.3a1.6 1.6 0 0 1-1.4 2.4H4.6a1.6 1.6 0 0 1-1.4-2.4z"/>~<path d="M12 9.5v4M12 16.7h.01"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3l2.2 2.1M19.5 4v4.8h-4.8"/>',
    filter: '<path d="M4 5h16l-6 7.3v5.2l-4 2v-7.2z"/>~',
    pin: '<path d="M12 21c-4.5-4.3-7-7.7-7-11a7 7 0 0 1 14 0c0 3.3-2.5 6.7-7 11z"/>~<circle cx="12" cy="10" r="2.3"/>',
    cart: '<path d="M6 7.5h13.5a1 1 0 0 1 1 1.2l-1.2 5.5a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.6z"/>~|<path d="M2.8 4h1.7a1 1 0 0 1 1 .8L6 7.5M9.5 19.8h.01M16.5 19.8h.01"/>',
    money: '<rect x="2.8" y="5.5" width="18.4" height="13" rx="5"/>~<circle cx="12" cy="12" r="2.6"/>',
    bolt: '<path d="M13.3 2.9L5.2 12.7a.8.8 0 0 0 .6 1.3h5.2l-.9 7 8.7-10a.8.8 0 0 0-.6-1.3h-5.7z"/>~',
    drop: '<path d="M12 3.3c4.2 4.5 6.3 7.9 6.3 10.9a6.3 6.3 0 0 1-12.6 0C5.7 11.2 7.8 7.8 12 3.3z"/>~<path d="M9.2 14.5A2.8 2.8 0 0 0 12 17.3"/>',
    fire: '<path d="M12.5 3c.5 4 6 6 6 11.3a6.5 6.5 0 0 1-13 0c0-2.6 1.3-4.3 2.7-5.6.1 1.6.8 2.7 1.9 3.3C9.7 8.8 10.5 5.5 12.5 3z"/>~',
    moon: '<path d="M20 14.3A8.3 8.3 0 0 1 9.7 4a8.3 8.3 0 1 0 10.3 10.3z"/>~',
    sun: '<circle cx="12" cy="12" r="4"/>~|<path d="M12 2.8v1.7M12 19.5v1.7M2.8 12h1.7M19.5 12h1.7M5.5 5.5l1.2 1.2M17.3 17.3l1.2 1.2M5.5 18.5l1.2-1.2M17.3 6.7l1.2-1.2"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="2"/><rect x="14" y="5" width="4" height="14" rx="2"/>~',
    stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="5"/>~',
    undo: '<path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 0 1 0 10H9.5"/>',
  };
  const sign = (text, weight, solid) => {
    const [shape, rest] = text.split("~"), [cut = "", line = ""] = (rest || "").split("|");
    const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="butt" stroke-linejoin="miter">${inside}</svg>`;
    if (!solid || rest === undefined) return svg(shape + cut + line);
    return svg(`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path fill="#fff" stroke="none" d="M0 0h24v24H0z"/>${cut}</mask><g mask="url(#m)" fill="#000">${shape}</g>${line}`);
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.9, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(sign(ICONS[name], weight, solid))}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* roll */
  /** Writes a figure. The new one glides into place: from below when it grows, from above when it shrinks. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    el.style.display = "inline-block";
    el.animate([{ transform: `translateY(${up ? 38 : -38}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: EASE });
  };
  /* end roll */
  /* wedge */
  // Blades drawn in a picture. Angles are in degrees from straight up, to the right; c is the point they turn about.
  const onFan = (c, r, a) => [c[0] + r * Math.sin(a * Math.PI / 180), c[1] - r * Math.cos(a * Math.PI / 180)];
  /** The outline of a blade from `inner` to `outer`, with `gap` px of air shared with its neighbours. */
  const wedge = (c, inner, outer, from, to, gap = 0) => {
    const f = (r, a) => onFan(c, r, a).map((v) => v.toFixed(2)).join(" "), air = (r) => Math.min(gap / 2 / r * 180 / Math.PI, (to - from) * .3);
    outer = Math.max(outer, inner + .5);
    const big = to - from > 180 ? 1 : 0, a = air(outer), b = air(inner);
    return `M${f(outer, from + a)}A${outer.toFixed(2)} ${outer.toFixed(2)} 0 ${big} 1 ${f(outer, to - a)}L${f(inner, to - b)}A${inner.toFixed(2)} ${inner.toFixed(2)} 0 ${big} 0 ${f(inner, from + b)}Z`;
  };
  /** Roughly how wide some text is, in px. */
  const wide = (text, size) => [...text].reduce((sum, one) => sum + (/[.,:;' ilI|!]/.test(one) ? .3 : /[mwMW%]/.test(one) ? .88 : .59), 0) * size;
  /** The size at which a figure whose foot is `up` above the middle of a circle still fits under its arch. */
  const fit = (text, r, up) => {
    const half = Math.max(.6, wide(text, 1)) / 2, a = half * half + .53, b = 1.46 * up;
    return (Math.sqrt(b * b + 4 * a * (r * r - up * up)) - b) / (2 * a);
  };
  /* end wedge */
  /* component */

  // A figure over a small fan of what came before it, the newest blade dark.
  style("fan-stat", `
ui-stat{position:relative;isolation:isolate;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:5px;box-sizing:border-box;min-width:0;padding:25px 16px 24px;color:var(--ui-ink);font:450 max(14px,calc(var(--ui-text)*.9375))/1.25 var(--ui-font)}
ui-stat::before,ui-stat::after{content:"";position:absolute;z-index:-1;inset:0;clip-path:${blade("", "12px")};background:var(--fan-other);pointer-events:none}
ui-stat::after{background:var(--fan-line);clip-path:${brim("12px")}}
ui-stat>[data-ui="top"]{display:flex;align-items:center;gap:7px;color:var(--ui-ink-2);font-weight:640}
ui-stat>[data-ui="top"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-stat[icon]>[data-ui="top"]::before{content:"";flex:none;width:21px;height:21px;margin-left:-2px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-stat>[data-ui="figure"]{container-type:inline-size;min-width:min(100%,112px);display:flex;align-items:baseline;gap:5px;white-space:nowrap}
ui-stat [data-ui="value"]{font:800 clamp(20px,calc((100cqw - var(--_unit,0)*1em)/var(--_len,1)),36px)/40px var(--ui-font);letter-spacing:-.034em;font-variant-numeric:tabular-nums}
ui-stat [data-ui="unit"]{color:var(--ui-ink-2);font-size:calc(var(--ui-text)*1.0625)}
ui-stat>[data-ui="change"]{justify-self:start;display:inline-flex;align-items:center;gap:6px;color:var(--ui-ink-2);font-weight:740;font-variant-numeric:tabular-nums}
ui-stat>[data-ui="change"]:empty,ui-stat [data-ui="unit"]:empty{display:none}
ui-stat>[data-ui="change"][data-tone="good"]{color:var(--fan-good)}
ui-stat>[data-ui="change"][data-tone="bad"]{color:var(--fan-bad)}
ui-stat>[data-ui="change"][data-way]::before{content:"";width:12px;height:10px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%)}
ui-stat>[data-ui="change"][data-way="down"]::before{clip-path:polygon(0 0,100% 0,50% 100%)}
ui-stat>svg{display:block;width:100%;max-width:150px;margin-top:4px;justify-self:center;overflow:visible}
ui-stat path{fill:var(--fan-mid);transform-origin:60px 58px}
ui-stat path:last-child{fill:var(--fan-pick)}`);

  class Stat extends UI {
    static observedAttributes = ["label", "value", "unit", "change", "icon", "values", "tone"];
    get value() { return this.getAttribute("value") ?? ""; }
    set value(value) { this.setAttribute("value", value); }
    get values() { return this.hasAttribute("values") ? this.getAttribute("values").split(",").map((v) => Number(v) || 0) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    build() {
      this.setAttribute("role", "group");
      this.top = this.part("div", "top");
      this.labelText = doc.createElement("span");
      this.top.append(this.labelText);
      const figure = this.part("div", "figure");
      this.number = this.part("span", "value");
      this.unitText = this.part("span", "unit");
      figure.append(this.number, this.unitText);
      this.moved = this.part("div", "change");
      this.append(this.top, figure, this.moved);
    }
    draw(name) {
      this.setAttribute("aria-label", this.label);
      this.labelText.textContent = this.label;
      setIcon(this.top, this.icon);
      // A plain number is written the way the reader's language writes it; anything else stays as it is.
      const text = /^-?\d+(\.\d+)?$/.test(this.value) ? Number(this.value).toLocaleString() : this.value;
      const size = parseFloat(this.value) || 0;
      this.number.style.setProperty("--_len", wide(text, .98).toFixed(2));
      this.number.style.setProperty("--_unit", this.unit ? (wide(this.unit, 1.1) + .5).toFixed(2) : 0);
      roll(this.number, text, size >= (this._was ?? size));
      this._was = size;
      this.unitText.textContent = this.unit;
      const change = this.change.trim();
      const way = /^[-−]/.test(change) ? "down" : /^\+/.test(change) ? "up" : "";
      this.moved.textContent = change.replace(/^[-−+]\s*/, "");
      if (way) this.moved.setAttribute("aria-label", `${way} ${this.moved.textContent}`);
      this.moved.dataset.way = way;
      if (!way) delete this.moved.dataset.way;
      this.moved.dataset.tone = this.tone || { up: "good", down: "bad" }[way] || "";
      if (name && name !== "values") return;
      this.querySelector(":scope>svg")?.remove();
      const values = this.values;
      if (values.length < 2) return;
      const low = Math.min(...values), high = Math.max(...values), span = high - low || 1;
      // A small fan, the newest value last and dark. Many values lie closer together.
      const n = values.length, turn = 164 / n, blade = (v, i) => `<path d="${wedge([60, 58], 17, 27 + (v - low) / span * 29, i * turn - 82, (i + 1) * turn - 82, n > 12 ? .8 : 2)}"/>`;
      this.insertAdjacentHTML("beforeend", `<svg data-ui="line" viewBox="0 0 120 58" aria-hidden="true">${values.map(blade).join("")}</svg>`);
      const svg = this.lastElementChild;
      if (!calm.matches && svg.animate) [...svg.children].forEach((one, i) => one.animate([{ transform: `rotate(${-i * turn}deg)` }, { transform: "none" }], { duration: 640, easing: EASE }));
    }
  }
  reflect(Stat, ["label", "unit", "change", "icon", "tone"]);
  define("ui-stat", Stat);
})();
