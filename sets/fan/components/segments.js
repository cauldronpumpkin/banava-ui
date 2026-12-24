/* Banava UI, Fan set. <ui-segments> 1.0.1. How to use it: spec/notes/segments.md */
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
  /* icons: check */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    check: '<path d="M5 12.8l4.6 4.6L19 7.6"/>',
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
  /* component */

  // An open fan, one blade for each option. The chosen blade is dark, stands out over the edge, and swings to your choice.
  style("fan-segments", `
ui-segments{position:relative;z-index:0;isolation:isolate;display:grid;container-type:inline-size;box-sizing:border-box;color:var(--ui-ink);font:560 calc(var(--ui-text)*1.0625)/1 var(--ui-font);-webkit-user-select:none;user-select:none;touch-action:pan-y}
ui-segments>button{all:unset;box-sizing:border-box;position:relative;z-index:2;display:flex;align-items:flex-start;justify-content:center;gap:6px;min-width:0;height:calc(58px + 10.92cqw);padding-top:calc(9px + var(--_y,0)*1cqw);line-height:50px;color:var(--ui-ink);white-space:nowrap;transition:color .2s;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-segments>button[aria-checked="true"]{font-weight:780;color:var(--fan-on-pick)}
ui-segments>button[aria-checked="true"]::before{content:"";flex:none;width:20px;height:50px;margin-left:-6px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat;animation:fan-tick .42s .06s backwards var(--fan-ease)}
@keyframes fan-tick{0%{transform:rotate(-60deg) scale(.4);opacity:0}}
ui-segments[data-tight]>button{font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-segments[data-tight]>button[aria-checked="true"]::before{content:none}
ui-segments>button:focus-visible{outline:3px solid var(--fan-pick);outline-offset:1px}
ui-segments>[data-ui="room"]{position:absolute;z-index:0;inset:0;pointer-events:none}
ui-segments [data-ui="room"]>*{position:absolute;inset:0}
ui-segments [data-ui="edge"],ui-segments [data-ui="rib"]{position:absolute;inset:0;background:var(--fan-line)}
ui-segments [data-ui="face"]{background:var(--fan-well)}
ui-segments [data-ui="patch"]{background:var(--fan-pick);transform-origin:50cqw calc(var(--_far) + 8px);rotate:var(--_angle);transition:rotate .48s var(--fan-ease)}
@media (prefers-reduced-motion:reduce){ui-segments [data-ui="patch"],ui-segments>button{transition:none}ui-segments>button::before{animation:none!important}}`);

  // Places on a fan as wide as its box (100cqw), whose centre lies `far` cqw below its top edge.
  const spot = (far, out, a, top) => { const s = Math.sin(a), c = Math.cos(a); return `calc(${(50 + far * s).toFixed(3)}cqw + ${(out * s).toFixed(2)}px) calc(${(far * (1 - c)).toFixed(3)}cqw + ${(top - out * c).toFixed(2)}px)`; };
  /** The part of the fan between two angles, from `inner` to `outer` px beyond its edge. */
  const sector = (far, outer, inner, from, to, top = 0, square = false) => {
    const steps = Array.from({ length: 13 }, (_, i) => from + (to - from) * i / 12);
    if (square) return `polygon(${steps.map((a) => spot(far, outer, a, top)).join(",")},100% ${spot(far, outer, to, top).split(") ")[1]},100% 100%,0 100%,0 ${spot(far, outer, from, top).split(") ")[1]})`;
    return `polygon(${[...steps.map((a) => spot(far, outer, a, top)), ...steps.reverse().map((a) => spot(far, inner, a, top))].join(",")})`;
  };

  const FAR = 120, HALF = Math.asin(50 / FAR), WIDE = 50;

  class Segments extends UI {
    static observedAttributes = ["value", "label"];
    get options() { return [...this.children].filter((el) => el.matches("button:not([data-ui])")); }
    build() {
      this.setAttribute("role", "radiogroup");
      this.room = this.part("span", "room", { "aria-hidden": "true" });
      this.style.setProperty("--_far", `${FAR}cqw`);
      this.patch = this.part("span", "patch");
      const edge = this.part("span", "edge"), face = this.part("span", "face"), hair = .0052;
      edge.style.clipPath = sector(FAR, 0, -WIDE, -HALF, HALF, 8);
      face.style.clipPath = sector(FAR, -1.75, 1.75 - WIDE, hair - HALF, HALF - hair, 8);
      this.ribs = doc.createElement("span");
      this.room.append(edge, face, this.ribs, this.patch);
      this.append(this.room);
      this.addEventListener("click", (e) => {
        const option = this.options.find((el) => el.contains(e.target));
        if (option) this.choose(option);
      });
      this.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const all = this.options;
        const next = all[(all.findIndex((el) => el.value === this.value) + step + all.length) % all.length];
        this.choose(next);
        next.focus();
      });
      // Slide a finger along the row to change it, as well as tapping.
      this.addEventListener("pointermove", (e) => {
        if (!e.buttons) return;
        const box = this.getBoundingClientRect();
        const all = this.options;
        const at = Math.min(all.length - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * all.length)));
        this.choose(all[at]);
      });
      new MutationObserver((list) => {
        if (list.length) this.draw();
      }).observe(this, { childList: true, characterData: true, subtree: true });
    }
    choose(option) {
      if (!option || option.value === this.value) return;
      this.value = option.value;
      this.tell("change", { value: this.value });
    }
    draw() {
      const all = this.options;
      if (!all.length) return;
      if (!this.room.isConnected) this.append(this.room);
      const turn = (i) => (i / all.length * 2 - 1) * HALF;
      if (this.label) this.setAttribute("aria-label", this.label);
      let at = all.findIndex((el) => el.value === this.value);
      if (at < 0) { at = 0; this.setAttribute("value", all[0].value); }
      all.forEach((el, i) => {
        el.type = "button";
        el.setAttribute("role", "radio");
        el.setAttribute("aria-checked", i === at);
        el.tabIndex = i === at ? 0 : -1;
        el.style.setProperty("--_y", (FAR * (1 - Math.cos(turn(i + .5)))).toFixed(2));
      });
      setIcon(all[at], "check", 3.2);
      // Long words or many options leave no room for the tick; the blade stands out and is dark anyway.
      this.toggleAttribute("data-tight", all.length > 3 || all.some((el) => el.textContent.trim().length > 9));
      if (this._count !== all.length) {
        this._count = all.length;
        const cut = (i) => i <= 0 ? 0 : i >= all.length ? 100 : 50 + (FAR - 7) * Math.sin(turn(i));
        this.style.gridTemplateColumns = all.map((_, i) => `minmax(0,${(cut(i + 1) - cut(i)).toFixed(2)}fr)`).join(" ");
        this.patch.style.clipPath = sector(FAR, 8, -WIDE - 1, -HALF / all.length, HALF / all.length, 8);
        this.ribs.replaceChildren(...all.slice(1).map((_, i) => { const rib = this.part("span", "rib"), a = turn(i + 1); rib.style.clipPath = sector(FAR, 0, -WIDE, a - .0024, a + .0024, 8); return rib; }));
      }
      this.patch.style.setProperty("--_angle", `${(turn(at + .5) * 180 / Math.PI).toFixed(3)}deg`);
    }
  }
  reflect(Segments, ["value", "label"]);
  define("ui-segments", Segments);
})();
