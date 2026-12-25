/* Banava UI, Fan set. <ui-calendar> 1.1.0. How to use it: spec/notes/calendar.md */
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
  /* icons: left right */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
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
  /* month */
  // A month of days. Each week is a band of the fan, and the days follow its curve. One blade marks the chosen day and
  // swings to the next one you pick; today has an outline, and a marked day a small wedge.
  style("fan-month", `
[data-fan-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:460 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-fan-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:6px;margin:0 0 8px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:740 20px/1.2 var(--ui-font);letter-spacing:-.012em}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:46px;height:44px;clip-path:${blade("7px", "5px")};background:var(--fan-line);position:relative;isolation:isolate;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .3s var(--fan-ease)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:20px;height:20px;margin-bottom:3px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]::after{all:unset;content:"";position:absolute;z-index:-1;inset:1.75px;clip-path:${blade("7px", "5px")};background:var(--fan-well)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]:active{translate:0 3px;transition-duration:.08s}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible::after{inset:4px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-week"],[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-fan-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0 4px;text-align:center;color:var(--ui-ink-2);font-size:14px;font-weight:640}
[data-fan-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;overflow:clip;isolation:isolate;padding-bottom:12px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]{position:relative;grid-auto-rows:46px;padding-bottom:0}
[data-fan-month]:not(#_):not(#_) [data-ui="month-bands"]{all:unset;position:absolute;z-index:-2;inset:0;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-bands"]>i{all:unset;position:absolute;left:0;right:0;height:58px;clip-path:${blade("", "12px")}}
[data-fan-month]:not(#_):not(#_) [data-ui="month-bands"]>i:nth-child(odd){background:var(--fan-other)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"]{all:unset;position:absolute;z-index:-1;top:0;left:0;width:calc(100%/7);height:46px;pointer-events:none;transition:translate .42s var(--fan-ease),rotate .42s var(--fan-ease),opacity .2s}
[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"]::before{all:unset;content:"";position:absolute;inset:1px max(0px,50% - 23px);clip-path:${blade("5px", "5px")};background:var(--fan-pick)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"][data-none]{opacity:0}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;z-index:0;display:grid;place-items:center;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .2s}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+1){translate:0 8.82px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+2){translate:0 3.92px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+3){translate:0 0.98px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+5){translate:0 0.98px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+6){translate:0 3.92px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+7){translate:0 8.82px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--ui-ink-2);font-weight:400;font-size:14px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.45;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";z-index:-1;box-sizing:border-box;inset:3px calc(50% - 19px)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:800}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"])::before{border:2px solid var(--fan-pick);border-radius:3px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:4px;left:calc(50% - 5px);width:10px;height:6px;background:var(--fan-pick);clip-path:polygon(0 0,100% 0,65% 100%,35% 100%)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--fan-on-pick);font-weight:800}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{background:currentColor}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:not([aria-pressed="true"]):active::before{background:var(--fan-page)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:3px solid var(--fan-pick);outline-offset:0}
@media (prefers-reduced-motion:reduce){[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"],[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button,[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]{transition:none}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), spotlight = make("span", "month-spot"), bands = make("div", "month-bands");
    box.toggleAttribute("data-fan-month", true);
    setIcon(back, "left", 2.6); setIcon(next, "right", 2.6);
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(bands, spotlight, days); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = "", high = 0;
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
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 46, tall = base + (plan.lines ? plan.lines * 9 + 8 : 0);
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
      if (bands.childElementCount !== rows || high !== tall) bands.replaceChildren(...Array.from({ length: rows }, (_, i) => { const band = doc.createElement("i"); band.style.top = `${i * tall}px`; band.style.height = `${tall + 12}px`; return band; }));
      high = tall;
      dressMonth(days, isos, { range, plan, base, tall, bend: (col) => { const side = col / 3 - 1; return side * side * 8.8; } });
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const jump = !spot || spot === "none" || moved;
      spot = at < 0 ? "none" : value;
      spotlight.toggleAttribute("data-none", at < 0);
      if (at >= 0) {
        const col = at % 7, side = col / 3 - 1; // The blade leans the way the curve does.
        settle(spotlight, { translate: `${col * 100}% ${Math.floor(at / 7) * tall + side * side * 8.8}px`, rotate: `${side * 7}deg` }, jump);
      }
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) {
        const wide = grid.offsetWidth;
        for (const el of [days, spotlight]) el.animate([{ transform: `rotate(${moved * 26}deg)`, transformOrigin: `${wide / 2}px 760px` }, { transform: "none", transformOrigin: `${wide / 2}px 760px` }], { duration: 440, easing: EASE });
      }
    };
  };
  /* end month */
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

  style("fan-calendar", `
ui-calendar{display:block}
ui-calendar:focus-visible{outline:3px solid var(--fan-pick);outline-offset:3px}
${rangeStyle}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"])::before{border-radius:0;clip-path:${blade("4px","4px")}}`);

  class Calendar extends UI {
    static observedAttributes = ["value", "month", "marks", "min", "max", "range", "from", "to"];
    get marks() { return this.hasAttribute("marks") ? this.getAttribute("marks").split(",").map((day) => day.trim()).filter(Boolean) : []; }
    set marks(days) { this.setAttribute("marks", [...days].join(",")); }
    /** Bars under the days: [{ from, to, label, tone }]. */
    get events() { return this._events || []; }
    set events(list) { this._events = [...(list || [])]; if (this._ready) this.draw(); }
    build() {
      this.view = monthView(this, () => ({ value: this.range ? "" : this.value, month: this.month || (this.range ? this.from : ""), min: this.min, max: this.max, marks: this.marks, events: this.events, range: this.range ? { from: this.from, to: this.to } : null }), (day) => {
        const month = day.slice(0, 7), was = this.month || ((this.range ? this.from : this.value) || isoDay(new Date())).slice(0, 7);
        this.month = month;
        if (month !== was) this.tell("month", { month });
        if (this.range) {
          const { from, to } = nextRange(this, day);
          this.from = from; this.to = to;
          return void this.tell("change", { from, to });
        }
        if (day === this.value) return;
        this.value = day;
        this.tell("change", { value: day });
      }, (month) => {
        this.month = month;
        this.tell("month", { month });
      });
    }
    draw() { this.view(); }
  }
  reflect(Calendar, ["value", "month", "min", "max", "from", "to"], ["range"]);
  define("ui-calendar", Calendar);
})();
