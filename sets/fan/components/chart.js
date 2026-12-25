/* Banava UI, Fan set. <ui-chart> 1.1.0. How to use it: spec/notes/chart.md */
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
  /* more-chart */
  // Several series in one chart, bars that stand on each other, and lines with their area filled.
  const manyChartStyle = `
ui-chart[data-several]>[data-ui="plot"],ui-chart[data-several]>[data-ui="labels"]{display:none}
ui-chart>[data-ui="many"]{position:relative;display:grid;gap:9px}
ui-chart [data-ui="many-plot"]{position:relative;display:grid;grid-template-columns:repeat(var(--_n),minmax(0,1fr));height:calc(var(--ui-chart-height,132px) + 20px);margin-bottom:var(--_bend,0px);border-bottom:var(--_floor,2px solid ${look.mid});isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="column"]{all:unset;position:relative;z-index:1;display:flex;align-items:flex-end;justify-content:center;gap:2px;box-sizing:border-box;min-width:0;padding:0 var(--_air,14%);translate:0 var(--_y,0px);cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="column"]::before{content:"";position:absolute;z-index:-1;inset:0 2px;border-radius:${look.small} ${look.small} 0 0}
ui-chart [data-ui="column"][aria-pressed="true"]::before{background:var(--_lit,${look.slot})}
ui-chart [data-ui="column"]:focus-visible{outline:3px solid ${look.ac};outline-offset:-2px;border-radius:${look.small}}
ui-chart [data-ui="column"]>i{flex:1 1 0;min-width:0;max-width:26px;height:calc(var(--_tall)*(100% - 20px));min-height:2px;border-radius:var(--_tip,3px) var(--_tip,3px) 0 0;background:var(--_paint,var(--_tone));transition:height .5s ${look.ease}}
ui-chart[type="stacked"] [data-ui="column"]{flex-direction:column-reverse;justify-content:flex-start;align-items:center}
ui-chart[type="stacked"] [data-ui="column"]>i{flex:none;width:100%;max-width:38px;border-radius:0}
ui-chart[type="stacked"] [data-ui="column"]>i[data-none]{display:none}
ui-chart[type="stacked"] [data-ui="column"]>i[data-top]{border-radius:var(--_tip,3px) var(--_tip,3px) 0 0}
ui-chart [data-ui="many-plot"]>svg{position:absolute;z-index:1;inset:20px 0 0;width:100%;height:calc(100% - 20px);overflow:visible;pointer-events:none}
ui-chart [data-ui="many-plot"]>svg>path{fill:none;opacity:1;stroke:var(--_tone);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
ui-chart [data-ui="many-plot"]>svg>path[data-part="under"]{fill:color-mix(in srgb,var(--_tone) var(--_fill,26%),transparent);stroke:none}
ui-chart [data-ui="many-plot"]>svg>path[data-at="1"]{stroke-dasharray:7 6}
ui-chart [data-ui="many-plot"]>svg>path[data-at="2"]{stroke-dasharray:1 7}
ui-chart [data-ui="many-dot"]{position:absolute;z-index:2;left:var(--_l);top:calc(20px + var(--_drop)*(100% - 20px));box-sizing:border-box;width:15px;height:15px;margin:-7.5px;border:3.5px solid var(--ui-bg);border-radius:${look.small === "3px" ? "0" : "50%"};background:var(--_tone);outline:2px solid var(--_tone);outline-offset:-1px;pointer-events:none;transition:left .26s ${look.ease},top .26s ${look.ease}}
ui-chart [data-ui="many-goal"]{position:absolute;z-index:0;left:0;right:0;bottom:calc(var(--_goal)*(100% - 20px));border-top:2px dashed ${look.mid};pointer-events:none}
ui-chart [data-ui="many-labels"]{display:grid;grid-template-columns:repeat(var(--_n),minmax(0,1fr));margin-top:-2px;color:${look.quiet};font-size:15px;line-height:20px;text-align:center}
ui-chart [data-ui="many-labels"]>span{translate:0 calc(var(--_y,0px) - var(--_bend,0px));white-space:nowrap}
ui-chart [data-ui="many-labels"]>[data-on]{color:var(--ui-ink);font-weight:${look.strong}}
ui-chart [data-ui="series"]{display:flex;flex-wrap:wrap;gap:7px 18px;margin-top:4px;font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.3}
ui-chart [data-ui="series"]>span{display:inline-flex;align-items:center;gap:8px}
ui-chart [data-ui="series"]>span::before{content:"";flex:none;width:13px;height:13px;border-radius:${look.small === "3px" ? "0" : "4px"};background:var(--_tone);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 45%,transparent)}
ui-chart [data-ui="series"] b{font-weight:${look.strong};font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="many"] *{transition:none!important}}`;
  /** values="1,2;3,4" as [[1, 2], [3, 4]] */
  const seriesIn = (el) => (el.getAttribute("values") || "").split(";").map((one) => one.split(",").map((v) => Number(v) || 0));
  /** Draws the chart if it is one of these; if not, takes its own drawing away and leaves it to the set. bend: how far the ends hang, in px. */
  const drawMany = (el, bend = 0) => {
    const rows = seriesIn(el), type = el.type, several = el.hasAttribute("values") && (rows.length > 1 || type === "area" || type === "stacked");
    el.toggleAttribute("data-several", several);
    if (!several) { el._many?.remove(); el._manyKey = ""; return false; }
    const n = Math.max(...rows.map((row) => row.length)), texts = (name) => (el.getAttribute(name) || "").split(",").map((one) => one.trim()), labels = texts("labels"), names = el.hasAttribute("names") ? texts("names") : labels, kinds = texts("series"), lines = type === "line" || type === "area", stacked = type === "stacked";
    const word = el.unit, tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word, goal = el.num("goal", 0), at = Math.min(Math.max(0, el.num("selected", n - 1)), n - 1);
    const sums = Array.from({ length: n }, (_, i) => rows.reduce((sum, row) => sum + Math.max(0, row[i] || 0), 0)), top = el.num("max", Math.max(goal, ...(stacked ? sums : rows.flat()), 0)) || 1;
    const tone = (i) => `color-mix(in oklab,${look.ac} ${Math.round(rows.length < 2 ? 100 : 100 - i * 46 / (rows.length - 1))}%,${look.page})`, x = (i) => (i + .5) / n * 100, hang = (i) => bend * (2 * x(i) / 100 - 1) ** 2;
    if (!el._many) {
      el._many = el.part("div", "many");
      el._many.addEventListener("click", (e) => { const column = e.target.closest('[data-ui="column"]'); if (column) el.choose(+column.dataset.at); });
      el._many.addEventListener("pointermove", (e) => {
        const plot = el._many.firstChild, box = plot.getBoundingClientRect();
        if (e.buttons && plot.contains(e.target)) el.choose(Math.min(el.count - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * el.count))));
      });
    }
    if (!el._many.isConnected) el.append(el._many);
    const many = el._many, key = `${n} ${rows.length} ${type}`, fresh = key !== el._manyKey;
    many.style.setProperty("--_n", n);
    many.style.setProperty("--_bend", `${bend}px`);
    if (fresh) {
      el._manyKey = key;
      const plot = el.part("div", "many-plot"), foot = el.part("div", "many-labels", { "aria-hidden": "true" }), legend = el.part("div", "series");
      plot.append(...Array.from({ length: n }, (_, i) => { const column = el.part("button", "column"); column.dataset.at = i; column.style.setProperty("--_y", `${hang(i)}px`); if (!lines) column.append(...rows.map((_, k) => { const bar = doc.createElement("i"); bar.style.setProperty("--_tone", tone(k)); bar.style.setProperty("--_tall", 0); return bar; })); return column; }), el.part("span", "many-goal", { "aria-hidden": "true" }));
      if (lines) {
        const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = rows.map((_, k) => `${type === "area" ? '<path data-part="under"/>' : ""}<path data-part="over" ${rows.length > 1 ? `data-at="${k}"` : ""}/>`).reverse().join("");
        plot.append(svg, ...rows.map((_, k) => { const dot = el.part("span", "many-dot", { "aria-hidden": "true" }); dot.style.setProperty("--_tone", tone(k)); return dot; }));
      }
      foot.append(...Array.from({ length: n }, (_, i) => { const label = doc.createElement("span"); label.style.setProperty("--_y", `${hang(i)}px`); return label; }));
      legend.append(...(rows.length > 1 ? rows.map((_, k) => { const one = doc.createElement("span"); one.style.setProperty("--_tone", tone(k)); one.append(doc.createElement("span"), doc.createElement("b")); return one; }) : []));
      many.replaceChildren(plot, ...(labels.some(Boolean) ? [foot] : []), ...(rows.length > 1 ? [legend] : []));
      if (!calm.matches) plot.getBoundingClientRect(); // Bars start flat, then grow.
    }
    const plot = many.firstChild, columns = [...plot.querySelectorAll('[data-ui="column"]')], goalLine = plot.querySelector('[data-ui="many-goal"]'), said = (v) => (v ?? 0).toLocaleString() + tight;
    columns.forEach((column, i) => {
      column.setAttribute("aria-pressed", i === at);
      column.setAttribute("aria-label", `${names[i] || i + 1}: ${rows.map((row, k) => `${kinds[k] || ""} ${said(row[i])}`.trim()).join(", ")} ${unit}`.trim());
      const last = rows.findLastIndex((row) => row[i] > 0);
      [...column.children].forEach((bar, k) => { const v = Math.max(0, rows[k][i] || 0); bar.style.setProperty("--_tall", v / top); bar.toggleAttribute("data-none", !v); bar.toggleAttribute("data-top", k === last); });
    });
    goalLine.style.display = goal ? "" : "none";
    goalLine.style.setProperty("--_goal", Math.min(1, goal / top));
    if (lines) {
      const f = (v) => v.toFixed(2), high = (plot.clientHeight || 152) - 20, paths = [...plot.querySelectorAll("path")].reverse(), dots = [...plot.querySelectorAll('[data-ui="many-dot"]')];
      rows.forEach((row, k) => {
        const m = row.length, y = (i) => 100 - Math.max(0, row[i]) / top * 100 + hang(i) / high * 100, all = row.map((_, i) => y(i)), slope = all.map((v, i) => { const a = v - all[i - 1], b = all[i + 1] - v; return i && i < m - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0; }), third = 100 / n / 3;
        let d = `M${f(x(0))} ${f(all[0])}`;
        for (let i = 1; i < m; i++) d += look.small === "3px" ? `L${f(x(i))} ${f(all[i])}` : `C${f(x(i - 1) + third)} ${f(all[i - 1] + slope[i - 1] / 3)} ${f(x(i) - third)} ${f(all[i] - slope[i] / 3)} ${f(x(i))} ${f(all[i])}`;
        const [over, under] = type === "area" ? paths.slice(k * 2, k * 2 + 2) : [paths[k]];
        for (const path of [over, under]) path?.style.setProperty("--_tone", tone(k));
        over.setAttribute("d", d);
        under?.setAttribute("d", `${d}L${f(x(m - 1))} ${f(100 + hang(m - 1) / high * 100)}${bend ? `Q50 ${f(100 - bend / high * 100 * (2 * x(0) / 100 - 1) ** 2)} ` : "L"}${f(x(0))} ${f(100 + hang(0) / high * 100)}Z`);
        dots[k].style.setProperty("--_l", `${x(at)}%`);
        dots[k].style.setProperty("--_drop", (all[at] ?? 100) / 100);
        dots[k].style.display = at < m ? "" : "none";
      });
      if (fresh && !calm.matches && plot.animate) plot.querySelector("svg").animate([{ clipPath: "inset(-20px 100% -20px 0)" }, { clipPath: "inset(-20px -10px -20px 0)" }], { duration: 620, easing: "ease-in-out" });
    }
    const foot = many.querySelector('[data-ui="many-labels"]'), legend = many.querySelector('[data-ui="series"]');
    if (foot) [...foot.children].forEach((label, i) => { label.textContent = labels[i] || ""; label.toggleAttribute("data-on", i === at); });
    if (legend) [...legend.children].forEach((one, k) => { one.firstChild.textContent = kinds[k] || `${k + 1}`; one.lastChild.textContent = said(rows[k][at]); });
    const value = stacked ? sums[at] : rows[0][at] ?? 0, day = doc.createElement("b"), label = doc.createElement("span");
    roll(el.number, value.toLocaleString() + tight, value >= (el._was ?? value));
    el._was = value;
    el.unitText.textContent = unit;
    day.textContent = names[at] || "";
    label.textContent = el.label;
    el.about.replaceChildren(day, label);
    el.setAttribute("aria-label", el.label || "Chart");
    return true;
  };
  /* end more-chart */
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
${manyChartStyle}
ui-chart>[data-ui="many"]{--_tip:0px;--_floor:0}
ui-chart [data-ui="column"]>i[data-top],ui-chart:not([type="stacked"]) [data-ui="column"]>i{clip-path:polygon(0 4px,25% 1px,50% 0,75% 1px,100% 4px,100% 100%,0 100%)}
ui-chart [data-ui="column"]::before{border-radius:0;clip-path:polygon(0 6px,25% 1.5px,50% 0,75% 1.5px,100% 6px,100% 100%,0 100%)}
ui-chart [data-ui="many-goal"]{border-color:var(--fan-line)}
@media (prefers-reduced-motion:reduce){ui-chart svg *{transition:none!important}}`);

  const list = (text) => (text || "").split(",").map((item) => item.trim());

  class Chart extends UI {
    static observedAttributes = ["type", "values", "labels", "names", "selected", "goal", "max", "unit", "label", "series"];
    get values() { const all = seriesIn(this); return !this.hasAttribute("values") ? [] : all.length > 1 ? all : all[0]; }
    set values(values) { this.setAttribute("values", Array.isArray(values[0]) ? values.map((row) => row.join(",")).join(";") : values.join(",")); }
    get count() { return this.hasAttribute("values") ? Math.max(...seriesIn(this).map((row) => row.length)) : 0; }
    get selected() { return Math.min(Math.max(0, this.num("selected", this.count - 1)), Math.max(0, this.count - 1)); }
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
      const all = seriesIn(this);
      this.tell("change", { selected: at, value: all.length > 1 ? all.map((row) => row[at]) : all[0][at] });
    }
    draw(name) {
      if (this.hasAttribute("values") && drawMany(this, 12)) {
        if (this.figure.parentNode !== this.head) this.head.prepend(this.figure);
        this.figure.style.fontSize = "60px";
        this.toggleAttribute("data-fan", false);
        this._wide = 0;
        return;
      }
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
  reflect(Chart, ["label", "unit", "type", "labels", "names", "goal", "max", "series"]);
  define("ui-chart", Chart);
})();
