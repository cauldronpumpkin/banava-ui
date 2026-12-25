/* Banava UI, Fan set. <ui-chart> 1.0.1. How to use it: spec/notes/chart.md */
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

  // The values are blades around their figure. The chosen one is dark and pushes out; at first they lie shut on the left
  // and the fan opens. The goal is a dotted curve.
  style("fan-chart", `
ui-chart{display:block;color:var(--ui-ink);font:600 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-chart>[data-ui="head"]{display:grid;gap:2px;margin-bottom:10px}
ui-chart>[data-ui="head"]>[data-ui="figure"]{order:2}
ui-chart [data-ui="about"]{display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:var(--ui-ink-2);font-size:var(--ui-text);font-weight:450;line-height:1.25}
ui-chart [data-ui="about"] b{color:var(--ui-ink);font-size:calc(var(--ui-text)*1.0625);font-weight:760}
ui-chart [data-ui="figure"]{display:flex;align-items:baseline;gap:8px;font:800 60px/1.02 var(--ui-font);letter-spacing:-.04em;white-space:nowrap}
ui-chart [data-ui="unit"]{font:500 calc(var(--ui-text)*1.0625)/1.1 var(--ui-font);letter-spacing:0;color:var(--ui-ink-2)}
ui-chart[data-fan] [data-ui="figure"]{position:absolute;z-index:1;bottom:2px;left:calc(50% - var(--_hub));width:calc(var(--_hub)*2);flex-direction:column;align-items:center;gap:1px;pointer-events:none}
ui-chart>[data-ui="plot"]{position:relative;touch-action:pan-y;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
ui-chart [data-ui="bar"]{all:unset;position:absolute;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="bar"]:focus-visible{outline:3px solid var(--fan-pick);outline-offset:-2px}
ui-chart [data-part="ground"]{fill:var(--fan-other)}
ui-chart [data-part="knot"]{fill:color-mix(in srgb,var(--fan-mid) 28%,var(--fan-page));transition:d .5s var(--fan-ease),fill .24s}
ui-chart [data-part="blade"]{fill:var(--fan-mid);transition:d .5s var(--fan-ease),fill .24s}
ui-chart [data-part="blade"][data-on],ui-chart [data-part="knot"][data-on]{fill:var(--fan-pick)}
ui-chart text{fill:var(--ui-ink);text-anchor:middle;transition:transform .5s var(--fan-ease)}
ui-chart [data-part="figure"][data-on]{font-weight:800;font-size:18px}
ui-chart [data-part="figure"][data-in]{fill:var(--fan-on-pick);font-size:21px}
ui-chart[data-fan] [data-part="figure"]:not([data-in]){paint-order:stroke;stroke:var(--fan-page);stroke-width:7px;stroke-linejoin:round}
ui-chart[data-fan] [data-part="name"]{font-weight:760}
ui-chart[data-fan] [data-part="name"][data-on]{fill:var(--fan-on-pick)}
ui-chart:not([data-fan]) [data-part="name"]{font-size:15px;fill:var(--ui-ink-2)}
ui-chart:not([data-fan]) [data-part="name"][data-on]{font-weight:800;fill:var(--ui-ink)}
ui-chart [data-part="goal"]{fill:none;stroke:var(--ui-ink);stroke-width:2.2;stroke-linecap:round}
ui-chart[data-fan] [data-ui="number"]{line-height:.78}
ui-chart [data-part="area"]{fill:color-mix(in srgb,var(--fan-mid) 26%,var(--fan-page));transition:d .5s var(--fan-ease)}
ui-chart [data-part="line"]{fill:none;stroke:var(--fan-pick);stroke-width:3.6;stroke-linejoin:round;transition:d .5s var(--fan-ease)}
ui-chart [data-part="stem"]{fill:none;stroke:var(--fan-pick);stroke-width:2;transition:d .5s var(--fan-ease)}
ui-chart [data-part="dot"]{fill:var(--fan-pick);stroke:var(--fan-page);stroke-width:3;transition:d .5s var(--fan-ease)}
@media (prefers-reduced-motion:reduce){ui-chart svg *{transition:none!important}}`);

  const list = (text) => (text || "").split(",").map((item) => item.trim());

  class Chart extends UI {
    static observedAttributes = ["type", "values", "labels", "names", "selected", "goal", "max", "unit", "label"];
    get values() { return this.hasAttribute("values") ? list(this.getAttribute("values")).map((v) => Number(v) || 0) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    get selected() { return Math.min(Math.max(0, this.num("selected", this.values.length - 1)), Math.max(0, this.values.length - 1)); }
    set selected(at) { this.setAttribute("selected", at); }
    build() {
      this.setAttribute("role", "group");
      this.head = this.part("div", "head");
      this.figure = this.part("span", "figure", { "aria-live": "polite" });
      this.number = this.part("span", "number");
      this.unitText = this.part("span", "unit");
      this.figure.append(this.number, this.unitText);
      this.about = this.part("span", "about");
      this.plot = this.part("div", "plot");
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("aria-hidden", "true");
      this.head.append(this.about);
      this.append(this.head, this.plot);
      this.plot.addEventListener("click", (e) => { const at = this.bars().findIndex((bar) => bar.contains(e.target)); this.choose(at < 0 || (e.detail && e.isTrusted) ? this.under(e, at) : at); });
      this.plot.addEventListener("pointermove", (e) => { if (e.buttons) this.choose(this.under(e, -1)); });
      if (globalThis.ResizeObserver) new ResizeObserver(() => { if (this.plot.clientWidth && this.plot.clientWidth !== this._wide) this.lay(); }).observe(this.plot);
    }
    bars() { return [...this.plot.querySelectorAll('[data-ui="bar"]')]; }
    /** Which blade lies under a finger, by its angle about the point where they all meet. */
    under(e, or) {
      const g = this._shape;
      if (!g) return or;
      const box = this.plot.getBoundingClientRect(), x = e.clientX - box.left - g.c[0], y = g.c[1] - (e.clientY - box.top);
      if (g.fan && Math.hypot(x, y) < g.hub * .8) return or;
      const at = Math.round((Math.atan2(x, Math.max(y, 0)) * 180 / Math.PI - g.mid(0)) / g.step);
      return at < 0 ? 0 : Math.min(at, this.values.length - 1);
    }
    choose(at) {
      if (at < 0 || at === this.selected) return;
      this.selected = at;
      this.tell("change", { selected: at, value: this.values[at] });
    }
    draw(name) {
      const values = this.values, at = this.selected;
      const labels = list(this.getAttribute("labels")), names = this.hasAttribute("names") ? list(this.getAttribute("names")) : labels;
      const word = this.getAttribute("unit") || "", tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word, goal = this.num("goal", 0);
      if (this.bars().length !== values.length) {
        this.plot.replaceChildren(this.svg, ...values.map(() => this.part("button", "bar")));
        this.svg.replaceChildren();
        this._fresh = true;
      }
      this.bars().forEach((bar, i) => {
        bar.setAttribute("aria-pressed", i === at);
        bar.setAttribute("aria-label", `${names[i] || i + 1}, ${values[i].toLocaleString()}${tight} ${unit}`.trim());
      });
      const value = values[at] ?? 0;
      roll(this.number, value.toLocaleString() + tight, value >= (this._was ?? value));
      this._was = value;
      this.unitText.textContent = unit;
      const day = doc.createElement("b"), label = doc.createElement("span"), words = this.getAttribute("label") || "";
      day.textContent = names[at] || "";
      // The goal stands there in words too, unless the app's own label says it.
      label.textContent = goal && !words.includes(goal.toLocaleString()) && !words.includes(goal) ? `${words ? `${words}, ` : ""}goal ${goal.toLocaleString()}${tight}` : words;
      this.about.replaceChildren(day, label);
      this.setAttribute("aria-label", words || "Chart");
      this.lay(name);
    }
    /** Three to nine values open as a half circle around the figure. More of them, long words or a line lie on a flatter curve. */
    lay(name) {
      const W = this.plot.clientWidth, values = this.values, n = values.length;
      if (!W || !n) return;
      const fresh = this._fresh || name === "type" || !this._wide;
      this._wide = W;
      const word = this.getAttribute("unit") || "", tight = /^[°%]$/.test(word) ? word : "", labels = list(this.getAttribute("labels"));
      const goal = this.num("goal", 0), at = this.selected, line = this.type === "line";
      const top = this.num("max", Math.max(goal, ...values, 0)) || 1, share = values.map((v) => Math.min(1, Math.max(0, v / top)));
      const texts = values.map((v) => v.toLocaleString() + tight), sizes = texts.map((text) => wide(text, 16));
      const room = parseFloat(getComputedStyle(this).getPropertyValue("--ui-chart-height")) || 0;
      const step = 180 / n, narrow = 2 * Math.tan(step * Math.PI / 360);
      const hub = Math.max(60, Math.min(104, W * .212));
      const fan = !line && n > 2 && n < 10 && texts.every((text) => text.length < 6) && labels.every((text) => wide(text, 16) < Math.min(40, (hub + 14) * narrow - 2));
      // A handle is as long as its name, which stands upright on blades that lie on their side.
      const knot = Math.max(25, ...labels.map((text) => wide(text, 16) + 6));
      const g = fan ? this.open(W, share, sizes, hub, step, narrow, room, knot, at) : this.flat(W, n, line, room, texts, labels);
      this._shape = g;
      this.toggleAttribute("data-fan", fan);
      if (this.figure.parentNode !== (fan ? this.plot : this.head)) (fan ? this.plot : this.head).prepend(this.figure);
      this.plot.style.height = `${g.high.toFixed(1)}px`;
      this.plot.style.setProperty("--_hub", `${g.hub.toFixed(1)}px`);
      const main = this.number.textContent, big = fan ? Math.min(g.hub * .68, fit(main, g.hub - 11, this.unitText.textContent ? 25 : 8)) : 60;
      this.figure.style.fontSize = `${big.toFixed(1)}px`;
      this.svg.setAttribute("viewBox", `0 0 ${W} ${g.high.toFixed(1)}`);
      this.paint(g, { values, share, texts, sizes, labels, goal, top, at, line, fresh });
      this.bars().forEach((bar, i) => {
        const [x, y] = onFan(g.c, g.touch(share[i]), g.mid(i)), w = fan ? 46 : Math.max(8, g.gapless), h = fan ? 46 : Math.max(46, g.long);
        Object.assign(bar.style, { left: `${(x - w / 2).toFixed(1)}px`, top: `${(y - h / 2).toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` });
      });
      this._fresh = false;
    }
    open(W, share, sizes, hub, step, narrow, room, knot, at) {
      const mid = (i) => -90 + step * (i + .5), side = (i) => Math.abs(Math.sin(mid(i) * Math.PI / 180)), up = (i) => Math.cos(mid(i) * Math.PI / 180);
      const base = hub + knot; // Where the values start: before that, each blade has a handle with its name on it.
      // Upright words reach further along a blade that lies on its side. The chosen blade is longer and its figure larger.
      const clear = (i, on) => (side(i) * sizes[i] / 2 + up(i) * 6.5) * (on ? 1.13 : 1) + (on ? 13 : 6);
      // A figure stands past the end of its blade, far enough out to be no wider than the blade is there.
      const past = (i, on = i === at) => Math.max(base + share[i] * long + clear(i, on), (up(i) * sizes[i] + side(i) * 15 + 3) / narrow);
      let long = room ? Math.max(44, room - base) : Math.min(150, W * .33);
      for (let i = 0; i < share.length; i++) if (side(i) > .05 && share[i] > .02) long = Math.min(long, ((W / 2 + 8 - sizes[i] * .56) / side(i) - side(i) * sizes[i] * .56 - up(i) * 7 - 13 - base) / share[i]);
      long = Math.max(34, long);
      const figure = (i) => past(i), tall = Math.max(base + 24, ...share.map((_, i) => past(i, true) * up(i) + 11), base + long * Math.max(...share) + 6);
      return { fan: true, c: [W / 2, tall], hub, base, long, half: 90, step, mid, figure, high: tall + 2, gap: 3.2, touch: () => base + 6, label: hub + knot / 2 + 1 };
    }
    flat(W, n, line, room, texts, labels) {
      const long = Math.max(60, room || 128), few = n < 9 && texts.every((text) => wide(text, 15) < W / n + 6), named = labels.some(Boolean);
      const R = W * 1.8, half = Math.asin((W / 2 - 1) / (R + long)) * 180 / Math.PI, head = few ? 26 : 10, c = [W / 2, head + long + R];
      const step = 2 * half / n, foot = named ? 30 : 8;
      // A line reaches from side to side; bars each have a step of their own.
      const edge = 16 / R * 180 / Math.PI, mid = (i) => line && n > 1 ? -half + edge + (2 * half - 2 * edge) * i / (n - 1) : -half + step * (i + .5);
      return { fan: false, c, hub: R, base: R, long, half, step: line && n > 1 ? mid(1) - mid(0) : step, mid, figure: (i, end) => end + 13, few, named, high: head + long + R - (R - foot) * Math.cos(half * Math.PI / 180) + 2, gap: n > 18 ? 1.2 : n > 8 ? 2.4 : 5, touch: () => R + long / 2, label: R - 19, gapless: W / n };
    }
    paint(g, { values, share, texts, sizes, labels, goal, top, at, line, fresh }) {
      const n = values.length, NS = "http://www.w3.org/2000/svg", end = (i) => g.base + Math.max(2.5, share[i] * g.long);
      const make = (tag, name) => { const el = doc.createElementNS(NS, tag); el.dataset.part = name; return el; };
      if (fresh || this._kind !== `${n} ${line} ${g.fan}`) {
        this._kind = `${n} ${line} ${g.fan}`;
        this._art = { ground: make("path", "ground"), knots: g.fan ? values.map(() => make("path", "knot")) : [], blades: values.map(() => make("path", "blade")), area: make("path", "area"), goal: make("path", "goal"), line: make("path", "line"), stem: make("path", "stem"), dot: make("path", "dot"), figures: values.map(() => make("text", "figure")), names: values.map(() => make("text", "name")) };
        this.svg.replaceChildren(...Object.values(this._art).flat());
      }
      const art = this._art, put = (el, r, a, text, on, down) => {
        const [x, y] = onFan(g.c, r, a);
        el.style.transform = `translate(${x.toFixed(1)}px,${(y + down).toFixed(1)}px)`;
        el.textContent = text;
        el.toggleAttribute("data-on", on);
      };
      art.ground.setAttribute("d", g.fan ? "" : wedge(g.c, g.hub - (g.named ? 30 : 8), g.hub, -g.half, g.half));
      art.blades.forEach((el, i) => {
        const on = i === at, half = g.step / 2 + (on && g.fan ? .8 : 0);
        el.toggleAttribute("data-on", on);
        el.style.setProperty("--_i", i);
        el.style.transformOrigin = `${g.c[0]}px ${g.c[1]}px`;
        el.setAttribute("d", line ? "" : wedge(g.c, g.base + (g.fan && !on ? 2.5 : 0), end(i) + (on && g.fan ? 6 : 0), g.mid(i) - half, g.mid(i) + half, on && g.fan ? 1 : g.gap));
        art.knots[i]?.toggleAttribute("data-on", on);
        art.knots[i]?.setAttribute("d", wedge(g.c, g.hub, g.base + (on ? .6 : 0), g.mid(i) - half, g.mid(i) + half, on ? 1 : g.gap));
      });
      const inside = (i) => g.fan && i === at && share[i] * g.long > 62 && sizes[i] * 1.3 < (end(i) - 18) * (2 * Math.tan(g.step * Math.PI / 360));
      g.spots = [];
      art.figures.forEach((el, i) => {
        el.toggleAttribute("data-in", inside(i));
        
        const out = inside(i) ? end(i) - 13 : g.fan ? g.figure(i) : g.figure(i, end(i));
        g.spots[i] = onFan(g.c, out, g.mid(i));
        put(el, out, g.mid(i), !line && (g.fan || g.few) ? texts[i] : "", i === at, inside(i) ? 7 : 5.5);
      });
      // Names that would touch are left out in even steps; the chosen one always stands there.
      const each = g.fan ? 1 : Math.ceil(Math.max(1, ...labels.map((text) => wide(text, 15) + 7)) / g.gapless);
      const near = (i) => { if (g.fan) return g.mid(i); const most = g.half - (wide(labels[i] || "", 15.5) / 2 + 6) / g.label * 180 / Math.PI; return Math.max(-most, Math.min(most, g.mid(i))); };
      const place = (i) => [near(i), (wide(labels[i] || "", 15) + 8) / 2 / g.label * 180 / Math.PI], [mine, own] = place(at);
      let last = -99;
      art.names.forEach((el, i) => {
        const [turn, side] = place(i), show = g.fan || i === at || (i % each === 0 && Math.abs(turn - mine) >= own + side && turn - side >= last);
        if (show) last = turn + side;
        put(el, g.label, turn, show ? labels[i] || "" : "", i === at, 5.5);
      });
      // The goal is a row of dots. It goes behind the chosen blade and stops short of every figure.
      const reach = g.base + Math.min(1, goal / top) * g.long, by = 6.5 / reach * 180 / Math.PI, runs = [[]];
      const boxes = art.figures.flatMap((el, i) => el.textContent ? [[...g.spots[i], wide(el.textContent, inside(i) ? 21 : i === at ? 18 : 16) / 2 + 7, 14]] : []);
      if (line) boxes.push([...onFan(g.c, g.hub + share[at] * g.long, g.mid(at)), 18, 18]);
      const far = Math.round(g.half / by);
      if (goal) for (let k = -far; k <= far; k++) {
        const a = k * g.half / far, [x, y] = onFan(g.c, reach, a);
        const behind = g.fan && Math.abs(a - g.mid(at)) < g.step / 2 + by * .4 && end(at) + 10 > reach;
        if (behind || boxes.some(([left, top, w, h]) => Math.abs(x - left) < w && Math.abs(y - top) < h)) runs.push([]);
        else runs.at(-1).push(`M${x.toFixed(1)} ${y.toFixed(1)}h.01`);
      }
      // One or two dots by themselves say nothing.
      art.goal.setAttribute("d", runs.filter((run) => run.length > 2).flat().join(""));
      if (line) this.line(g, share, at, art);
      if (fresh && !calm.matches && art.goal.animate) {
        const last = g.fan ? -90 - g.step / 2 : 0;
        if (g.fan) [...art.blades, ...art.knots].forEach((el, k) => { const i = k % n; el.style.transformOrigin = `${g.c[0]}px ${g.c[1]}px`; el.animate([{ transform: `rotate(${last - g.mid(i)}deg)` }, { transform: "none" }], { duration: 760, easing: EASE }); });
        else art.blades.forEach((el, i) => el.animate([{ transform: "scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, delay: Math.min(500, i * 26), easing: EASE, fill: "backwards" }));
        for (const el of [...art.figures, ...art.names, art.goal, art.stem, art.dot]) el.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 900 });
        if (line) for (const el of [art.line, art.area]) el.animate([{ clipPath: "inset(-10px 100% -10px 0)" }, { clipPath: "inset(-10px -10px -10px 0)" }], { duration: 760, easing: "cubic-bezier(.4,0,.2,1)" });
      }
    }
    /** A smooth line along the curve that never swings past a value, with a wedge that points at the chosen one. */
    line(g, share, at, art) {
      const n = share.length, slope = share.map((v, i) => { const a = v - share[i - 1], b = share[i + 1] - v; return i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0; });
      const spots = [];
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k++) {
        const t = k / 8, s = 1 - t;
        spots.push([g.mid(i) + t * g.step, (1 + 2 * t) * s * s * share[i] + t * s * s * slope[i] + t * t * (3 - 2 * t) * share[i + 1] - t * t * s * slope[i + 1]]);
      }
      spots.push([g.mid(n - 1), share[n - 1]]);
      const f = (r, a) => onFan(g.c, r, a).map((v) => v.toFixed(1)).join(" "), over = spots.map(([a, v]) => f(g.hub + v * g.long, a)).join("L");
      art.line.setAttribute("d", `M${over}`);
      art.area.setAttribute("d", `M${over}L${f(g.hub, g.mid(n - 1))}A${g.hub.toFixed(1)} ${g.hub.toFixed(1)} 0 0 0 ${f(g.hub, g.mid(0))}Z`);
      const a = g.mid(at), r = g.hub + share[at] * g.long, under = onFan(g.c, r - 24, a);
      art.stem.setAttribute("d", `M${f(g.hub, a)}L${f(r, a)}`);
      art.dot.setAttribute("d", wedge(under, 13, 34, a - 25, a + 25));
    }
  }
  reflect(Chart, ["label", "unit", "type", "labels", "names", "goal", "max"]);
  define("ui-chart", Chart);
})();
