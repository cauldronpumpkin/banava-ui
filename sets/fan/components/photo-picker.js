/* Banava UI, Fan set. <ui-photo-picker> 1.0.0. How to use it: spec/notes/photo-picker.md */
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
  /* icons: plus close file warn */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    file: '<path d="M5.5 5.5A2 2 0 0 1 7.5 3.5h6L18.5 8.5v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z"/>~<path d="M9 12.5h6M9 16.3h4"/>',
    warn: '<path d="M10.6 4.3a1.6 1.6 0 0 1 2.8 0l7.4 13.3a1.6 1.6 0 0 1-1.4 2.4H4.6a1.6 1.6 0 0 1-1.4-2.4z"/>~<path d="M12 9.5v4M12 16.7h.01"/>',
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

  style("fan-photo-picker", photoPickerStyle + `
ui-photo-picker [data-ui="face"]{border-radius:0;clip-path:${blade("", "8px")}}
ui-photo-picker [data-ui="way"]{bottom:14px;border-radius:0}
ui-photo-picker>[data-ui="add"]{padding-bottom:14px}
ui-photo-picker [data-ui="remove"]{top:-3px}
ui-photo-picker [data-ui="remove"]::before{border-radius:0;box-shadow:none;background:var(--fan-pick);clip-path:polygon(0 8%,50% 0,100% 8%,86% 100%,50% 92%,14% 100%)}
ui-photo-picker [data-ui="remove"]::after{background:var(--fan-on-pick)}`);

  class PhotoPicker extends SharedPhotoPicker {}
  define("ui-photo-picker", PhotoPicker);
})();
