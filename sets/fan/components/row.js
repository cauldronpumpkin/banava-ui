/* Banava UI, Fan set. <ui-row> 1.1.0. How to use it: spec/notes/row.md */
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
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--fan-pick)", pick: "var(--fan-pick)", onPick: "var(--fan-on-pick)", edge: "var(--fan-line)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "var(--fan-other)", well: "var(--fan-well)", page: "var(--fan-page)", mid: "var(--fan-mid)", good: "var(--fan-good)", warn: "var(--fan-warn)", bad: "var(--fan-bad)",
    ease: "var(--fan-ease)", time: ".42s", round: "4px", small: "3px", strong: 760, plain: 520,
    title: (px) => `font:760 ${px}px/1.2 var(--ui-font);letter-spacing:-.014em`,
    figure: (px) => `font:800 ${px}px/1 var(--ui-font);letter-spacing:-.04em`,
    focus: "outline:3px solid var(--fan-pick);outline-offset:2px",
    /** Something to tap that can be chosen: a blade that turns dark. Its rim is the element, its face the ::after. */
    key: (s, on, lean = "7px", rise = "6px") => `${s}{--_rim:var(--fan-line);--_face:var(--fan-well);isolation:isolate;clip-path:${blade(lean, rise)};background:var(--_rim);color:var(--ui-ink);transition:translate .34s var(--fan-ease),color .2s,background .2s}${s}::after{content:"";position:absolute;z-index:-1;inset:1.75px;clip-path:${blade(lean, rise)};background:var(--_face);transition:background .2s}${s}${on}{--_rim:var(--fan-pick);--_face:var(--fan-pick);color:var(--fan-on-pick);font-weight:760}${s}:active{translate:0 3px;transition-duration:.08s}${s}:focus-visible{outline:0;background:var(--fan-pick)}${s}:focus-visible::after{inset:4px}${s}${on}:focus-visible{background:var(--fan-on-pick)}`,
    /** The main thing to press. */
    solid: (s, lean = "8px", rise = "6px") => `${s}{clip-path:${blade(lean, rise)};background:var(--fan-face);color:var(--fan-on-face);font-weight:760;transition:translate .34s var(--fan-ease)}${s}:active{translate:0 4px;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--fan-on-face);outline-offset:-9px}`,
    /** A small control beside other things: a small dark blade. */
    knob: (s) => `${s}{clip-path:${blade("7px", "5px")};background:var(--fan-face);color:var(--fan-on-face);transition:translate .3s var(--fan-ease)}${s}:active{translate:0 3px;transition-duration:.08s}${s}:focus-visible{outline:3px solid currentColor;outline-offset:-10px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{color:inherit;transition:rotate .36s var(--fan-ease)}${s}:active{rotate:-16deg;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--fan-pick);outline-offset:-4px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{clip-path:${blade("", "10px")};background:var(--fan-line);transition:background .2s}${s}::after{content:"";position:absolute;inset:2px;clip-path:${blade("", "10px")};background:var(--fan-well);transition:inset .2s}${busy}{background:var(--fan-pick)}${busy}::after{inset:3.5px}${wrong}{background:var(--fan-bad)}${wrong}::after{inset:3px}`,
    /** A surface of its own on the page: a band. */
    group: (s) => `${s}{clip-path:${blade("", "12px")};background:var(--fan-other)}`,
    /** A list that lies over the page for a moment: a dark blade. */
    float: (s) => `${s}{border:0;clip-path:${blade("", "12px")};background:var(--fan-face);color:var(--fan-on-face)}`,
    /** Something new comes in: it swings up about a point far below. */
    arrive: (el, time = 420, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "rotate(5deg)", transformOrigin: "50% 620px", opacity: 0 }, { transform: "none", transformOrigin: "50% 620px", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
  };
  /* end look */
  /* more-row */
  // A picture at the start of a row in place of the icon.
  const pictureStyle = `
ui-row[src]:not([src=""])>[data-ui="icon"]{width:46px;height:46px;margin-right:14px;border-radius:${look.small};background:${look.slot} var(--_picture) center/cover no-repeat;-webkit-mask:none;mask:none}
ui-row>[data-start]{grid-area:1/1;margin-right:14px}
ui-row:has(>[data-start])>[data-ui="icon"]{display:none!important}`;
  /* end more-row */
  /* component */

  // One band of a list: it starts under the arch of the row before, and the next one starts under its own. Pull it to
  // the left and its actions open from the right edge like two more blades.
  style("fan-row", `
ui-row{--_n:1;--_d:var(--fan-d,20px);position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;box-sizing:border-box;min-height:66px;padding:calc(var(--_d) + 1px) 18px 4px;clip-path:${blade("", "var(--_d)", { flat: "over", out: "--fan" })};color:var(--ui-ink);font:400 var(--ui-text)/1.25 var(--ui-font);touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:--_pull .4s var(--fan-ease)}
ui-card[data-wide]>ui-row{padding-inline:2px}
ui-row::before,ui-row::after{content:"";position:absolute;z-index:-1;inset:0 calc(var(--fan-r,0px)*-1) calc(var(--_d)*-1) calc(var(--fan-l,0px)*-1);background:var(--fan-page);pointer-events:none;transition:background .24s}
ui-row:nth-child(even)::before{background:var(--fan-other,var(--fan-page))}
ui-row::after{background:var(--fan-line);clip-path:${brim("var(--_d)", "1.5px")}}
ui-row:last-child{margin-bottom:var(--_d)}
:not(ui-card)>ui-row:only-child{--_d:0px;padding-block:8px}
:not(ui-card)>ui-row:only-child::before,:not(ui-card)>ui-row:only-child::after{background:none}
ui-row[data-drag]{transition:none}
ui-row[data-pulled]>:not([data-swipe]){translate:calc(var(--_pull)*-1) 0}
ui-row[data-pulled]>[data-ui="text"]{translate:calc(min(var(--_pull),var(--_shift))*-1) 0}
ui-row[open]>[data-ui="value"]{opacity:0}
ui-row[pressable]{cursor:pointer}
ui-row[pressable]>[data-ui="icon"]{transition:translate .3s var(--fan-ease)}
ui-row[pressable]:active::before{background:color-mix(in srgb,var(--fan-pick) 20%,var(--fan-page));transition-duration:.05s}
ui-row[pressable]:active>[data-ui="icon"]{translate:5px 0}
ui-row:focus-visible{outline:3px solid var(--fan-pick);outline-offset:-6px}
ui-row>[data-ui="icon"]{grid-column:1;width:24px;height:24px;margin-right:16px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-ui="text"]{grid-column:2;display:grid;gap:2px}
ui-row [data-ui="label"]{font-weight:700;font-size:calc(var(--ui-text)*1.0625);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
ui-row [data-ui="note"]{color:var(--ui-ink-2);font-size:max(14px,calc(var(--ui-text)*.9375));display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
ui-row [data-ui="note"]:empty,ui-row>[data-ui="value"]:empty{display:none}
ui-row>[data-ui="value"]{grid-column:3;margin-left:12px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
ui-row>[data-end]{grid-column:4;margin-left:14px}
ui-row>[data-swipe]{all:unset;position:absolute;z-index:1;top:0;bottom:calc(var(--_d)*-1);right:calc(var(--_pull)/var(--_n)*var(--_i) - var(--fan-r,0px));width:max(0px,calc(var(--_pull)/var(--_n) + 15px));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;overflow:hidden;visibility:hidden;padding:0 0 4px 8px;clip-path:polygon(0 0,100% 0,100% 100%,14px 100%);background:var(--fan-dim);color:var(--fan-on-mid);font:760 14px/1 var(--ui-font);cursor:pointer;white-space:nowrap}
ui-row[data-pulled]>[data-swipe]{visibility:visible}
ui-row>[data-swipe]::before{content:"";width:23px;height:23px;flex:none;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-swipe="danger"]{background:var(--fan-bad);color:var(--fan-on-bad)}
ui-row>[data-swipe]:active{padding-top:6px}
ui-row>[data-swipe]:focus-visible{outline:3px solid currentColor;outline-offset:-12px}
${pictureStyle}
ui-row[src]:not([src=""])>[data-ui="icon"]{border-radius:0;clip-path:${blade("4px","4px")}}
@media (prefers-reduced-motion:reduce){ui-row,ui-row::before,ui-row>[data-ui="icon"]{transition:none!important}}`);

  const SLOT = 82;

  class Row extends UI {
    static observedAttributes = ["label", "note", "icon", "value", "pressable", "open", "src"];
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
      // One that joins a list already on show comes in from above. A list written anew just stands there.
      if (!calm.matches && this.animate && [...this.parentElement.children].some((el) => el !== this && el._stood)) {
        const h = this.offsetHeight;
        this.animate([{ height: 0, minHeight: 0, paddingBlock: 0, opacity: 0 }, { height: `${h}px`, minHeight: `${h}px`, opacity: 1 }], { duration: 400, easing: EASE });
      }
      requestAnimationFrame(() => { this._stood = true; });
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
      else setTimeout(() => { if (!this.open) this.toggleAttribute("data-pulled", false); }, calm.matches ? 0 : 400);
      this.style.setProperty("--_pull", `${px}px`);
    }
    /** Closes the gap, then takes the row off the page. Await it before you redraw the list. */
    async leave() {
      if (!calm.matches && this.animate) {
        const h = this.offsetHeight;
        await this.animate([{ height: `${h}px`, minHeight: `${h}px`, opacity: 1 }, { height: `${h}px`, minHeight: `${h}px`, opacity: 0, offset: .35 }, { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 }], { duration: 400, easing: EASE }).finished.catch(() => {});
      }
      this.remove();
    }
    draw(name) {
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
