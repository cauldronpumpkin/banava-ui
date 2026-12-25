/* Banava UI, Fan set. <ui-editor> 1.0.0. How to use it: spec/notes/editor.md */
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
  /* icons: list check undo */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    check: '<path d="M5 12.8l4.6 4.6L19 7.6"/>',
    list: '<path d="M3 8.5q9-4.5 18 0M3 14.5q9-4.5 18 0M3 20.5q9-4.5 18 0"/>',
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
  /* editor */
  // Writing with bold, headings and lists. The app's own <div contenteditable> holds the text.
  const editorStyle = `
ui-editor{position:relative;z-index:0;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.5 var(--ui-font)}
ui-editor>[data-ui="label"]{display:block;margin:0 3px 5px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600;line-height:1.35}
ui-editor>[data-ui="label"]:empty{display:none}
ui-editor>[data-ui="tools"]{position:sticky;z-index:2;top:calc(var(--safe-top,env(safe-area-inset-top,0px)) + 4px);display:flex;gap:4px;margin-bottom:8px;padding:5px;overflow:auto hidden;scrollbar-width:none;background:var(--ui-bg)}
ui-editor>[data-ui="tools"]::-webkit-scrollbar{display:none}
ui-editor [data-ui="tool"]{all:unset;position:relative;box-sizing:border-box;flex:1 0 44px;display:grid;place-items:center;height:46px;max-width:76px;font:700 20px/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-editor [data-ui="tool"][data-icon]::before{content:"";width:23px;height:23px;${SIGN}}
ui-editor [data-ui="tool"][data-do="italic"]{font-style:italic;font-weight:600}
ui-editor [data-ui="tool"][data-do="italic"]>span{padding-right:2px}
${look.key('ui-editor [data-ui="tool"]', '[aria-pressed="true"]')}
ui-editor>[contenteditable]{position:relative;z-index:1;display:block;box-sizing:border-box;min-height:calc(var(--_lines,5)*1.5em + 33px);margin:0;padding:15px 16px 18px;outline:0;caret-color:${look.ac};font:${look.plain} max(16px,calc(var(--ui-text)*1.0625))/1.5 var(--ui-font);overflow-wrap:anywhere;white-space:pre-wrap;-webkit-user-select:text;user-select:text}
ui-editor>[contenteditable][data-empty]::before{content:attr(data-_hint);position:absolute;color:${look.quiet};pointer-events:none}
ui-editor>[contenteditable]>*{margin:0 0 .55em}
ui-editor>[contenteditable]>:last-child{margin-bottom:0}
ui-editor>[contenteditable] h3{${look.title(22)};margin-top:.3em}
ui-editor>[contenteditable] :is(ul,ol){padding:0 0 0 26px;list-style:none}
ui-editor>[contenteditable] li{position:relative;margin:.22em 0;min-height:1.5em}
ui-editor>[contenteditable] ul>li::before{content:"";position:absolute;left:-19px;top:.62em;width:7px;height:7px;border-radius:50%;background:${look.ac}}
ui-editor>[contenteditable] ul[data-check]{padding-left:36px}
ui-editor>[contenteditable] ul[data-check]>li{min-height:34px;padding-top:4px;margin:2px 0}
ui-editor>[contenteditable] ul[data-check]>li::before{left:-36px;top:4px;box-sizing:border-box;width:25px;height:25px;border:2px solid ${look.mid};border-radius:${look.small};background:none;cursor:pointer}
ui-editor>[contenteditable] ul[data-check]>li[data-done]::before{border-color:${look.pick};background:${look.pick}}
ui-editor>[contenteditable] ul[data-check]>li[data-done]::after{content:"";position:absolute;left:-29px;top:9px;width:11px;height:7px;border:solid ${look.onPick};border-width:0 0 2.5px 2.5px;rotate:-45deg;pointer-events:none}
ui-editor>[contenteditable] ul[data-check]>li[data-done]{color:${look.quiet};text-decoration:line-through 1.5px}
ui-editor>[data-ui="box"]{position:absolute;z-index:0;inset:var(--_top,0) 0 var(--_low,0);pointer-events:none}
${look.box('ui-editor>[data-ui="box"]', 'ui-editor:has(>[contenteditable]:focus)>[data-ui="box"]', "ui-editor[data-never]>i")}
ui-editor>[data-ui="help"]{margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.35}
ui-editor>[data-ui="help"]:empty{display:none}`;

  class SharedEditor extends UI {
    static needs = "[contenteditable]";
    static observedAttributes = ["label", "hint", "placeholder", "tools", "lines"];
    get area() { return this.querySelector(":scope>[contenteditable]"); }
    build() {
      this.name = this.part("span", "label");
      this.bar = this.part("div", "tools", { role: "toolbar" });
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.help = this.part("div", "help");
      this.prepend(this.name, this.bar);
      this.append(this.box, this.help);
      // A press on a tool must not take the caret away.
      this.bar.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); });
      this.bar.addEventListener("mousedown", (e) => e.preventDefault());
      this.bar.addEventListener("click", (e) => { const tool = e.target.closest("button"); if (tool) this.do(tool.dataset.do); });
      doc.addEventListener("selectionchange", () => { if (this.isConnected && this.area?.contains(getSelection().anchorNode)) { this._range = getSelection().getRangeAt(0).cloneRange(); this.state(); } });
      if (globalThis.ResizeObserver) this.sizes = new ResizeObserver(() => this.fit());
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const area = this.area;
      if (!area || area === this._wired) return;
      this._wired = area;
      this.sizes?.disconnect();
      this.sizes?.observe(area);
      area.setAttribute("role", "textbox");
      area.setAttribute("aria-multiline", "true");
      doc.execCommand?.("defaultParagraphSeparator", false, "p");
      area.addEventListener("input", () => { this.tidy(); this.state(); });
      // Only the words come along from elsewhere, not their looks.
      area.addEventListener("paste", (e) => { e.preventDefault(); doc.execCommand("insertText", false, e.clipboardData?.getData("text/plain") || ""); });
      area.addEventListener("drop", (e) => e.preventDefault());
      area.addEventListener("click", (e) => {
        const li = e.target.closest?.("ul[data-check]>li");
        if (!li || e.clientX > li.getBoundingClientRect().left - 2) return;
        li.toggleAttribute("data-done");
        this.said();
      });
      area.addEventListener("keydown", (e) => {
        // Enter in a heading goes on with normal text.
        if (e.key === "Enter" && !e.shiftKey && this.block("h3") && this.atEnd()) { e.preventDefault(); doc.execCommand("insertParagraph"); doc.execCommand("formatBlock", false, "p"); }
      });
      this.tidy();
    }
    said() { this.area.dispatchEvent(new Event("input", { bubbles: true })); }
    block(tag) { const at = getSelection().anchorNode, el = at?.nodeType === 1 ? at : at?.parentElement, found = el?.closest?.(tag); return this.area.contains(found) && found !== this.area ? found : null; }
    atEnd() { const now = getSelection().getRangeAt(0), rest = now.cloneRange(), h = this.block("h3"); rest.selectNodeContents(h); rest.setStart(now.endContainer, now.endOffset); return !rest.toString(); }
    /** What a tool does, also for buttons of the app: bold, italic, heading, list, check, undo. */
    do(what) {
      const area = this.area;
      if (!area?.isContentEditable) return;
      if (doc.activeElement !== area) {
        area.focus({ preventScroll: true });
        const at = getSelection();
        if (this._range && area.contains(this._range.startContainer)) { at.removeAllRanges(); at.addRange(this._range); } else { at.selectAllChildren(area); at.collapseToEnd(); }
      }
      if (what === "heading") doc.execCommand("formatBlock", false, this.block("h3") ? "p" : "h3");
      else if (what === "list" || what === "check") {
        const list = this.block("ul"), check = !!list?.hasAttribute("data-check");
        if (list && check !== (what === "check")) list.toggleAttribute("data-check", !check);
        else {
          if (!list && this.block("h3")) doc.execCommand("formatBlock", false, "p");
          doc.execCommand("insertUnorderedList");
          const made = this.block("ul");
          if (made) {
            made.toggleAttribute("data-check", what === "check");
            // Chrome leaves the list inside the paragraph it was made from.
            const p = made.parentElement;
            if (p !== area && p.matches("p,div") && p.childNodes.length === 1) { const now = getSelection().getRangeAt(0), keep = [now.startContainer, now.startOffset, now.endContainer, now.endOffset]; p.replaceWith(made); getSelection().setBaseAndExtent(...keep); }
          }
        }
        if (!this.block("ul")) this.area.querySelectorAll("p li,p p").forEach((el) => el.replaceWith(...el.childNodes));
      } else doc.execCommand(what);
      this.said();
    }
    /** Keeps the text in paragraphs, headings and lists. */
    tidy() {
      const area = this.area;
      area.querySelectorAll("li[data-done]").forEach((li) => { if (!li.parentElement.matches("[data-check]")) li.removeAttribute("data-done"); });
      // A new line under a done thing isn't done.
      const li = this._ready && doc.activeElement === area && this.block("li");
      if (li && !li.textContent && li.previousElementSibling) li.removeAttribute("data-done");
      area.toggleAttribute("data-empty", !area.textContent.trim() && !area.querySelector("li,h3"));
    }
    state() {
      const on = (what) => { try { return doc.queryCommandState(what); } catch { return false; } }, list = this.block("ul"), title = !!this.block("h3");
      const now = { bold: !title && on("bold"), italic: on("italic"), heading: title, list: !!list && !list.hasAttribute("data-check"), check: !!list?.hasAttribute("data-check") };
      for (const tool of this.bar.children) if (tool.dataset.do in now) tool.setAttribute("aria-pressed", now[tool.dataset.do]);
    }
    /** Copies only what the tools can make, so the text is safe to save and to show again. */
    static clean(from, to) {
      const kinds = { B: "strong", STRONG: "strong", I: "em", EM: "em", H1: "h3", H2: "h3", H3: "h3", H4: "h3", UL: "ul", OL: "ul", LI: "li", P: "p", DIV: "p", BR: "br" };
      for (const node of from.childNodes) {
        if (node.nodeType === 3) { to.append(node.data); continue; }
        if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG)$/i.test(node.nodeName)) continue;
        const heavy = node.nodeName === "SPAN" && +node.style?.fontWeight >= 600, slanted = node.nodeName === "SPAN" && node.style?.fontStyle === "italic", kind = heavy ? "strong" : slanted ? "em" : kinds[node.nodeName];
        const out = kind ? doc.createElement(kind) : to;
        if (kind === "ul" && node.hasAttribute("data-check")) out.setAttribute("data-check", "");
        if (kind === "li" && node.hasAttribute("data-done")) out.setAttribute("data-done", "");
        SharedEditor.clean(node, out);
        if (kind) to.append(out);
      }
      return to;
    }
    /** The text as plain HTML: p, h3, ul, li, strong, em. */
    get value() { return !this.area || this.area.hasAttribute("data-empty") ? "" : SharedEditor.clean(this.area, doc.createElement("div")).innerHTML; }
    set value(html) {
      if (!this._ready) { this.setAttribute("data-_value", html); return; }
      const page = new DOMParser().parseFromString(String(html ?? ""), "text/html");
      this.area.replaceChildren(...SharedEditor.clean(page.body, doc.createElement("div")).childNodes);
      this._range = null;
      this.tidy();
    }
    /** Only the words, for a preview or a search. */
    get text() { return this.area?.innerText.trim() || ""; }
    fit() {
      const area = this.area;
      if (!area) return;
      this.style.setProperty("--_top", `${area.offsetTop}px`);
      this.style.setProperty("--_low", `${this.offsetHeight - area.offsetTop - area.offsetHeight}px`);
    }
    draw(name) {
      const area = this.area;
      if (!area) return;
      if (this.hasAttribute("data-_value")) { const html = this.getAttribute("data-_value"); this.removeAttribute("data-_value"); this.value = html; }
      this.name.textContent = this.label;
      this.help.textContent = this.hint;
      this.style.setProperty("--_lines", Math.max(1, this.num("lines", 5)));
      area.setAttribute("aria-label", this.label || "Text");
      area.setAttribute("data-_hint", this.placeholder);
      this.bar.setAttribute("aria-label", "Style of the text");
      const all = { bold: ["Bold", "B"], italic: ["Italic", "I"], heading: ["Heading", "H"], list: ["List", "", "list"], check: ["Checklist", "", "check"], undo: ["Undo", "", "undo"] }, wanted = (this.tools || Object.keys(all).join(" ")).split(/\s+/).filter((one) => all[one]);
      if (name === "tools" || !this.bar.childElementCount) this.bar.replaceChildren(...wanted.map((one) => {
        const [label, letter, sign] = all[one], tool = this.part("button", "tool", { "aria-label": label, "data-do": one });
        if (sign) { tool.dataset.icon = sign; setIcon(tool, sign, 2); } else { const text = doc.createElement("span"); text.textContent = letter; tool.append(text); }
        if (one !== "undo") tool.setAttribute("aria-pressed", "false");
        return tool;
      }));
      this.tidy();
      this.fit();
    }
  }
  reflect(SharedEditor, ["label", "hint", "placeholder", "tools", "lines"]);
  /* end editor */
  /* component */

  style("fan-editor", editorStyle + `
ui-editor>[data-ui="tools"]{gap:2px;background:var(--fan-page);padding-inline:0}
ui-editor [data-ui="tool"]{height:50px;padding-bottom:4px}
ui-editor>[contenteditable]{padding-block:24px 26px}
ui-editor>[contenteditable] ul:not([data-check])>li::before{border-radius:0;clip-path:polygon(0 15%,50% 0,100% 15%,80% 100%,50% 88%,20% 100%);width:9px;height:9px}`);

  class Editor extends SharedEditor {}
  define("ui-editor", Editor);
})();
