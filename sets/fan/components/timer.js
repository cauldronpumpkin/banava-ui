/* Banava UI, Fan set. <ui-timer> 1.0.0. How to use it: spec/notes/timer.md */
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
  /* icons: play pause refresh flag */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    play: '<path d="M7.5 5.6v12.8a1 1 0 0 0 1.5.9l10.5-6.4a1 1 0 0 0 0-1.8L9 4.7a1 1 0 0 0-1.5.9z"/>~',
    flag: '<path d="M6 4.5h11.7a.8.8 0 0 1 .7 1.2L16 9.5l2.4 3.8a.8.8 0 0 1-.7 1.2H6z"/>~|<path d="M6 21V3.5"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3l2.2 2.1M19.5 4v4.8h-4.8"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="2"/><rect x="14" y="5" width="4" height="14" rx="2"/>~',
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
  /* timer */
  // Counts down from a number of seconds, or up without one. It reckons with the clock, so it is right again after a pause of the app.
  const timerStyle = `
ui-timer{position:relative;display:grid;justify-items:center;gap:18px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-timer>[data-ui="dial"]{position:relative;display:grid;place-items:center;width:min(100%,var(--_dial,264px));container-type:inline-size}
ui-timer svg{display:block;width:100%;overflow:visible}
ui-timer path{fill:none;stroke-width:var(--_band)}
ui-timer path[data-part="way"]{stroke:${look.slot}}
ui-timer path[data-part="done"]{stroke:${look.ac};stroke-dasharray:1 2;stroke-dashoffset:var(--_off,0)}
ui-timer[data-moving] path[data-part="done"]{transition:stroke-dashoffset 1s linear}
ui-timer [data-ui="text"]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:2cqw;text-align:center;pointer-events:none}
ui-timer [data-ui="time"]{display:flex;align-items:baseline;white-space:nowrap;${look.figure(64)};font-size:calc(var(--_size,25)*1cqw)}
ui-timer [data-ui="time"]>small{font-size:.5em;letter-spacing:0}
ui-timer [data-ui="note"]{max-width:62cqw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${look.quiet};font-size:max(15px,6cqw);line-height:1.25}
ui-timer>[data-ui="keys"]{display:grid;grid-template-columns:56px minmax(0,1fr) 56px;align-items:center;gap:14px;width:100%;max-width:340px}
ui-timer:not([laps])>[data-ui="keys"]{grid-template-columns:56px minmax(0,1fr)}
ui-timer:not([laps]) [data-ui="lap"]{display:none!important}
ui-timer button{all:unset;position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-timer button::before{content:"";flex:none;width:24px;height:24px;${SIGN}}
ui-timer [data-ui="go"]{min-height:58px;font-size:calc(var(--ui-text)*1.125)}
${look.solid('ui-timer [data-ui="go"]')}
ui-timer [data-ui="reset"],ui-timer [data-ui="lap"]{width:56px;height:56px}
${look.knob('ui-timer [data-ui="reset"]')}
${look.knob('ui-timer [data-ui="lap"]')}
ui-timer button:disabled{opacity:.42;pointer-events:none}
ui-timer [data-ui="laps"]{all:unset;display:grid;width:100%;max-height:228px;overflow:hidden auto}
ui-timer [data-ui="laps"]:empty{display:none}
ui-timer [data-ui="laps"]>li{all:unset;display:grid;grid-template-columns:3em minmax(0,1fr) auto;align-items:center;gap:12px;min-height:44px;padding:0 4px}
ui-timer [data-ui="laps"]>li+li{border-top:1px solid ${look.line}}
ui-timer [data-ui="laps"]>li>*{text-align:end}
ui-timer [data-ui="laps"]>li>:first-child{color:${look.quiet};text-align:start}
ui-timer [data-ui="laps"]>li>b{font-weight:${look.strong}}
@media (prefers-reduced-motion:reduce){ui-timer *{transition:none!important}}`;

  class SharedTimer extends UI {
    static observedAttributes = ["label", "seconds", "running", "laps"];
    build() {
      this.setAttribute("role", "group");
      this.dialBox = this.part("div", "dial");
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("aria-hidden", "true");
      const text = this.part("span", "text");
      this.time = this.part("span", "time", { role: "timer" });
      this.note = this.part("span", "note");
      text.append(this.time, this.note);
      this.dialBox.append(this.svg, text);
      const keys = this.part("div", "keys");
      const key = (name, sign, words) => { const el = this.part("button", name, { "aria-label": words }); setIcon(el, sign); return el; };
      this.reset_ = key("reset", "refresh", "Start again"); this.go = key("go", "play", ""); this.mark = key("lap", "flag", "Lap");
      this.go.removeAttribute("aria-label");
      this.goText = doc.createElement("span");
      this.go.append(this.goText);
      keys.append(this.reset_, this.go, this.mark);
      this.list = this.part("ol", "laps");
      this.append(this.dialBox, keys, this.list);
      this._base = this._base || 0;
      this.dial(0, true);
      this.go.addEventListener("click", () => { if (this.running) this.pause(); else this.start(); this.say(); });
      this.reset_.addEventListener("click", () => { this.reset(); this.say(); });
      this.mark.addEventListener("click", () => this.lap());
      // The phone holds timers back while the app is out of sight; on its return the time is right at once.
      doc.addEventListener("visibilitychange", () => { if (!doc.hidden && this.isConnected) this.beat(); });
    }
    say() { this.tell("change", { running: this.running, elapsed: this.elapsed }); }
    /** Seconds since the start, without the pauses. */
    get elapsed() { const all = (this._base || 0) + (this._from ? (Date.now() - this._from) / 1000 : 0), most = this.num("seconds", 0); return most ? Math.min(most, all) : all; }
    set elapsed(value) { this._base = Math.max(0, +value || 0); if (this._from) this._from = Date.now(); if (this._ready) this.beat(); }
    get left() { return Math.max(0, this.num("seconds", 0) - this.elapsed); }
    start() { if (this.num("seconds", 0) && !this.left) this._base = 0; this.running = true; }
    pause() { this.running = false; }
    reset() { this._from = 0; this._base = 0; this._times = []; this.list.replaceChildren(); if (this.running) this.running = false; else this.beat(); }
    lap() {
      const total = this.elapsed, times = (this._times ||= []), lap = total - (times.at(-1) || 0);
      times.push(total);
      const item = doc.createElement("li"), cells = ["span", "span", "b"].map((tag) => doc.createElement(tag));
      cells[0].textContent = times.length; cells[1].textContent = this.words(total, true).join(""); cells[2].textContent = this.words(lap, true).join("");
      item.append(...cells);
      this.list.prepend(item);
      look.arrive(item);
      this.tell("lap", { lap, total, count: times.length });
    }
    /** 75.4 as ["1:15", ".4"]. */
    words(seconds, tenths) {
      const s = tenths ? Math.floor(seconds * 10 + 1e-6) / 10 : Math.ceil(seconds - 1e-6), whole = Math.floor(s + 1e-6), h = Math.floor(whole / 3600), m = Math.floor(whole / 60) % 60;
      return [`${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(whole % 60).padStart(2, "0")}`, tenths ? `.${Math.floor((s - whole) * 10 + 1e-6)}` : ""];
    }
    /** Shows the time now, and looks again when the next second or tenth is due. Nothing is asked for while it stands still. */
    beat() {
      clearTimeout(this._next);
      const most = this.num("seconds", 0), up = !most, now = this.elapsed, over = most > 0 && now >= most;
      const [main, rest] = this.words(up ? now : most - now, up);
      if (this._main !== main + rest) {
        this._main = main + rest;
        const small = doc.createElement("small");
        small.textContent = rest;
        this.time.replaceChildren(main, ...(rest ? [small] : []));
        this.time.style.setProperty("--_size", Math.min(25, 76 / (main.length * .56 + rest.length * .3)).toFixed(1));
      }
      this.dial(up ? (now % 60) / 60 : now / most, false, up);
      this.reset_.disabled = !now;
      if (over && this._from) {
        this._base = most; this._from = 0;
        this.running = false;
        this.flag("data-done", true);
        this.tell("done");
        return;
      }
      this.flag("data-done", over);
      if (this._from && this.isConnected) this._next = setTimeout(() => this.beat(), up ? 100 - now * 1000 % 100 : Math.max(20, (most - now) * 1000 % 1000 || 1000));
    }
    /** part is how much of the way is done, 0 to 1. */
    dial(part, first, up) {
      if (first) {
        const steps = [...Array.from({ length: 181 }, (_, i) => i / 180), .002], d = `M${steps.map((t) => look.ring(t).map((v) => v.toFixed(2)).join(" ")).join("L")}`;
        this.svg.setAttribute("viewBox", "0 0 200 200");
        this.svg.style.setProperty("--_band", look.band);
        this.svg.innerHTML = `<path data-part="way" d="${d}"/><path data-part="done" d="${d}" pathLength="1"/>`;
      }
      // A countdown empties, one second ahead so that it moves evenly; a stopwatch goes round once a minute.
      const most = this.num("seconds", 0), ahead = !up && this._from ? Math.min(1, part + 1 / most) : part;
      this.flag("data-moving", !!this._from && !up);
      this.svg.lastElementChild.style.setProperty("--_off", up ? 1 - part : -ahead);
    }
    draw(name) {
      const on = this.running, most = this.num("seconds", 0);
      if (name === "seconds" && !on) this._base = 0;
      if (on && !this._from) this._from = Date.now();
      if (!on && this._from) { this._base = this.elapsed; this._from = 0; }
      setIcon(this.go, on ? "pause" : "play", 2, true);
      this.goText.textContent = on ? "Pause" : this.elapsed && !(most && !this.left) ? "Go on" : "Start";
      this.mark.disabled = !on;
      this.note.textContent = this.label;
      this.setAttribute("aria-label", this.label || (most ? "Timer" : "Stopwatch"));
      this.beat();
    }
    disconnectedCallback() { clearTimeout(this._next); }
    connectedCallback() { if (this._ready) this.beat(); else super.connectedCallback(); }
  }
  reflect(SharedTimer, ["label", "seconds"], ["running", "laps"]);
  /* end timer */
  /* component */

  style("fan-timer", timerStyle + `
ui-timer>[data-ui="dial"]{--_dial:330px}
ui-timer path{fill:color-mix(in srgb,var(--fan-mid) 24%,var(--fan-page));transform-origin:100px 100px;transition:fill .3s,scale .4s var(--fan-ease)}
ui-timer path[data-on]{fill:var(--fan-pick)}
ui-timer path[data-now]{scale:1.05}
ui-timer[data-done] path{fill:var(--fan-good)}
ui-timer [data-ui="text"]{align-content:end;gap:0;padding-bottom:0}
ui-timer [data-ui="time"]{font-size:calc(var(--_size,25)*.68cqw)}
ui-timer [data-ui="note"]{font-size:max(15px,4.6cqw);max-width:52cqw}
ui-timer [data-ui="go"]{min-height:64px;padding-bottom:8px}
ui-timer>[data-ui="keys"]{margin-top:4px}`);

  class Timer extends SharedTimer {
    /** Each blade is a twelfth of the time; a stopwatch opens the fan once a minute. */
    dial(part, first, up) {
      if (first) {
        this.svg.setAttribute("viewBox", "0 0 200 104");
        this.svg.innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="${wedge([100, 100], 60, 94, i * 15 - 90, i * 15 - 75, 3)}"/>`).join("");
        if (!calm.matches && this.svg.animate) [...this.svg.children].forEach((blade, i) => blade.animate([{ transform: `rotate(${-i * 15}deg)` }, { transform: "none" }], { duration: 760, easing: EASE }));
      }
      const full = up ? Math.floor(part * 12 + 1e-6) + (this.elapsed ? 1 : 0) : Math.ceil((1 - part) * 12 - 1e-6);
      [...this.svg.children].forEach((blade, i) => { blade.toggleAttribute("data-on", i < full); blade.toggleAttribute("data-now", i === full - 1 && !!this._from); });
    }
  }
  define("ui-timer", Timer);
})();
