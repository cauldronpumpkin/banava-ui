/* Banava UI, Fan set. <ui-suggest> 1.0.0. How to use it: spec/notes/suggest.md */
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
  /* icons: close warn */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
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
  /* suggest */
  // Suggestions while somebody types. The app's own <input> holds the text; the suggestions come from a <datalist> in it or from code.
  const suggestStyle = `
ui-suggest{position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-suggest>[data-ui="label"]{display:block;margin:0 3px 5px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-suggest>[data-ui="label"]:empty{display:none}
ui-suggest>[data-ui="room"]{position:relative;z-index:0;display:flex;flex-wrap:wrap;align-items:center;gap:7px;box-sizing:border-box;min-height:56px;padding:6px 9px;cursor:text}
ui-suggest [data-ui="box"]{position:absolute;z-index:-1;inset:0}
ui-suggest>input{all:unset;position:absolute;z-index:1;left:var(--_x,9px);top:var(--_y,6px);box-sizing:border-box;width:var(--_w,calc(100% - 18px));height:44px;padding:0 8px;color:var(--ui-ink);caret-color:${look.ac};font:${look.plain} max(16px,calc(var(--ui-text)*1.0625))/1.35 var(--ui-font);overflow:hidden;text-overflow:ellipsis}
ui-suggest>input::placeholder{color:${look.quiet};opacity:1}
ui-suggest>input:disabled{opacity:.45}
ui-suggest>input::-webkit-calendar-picker-indicator,ui-suggest>input::-webkit-search-cancel-button{display:none!important}
ui-suggest [data-ui="hold"]{flex:1 1 110px;height:44px}
ui-suggest [data-ui="tag"]{all:unset;position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;max-width:100%;height:44px;padding:0 9px 0 14px;font-size:max(15px,calc(var(--ui-text)*.9375));font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-suggest [data-ui="tag"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-suggest [data-ui="tag"]::before{content:"";order:1;flex:none;width:17px;height:17px;${SIGN}}
${look.key('ui-suggest [data-ui="tag"]', "[data-never]")}
${look.box('ui-suggest [data-ui="box"]', 'ui-suggest:focus-within [data-ui="box"]', 'ui-suggest[error]:not([error=""]) [data-ui="box"]')}
ui-suggest>[data-ui="help"]{margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-suggest>[data-ui="help"]:empty{display:none}
ui-suggest[error]:not([error=""])>[data-ui="help"]{color:${look.bad};font-weight:600}
ui-suggest[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;${SIGN}}
ui-suggest>[data-ui="list"]{display:none;position:fixed;z-index:75;inset:auto;margin:0;box-sizing:border-box;padding:6px;overflow:hidden auto;overscroll-behavior:contain;font:500 calc(var(--ui-text)*1.0625)/1.25 var(--ui-font);outline:0}
ui-suggest>[data-ui="list"][data-shown]{display:block}
ui-suggest>[data-ui="list"]::backdrop{background:transparent}
${look.float('ui-suggest>[data-ui="list"]')}
ui-suggest [data-ui="list"]>button{all:unset;position:relative;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:12px;width:100%;min-height:50px;padding:7px 14px;border-radius:${look.small};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-suggest [data-ui="list"]>button>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-suggest [data-ui="list"]>button b{font-weight:800;text-decoration:underline 1.5px;text-underline-offset:3px}
ui-suggest [data-ui="list"]>button>small{font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:400;opacity:.86}
ui-suggest [data-ui="list"]>button[aria-selected="true"],ui-suggest [data-ui="list"]>button:active{background:color-mix(in srgb,currentColor 14%,transparent)}
@media (prefers-reduced-motion:reduce){ui-suggest *,ui-suggest *::after{transition:none!important}}`;

  class SharedSuggest extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error", "multiple", "free"];
    get input() { return this.querySelector(":scope>input"); }
    build() {
      this._values = this._values || [];
      this.labelText = this.part("label", "label");
      this.room = this.part("div", "room");
      this.hold = this.part("span", "hold");
      this.room.append(this.part("span", "box", { "aria-hidden": "true" }), this.hold);
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.list = this.part("div", "list", { role: "listbox" });
      if (this.list.showPopover) this.list.popover = "manual";
      this.prepend(this.labelText, this.room);
      this.append(this.help, this.list);
      this.room.addEventListener("click", (e) => {
        const tag = e.target.closest('[data-ui="tag"]');
        if (!tag) return this.input.focus();
        this.values = this._values.filter((value) => value !== tag.dataset.value);
        this.tell("change", { values: this.values });
      });
      // The keyboard stays up while a suggestion is tapped.
      this.list.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); });
      this.list.addEventListener("click", (e) => { const item = e.target.closest("button"); if (item) this.pick(item._option); });
      // With several, the text is only a search: its own change says nothing.
      this.addEventListener("change", (e) => { if (this.multiple && e.target === this.input) e.stopImmediatePropagation(); });
      const follow = () => { if (this.shown) this.place(); };
      addEventListener("scroll", follow, { capture: true, passive: true });
      addEventListener("resize", follow);
      globalThis.visualViewport?.addEventListener("resize", follow);
      doc.addEventListener("pointerdown", (e) => { if (this.shown && !this.contains(e.target)) this.hide(); }, true);
      if (globalThis.ResizeObserver) new ResizeObserver(() => this.fit()).observe(this.room);
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      const words = this.querySelector(":scope>datalist");
      if (words && input.getAttribute("list") === words.id) input.removeAttribute("list"); // Or the browser shows a list of its own.
      input.autocomplete = "off";
      input.id ||= `ui-${Math.random().toString(36).slice(2, 9)}`;
      this.labelText.htmlFor = input.id;
      input.setAttribute("role", "combobox");
      input.setAttribute("aria-autocomplete", "list");
      input.addEventListener("input", () => this.look());
      input.addEventListener("focus", () => this.look());
      input.addEventListener("click", () => { if (!this.shown) this.look(); });
      input.addEventListener("blur", () => setTimeout(() => { if (!this.contains(doc.activeElement)) this.hide(); }, 120));
      input.addEventListener("keydown", (e) => {
        const all = [...this.list.children], at = all.findIndex((el) => el.getAttribute("aria-selected") === "true"), by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (by && all.length) {
          e.preventDefault();
          if (!this.shown) return this.look();
          const next = all[(at + by + all.length) % all.length];
          all.forEach((el) => el.setAttribute("aria-selected", el === next));
          next.scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter" && this.shown && all.length) {
          e.preventDefault();
          this.pick((all[at] || all[0])._option);
        } else if (e.key === "Enter" && this.multiple && this.free && input.value.trim()) {
          e.preventDefault();
          this.pick({ value: input.value.trim(), label: input.value.trim() });
        } else if (e.key === "Escape" && this.shown) { e.stopPropagation(); this.hide(); }
        else if (e.key === "Backspace" && !input.value && this._values.length) { this.values = this._values.slice(0, -1); this.tell("change", { values: this.values }); }
      });
    }
    /** The suggestions: texts, or { value, label, note }. Without any set by code, the <option>s of the datalist. */
    get options() { return this._options || [...this.querySelectorAll(":scope>datalist>option")].map((one) => ({ value: one.value, label: one.label || one.value, note: one.dataset.note || "" })); }
    set options(list) {
      this._options = [...(list || [])].map((one) => typeof one === "object" ? { ...one, value: String(one.value ?? one.label), label: String(one.label ?? one.value) } : { value: String(one), label: String(one) });
      if (this._ready) { this.draw(); if (doc.activeElement === this.input) this.look(); }
    }
    get values() { return [...(this._values || [])]; }
    set values(list) { this._values = [...new Set([...(list || [])].map(String))]; if (this._ready) this.draw(); }
    static plain(text) { return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(); }
    /** What fits the text so far: first what begins with it, then what has it at the start of a word, then anywhere. */
    look() {
      const typed = this.input.value.trim(), plain = SharedSuggest.plain(typed), taken = new Set(this.multiple ? this._values : []), exact = this.options.some((one) => one.label === typed && !this.multiple);
      const found = this.options.filter((one) => !taken.has(one.value)).map((one) => { const text = SharedSuggest.plain(one.label), at = text.indexOf(plain); return { one, at, rank: at === 0 ? 0 : at > 0 && /[\s\-(]/.test(text[at - 1]) ? 1 : 2 }; }).filter(({ at }) => at >= 0);
      if (typed) found.sort((a, b) => a.rank - b.rank);
      const items = (exact ? [] : found.slice(0, 40)).map(({ one, at }) => this.item(one, at, typed.length));
      if (this.multiple && this.free && typed && !taken.has(typed) && !found.some(({ one }) => SharedSuggest.plain(one.label) === plain)) { const own = this.item({ value: typed, label: typed }, -1, 0); own.firstElementChild.textContent = `Add "${typed}"`; items.push(own); }
      this.list.replaceChildren(...items);
      if (items.length && doc.activeElement === this.input) this.show(); else this.hide();
    }
    item(option, at, long) {
      const el = this.part("button", "option", { role: "option", tabindex: "-1", "aria-selected": "false" }), text = doc.createElement("span");
      el._option = option;
      el.value = option.value;
      if (at >= 0 && long) { const on = doc.createElement("b"); on.textContent = option.label.slice(at, at + long); text.append(option.label.slice(0, at), on, option.label.slice(at + long)); } else text.textContent = option.label;
      el.append(text);
      if (option.note) { const note = doc.createElement("small"); note.textContent = option.note; el.append(note); }
      return el;
    }
    get shown() { return this.list.hasAttribute("data-shown"); }
    show() {
      const fresh = !this.shown;
      this.list.toggleAttribute("data-shown", true);
      try { if (!this.list.matches(":popover-open")) this.list.showPopover?.(); } catch { /* already in front */ }
      this.input.setAttribute("aria-expanded", true);
      this.place();
      if (fresh) look.arrive(this.list, 240);
    }
    hide() {
      if (!this.shown) return;
      try { this.list.hidePopover?.(); } catch { /* already hidden */ }
      this.list.toggleAttribute("data-shown", false);
      this.input?.setAttribute("aria-expanded", false);
    }
    /** Under the box, or over it when the keyboard leaves more room there. */
    place() {
      const at = this.room.getBoundingClientRect(), view = globalThis.visualViewport, top = bar("top") + 10, end = (view ? view.offsetTop + view.height : innerHeight) - Math.max(10, bar("bottom") + 8);
      const under = end - at.bottom - 6, above = at.top - 6 - top, up = under < 160 && above > under, high = Math.min(320, Math.max(110, up ? above : under));
      Object.assign(this.list.style, { left: `${at.left}px`, width: `${at.width}px`, maxHeight: `${high}px`, top: up ? "auto" : `${at.bottom + 6}px`, bottom: up ? `${innerHeight - at.top + 6}px` : "auto" });
    }
    pick(option) {
      const input = this.input;
      if (this.multiple) {
        this.values = [...this._values, option.value];
        input.value = "";
        this.look();
        this.tell("change", { values: this.values });
      } else {
        input.value = option.label;
        this.hide();
        for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
        this.hide();
        this.tell("pick", { value: option.value, option });
      }
    }
    /** The input lies over the free end of the row of tags. */
    fit() {
      const at = this.hold, box = this.room;
      this.style.setProperty("--_x", `${box.offsetLeft + at.offsetLeft}px`);
      this.style.setProperty("--_y", `${box.offsetTop + at.offsetTop}px`);
      this.style.setProperty("--_w", `${at.offsetWidth}px`);
    }
    draw() {
      const input = this.input;
      if (!input) return;
      this.labelText.textContent = this.label;
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn");
      input.setAttribute("aria-invalid", !!this.error);
      for (const tag of [...this.room.querySelectorAll('[data-ui="tag"]')]) if (!this.multiple || !this._values.includes(tag.dataset.value)) tag.remove();
      if (this.multiple) for (const value of this._values) {
        if ([...this.room.children].some((el) => el.dataset.value === value)) continue;
        const tag = this.part("button", "tag"), text = doc.createElement("span");
        text.textContent = this.options.find((one) => one.value === value)?.label || value;
        tag.dataset.value = value;
        tag.setAttribute("aria-label", `Remove ${text.textContent}`);
        setIcon(tag, "close");
        tag.append(text);
        this.hold.before(tag);
      }
      this.fit();
    }
  }
  reflect(SharedSuggest, ["label", "hint", "error"], ["multiple", "free"]);
  /* end suggest */
  /* component */

  style("fan-suggest", suggestStyle + `
ui-suggest>[data-ui="room"]{min-height:64px;padding:14px 13px 16px}
ui-suggest [data-ui="tag"]{padding:0 14px 4px 18px}
ui-suggest>[data-ui="list"]{padding:12px 0 16px}
ui-suggest [data-ui="list"]>button{padding:7px 22px;border-radius:0}`);

  class Suggest extends SharedSuggest {}
  define("ui-suggest", Suggest);
})();
