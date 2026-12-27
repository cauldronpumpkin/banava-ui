/* Banava UI, Reed set. <ui-timer> 1.0.0. How to use it: spec/notes/timer.md */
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
  // Reed is drawn with fine upright bars, one every 6 px. At rest they are a row of short ticks; what is chosen or
  // touched makes them rise, and a panel is a field of them that grows and closes up. Only CSS and short animations
  // that end by themselves: nothing runs while nothing moves.
  // --reed-ac is the app's main colour as a bar, a tick or a word: darker on a light page, lighter on a dark one.
  const clear = (limit) => `--reed-ac:oklab(from var(--ui-primary) ${limit} a b)`;
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const SPRING = "linear(0,.09 4%,.31 9%,.62 16%,.86 23%,1.01 31%,1.06 39%,1.065 46%,1.035 57%,1.007 70%,.998 82%,1)";
  style("reed", `
:where(:root){--reed-ease:cubic-bezier(.2,.9,.25,1);--reed-ac:var(--ui-primary);--reed-mid:var(--ui-ink-3);--reed-soft:color-mix(in srgb,var(--ui-ink) 9%,transparent)}
@supports (animation-timing-function:linear(0,1)){:where(:root){--reed-ease:${SPRING}}}
@supports (color:oklab(from red l a b)){:where(:root){${clear("min(l,.47)")}}${nights(clear("max(l,.78)"))}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@property --_p{syntax:"<number>";inherits:false;initial-value:.5}
@property --_k{syntax:"<number>";inherits:false;initial-value:0}
@property --reed-wide{syntax:"<length>";inherits:false;initial-value:3px}
@property --reed-press{syntax:"<number>";inherits:false;initial-value:0}
@keyframes reed-breathe{50%{opacity:.45}}
@keyframes reed-sweep{from{--_p:0}to{--_p:1}}`);
  const EASE = globalThis.CSS?.supports?.("animation-timing-function", "linear(0,1)") ? SPRING : "cubic-bezier(.2,.9,.25,1)";
  /** Titles and large figures: the theme's display font if it has one. */
  const big = "var(--ui-display,var(--ui-font))";
  const SOLID = (colour) => `linear-gradient(${colour} 0 0)`;
  /** A field of bars, as a background: 3 px wide unless you say, one every 6 px. */
  const bars = (colour, wide = "3px") => `repeating-linear-gradient(90deg,${colour} 0 ${wide},transparent 0 6px)`;
  /** A row of short ticks along the lower edge: the sign of something that can be chosen or written in. */
  const ticks = (colour = "var(--reed-mid)", high = "4px") => `${bars(colour)} 0 100%/100% ${high} no-repeat`;
  /** A solid face whose ends come apart into bars, n of them on each side, or only at the left. The colour lies in --_face. */
  const ends = (n = 4, colour = "var(--_face)", both = true) => {
    const at = (way) => {
      let stops = "";
      for (let i = 0; i < n; i++) { const w = 1.4 + (i + .5) / n * 4.2, a = i * 6 + (6 - w) / 2; stops += `,transparent 0 ${a.toFixed(1)}px,${colour} 0 ${(a + w).toFixed(1)}px`; }
      return `linear-gradient(${way}${stops},transparent 0) ${way === "90deg" ? 0 : "100%"} 0/${n * 6}px 100% no-repeat`;
    };
    return both ? `${at("90deg")},${at("270deg")},${SOLID(colour)} 50% 0/calc(100% - ${n * 12 - 1}px) 100% no-repeat` : `${at("90deg")},${SOLID(colour)} 100% 0/calc(100% - ${n * 6 - .5}px) 100% no-repeat`;
  };
  /** Where the bars rise: a swell as wide as `wide`, whose middle lies at --_p (0 to 1) of the row, over ticks of `low`. */
  const HILL = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0 100C24 100 26 0 50 0S76 100 100 100z'/%3E%3C/svg%3E")`;
  const swell = (wide, low = "4px") => ["-webkit-mask", "mask"].map((mask) => `${mask}:${HILL} calc(var(--_p)*100% + (var(--_p) - .5)*${wide}px) 100%/${wide}px 100% no-repeat,${SOLID("#000")} 0 100%/100% ${low} no-repeat`).join(";");
  /** What is chosen fills up: the bars of its face rise, then close. As keyframes, in parts of the box. */
  const RISE = (() => {
    const N = 14, at = (high, wide) => `polygon(0% 101%,${Array.from({ length: N }, (_, i) => { const a = (i + .5 - wide / 2) / N * 100, b = (i + .5 + wide / 2) / N * 100, y = 101 - 102 * Math.max(0, Math.min(1, high(i / (N - 1))))
      ; return `${a.toFixed(1)}% 101%,${a.toFixed(1)}% ${y.toFixed(0)}%,${b.toFixed(1)}% ${y.toFixed(0)}%,${b.toFixed(1)}% 101%`; }).join(",")})`;
    const hill = (x) => 1 - (2 * x - 1) ** 2;
    return `@keyframes reed-rise{0%{clip-path:${at(() => .06, .5)}}40%{clip-path:${at((x) => .3 + .75 * hill(x), .62)}}75%{clip-path:${at(() => 1, .9)}}100%{clip-path:${at(() => 1, 1.06)}}}`;
  })();
  style("reed-rise", RISE);

  // ---- Bars that move one by one: a comb of them as a clip-path, worked out for a few moments of the movement.
  const settle = (t, w = 19, z = .8) => { if (t <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
  /** high(x) is how much of a bar shows, 0 to 1, from the foot (or from the top); gap(x) the room between two, 0 to 6. */
  const comb = (w, h, high, gap, down) => {
    const foot = down ? -2 : h + 60, points = [];
    for (let x = -6; x < w + 6; x += 6) {
      const g = gap(x + 3) / 2 - .4, up = Math.max(0, Math.min(1.02, high(x + 3))), y = (down ? up * (h + 60) : h + 60 - up * (h + 72)).toFixed(1), a = (x + g).toFixed(1), b = (x + 6 - g).toFixed(1);
      points.push(`${a}px ${foot}px,${a}px ${y}px,${b}px ${y}px,${b}px ${foot}px`);
    }
    return `polygon(${points.join(",")})`;
  };
  /** The moments of a comb between open and shut. from: where along the width it starts. */
  const rise = (el, { from, down = false, out = false, time = 340 } = {}) => {
    const w = el.offsetWidth, h = el.offsetHeight, mid = from ?? w / 2, far = Math.max(mid, w - mid, 1), steps = 12, frames = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * time / 1000, late = (x) => (Math.abs(x - mid) / far) ** 1.8 * (out ? .05 : .07), last = i === steps;
      if (out) frames.push(comb(w, h, (x) => last ? 0 : 1 - Math.min(1, Math.max(0, (t - late(x)) / (time / 1000 - .06))) ** 2, (x) => last ? 3 : Math.min(3, Math.max(0, t - late(x)) * 60), down));
      else frames.push(comb(w, h, (x) => last ? 1.02 : settle(t - late(x)), (x) => last ? 0 : Math.max(0, 3 - Math.max(0, t - late(x) - .02) * 42), down));
    }
    return frames.map((clipPath) => ({ clipPath }));
  };
  /** Something comes in as bars that close up; its words follow a moment later. */
  const grow = (el, options = {}) => {
    if (calm.matches || !el.animate || !el.offsetWidth) return null;
    const time = options.time || 340;
    return el.animate(rise(el, options), { duration: time, delay: options.delay || 0, fill: "backwards" });
  };
  const follow = (list, delay = 90) => { if (!calm.matches) [...list].slice(0, 9).forEach((el, i) => el.animate?.([{ opacity: 0, translate: "0 9px" }, { opacity: 1, translate: "0 0" }], { duration: 260, delay: delay + i * 22, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" })); };

  // A finger on a solid face: the bars under it dip, and a ring of dips runs outwards. --reed-press says what does it:
  // 1 for a solid face, 2 for something whose ticks rise where it is touched.
  const pressed = (window.__reed ||= { x: null });
  if (!pressed.on) {
    pressed.on = true;
    addEventListener("pointerdown", (e) => {
      pressed.x = e.clientX;
      for (let el = e.target, i = 0; el?.nodeType === 1 && i < 5; el = el.parentElement, i++) {
        const kind = +getComputedStyle(el).getPropertyValue("--reed-press");
        if (!kind) continue;
        const box = el.getBoundingClientRect(), x = e.clientX - box.left;
        if (kind === 2) { el.style.setProperty("--reed-x", `${x.toFixed(0)}px`); return; }
        if (calm.matches || !el.animate || !box.width) return;
        const w = el.offsetWidth, h = el.offsetHeight, deep = Math.min(9, h * .17), frames = [];
        for (let k = 0; k <= 16; k++) {
          const t = k / 16 * .46, dip = (at) => { const u = t - Math.abs(at - x) * .0011; return u <= 0 || k === 16 ? 0 : Math.max(0, Math.sin(u * 19)) * Math.exp(-u * 6.5 - Math.abs(at - x) / 170); };
          const top = [], foot = [];
          for (let at = -6; at < w + 6; at += 6) { const d = dip(at + 3), y = d * deep * 1.7, g = d * 1.5 - .4; top.push(`${(at + g).toFixed(1)}px ${(y - 1).toFixed(1)}px,${(at + 6 - g).toFixed(1)}px ${(y - 1).toFixed(1)}px`); foot.unshift(`${(at + 6 - g).toFixed(1)}px ${(h + 1 - y * .5).toFixed(1)}px,${(at + g).toFixed(1)}px ${(h + 1 - y * .5).toFixed(1)}px`); }
          frames.push({ clipPath: `polygon(${top.join(",")},${foot.join(",")})` });
        }
        el.animate(frames, { duration: 460 });
        return;
      }
    }, { capture: true, passive: true });
  }
  /** Only the swell, without the ticks beside it. */
  const hill = (wide) => ["-webkit-mask", "mask"].map((mask) => `${mask}:${HILL} calc(var(--_p)*100% + (var(--_p) - .5)*${wide}px) 100%/${wide}px 100% no-repeat`).join(";");
  /** Bars that rise along the lower edge where a finger is. */
  const touch = (s, on = `${s}:active`) => `${s}{--reed-press:2}${s}::after{content:"";position:absolute;inset:auto 0 0;height:15px;pointer-events:none;background:${bars("var(--reed-ac)", "3.5px")};${["-webkit-mask", "mask"].map((mask) => `${mask}:${HILL} calc(var(--reed-x,50%) - 80px) 100%/160px 100% no-repeat`).join(";")};scale:1 0;transform-origin:0 100%;transition:scale .4s var(--reed-ease)}${on}::after{scale:1 1;transition-duration:.14s}@media (prefers-reduced-motion:reduce){${s}::after{transition:none}}`;
  /* end motion */
  /* icons: play pause refresh flag */
  // Reed's icons: one even line with straight ends and sharp corners, like the bars. weight makes
  // the line of a chosen one heavier.
  const ICONS = {
    play: '<path d="M7.5 4.8v14.4L19 12z"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h14l-3.5 5 3.5 5h-14"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8L20 8.5M20 3.5v5h-5"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="square" stroke-linejoin="miter">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight) => name ? el.style.setProperty("--_icon", icon(name, weight)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  /** Rings are read as bars too: 60 of them around the middle. */
  const RAYS = ["-webkit-mask", "mask"].map((mask) => `${mask}:repeating-conic-gradient(from -1.8deg,#000 0 3.6deg,transparent 0 6deg)`).join(";");
  const look = {
    ac: "var(--reed-ac)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--reed-mid)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "color-mix(in srgb,var(--ui-ink) 13%,var(--ui-bg))", well: "var(--ui-raised)", page: "var(--ui-bg)", mid: "var(--reed-mid)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--reed-ease)", time: ".34s", round: "0px", small: "0px", strong: 720, plain: 450,
    title: (px) => `font:720 ${px}px/1.2 ${big};letter-spacing:-.018em`,
    figure: (px) => `font:720 ${px}px/1 ${big};letter-spacing:-.035em`,
    focus: "outline:3px solid var(--reed-ac);outline-offset:2px",
    /** Something to tap that can be chosen: it stands on short ticks, and they rise into a solid face. */
    key: (s, on) => `${s}{isolation:isolate;border-radius:0;background:${ticks()},var(--reed-soft);color:var(--ui-ink)}${s}::after{content:"";position:absolute;z-index:-1;inset:0;background:var(--ui-primary);clip-path:inset(100% 0 0)}${s}:active{background:${ticks("var(--reed-ac)", "10px")},var(--reed-soft)}${s}${on}{color:var(--ui-on-primary);font-weight:680}${s}${on}::after{clip-path:none;animation:reed-rise .3s linear}${s}:focus-visible{outline:3px solid var(--reed-ac);outline-offset:2px}@media (prefers-reduced-motion:reduce){${s}::after{animation:none!important}}`,
    /** The main thing to press: solid, with ends that come apart into bars. */
    solid: (s, n = 4) => `${s}{--_face:var(--ui-primary);--reed-press:1;border-radius:0;background:${n ? ends(n) : "var(--_face)"};color:var(--ui-on-primary);font-weight:680}${s}:active{filter:brightness(1.12)}${s}:focus-visible{outline:3px solid var(--reed-ac);outline-offset:3px}`,
    /** A small control beside other things. */
    knob: (s) => `${s}{border-radius:0;background:${ticks()},var(--reed-soft);color:var(--ui-ink)}${s}:active{background:${ticks("var(--reed-ac)", "10px")},var(--reed-soft)}${s}:focus-visible{outline:3px solid var(--reed-ac);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:0;color:inherit}${s}:active{background:var(--reed-soft)}${s}:focus-visible{outline:3px solid var(--reed-ac);outline-offset:-2px}`,
    /** The frame of something you write in: its ticks rise while you do. */
    box: (s, busy, wrong) => `${s}{border-radius:0;background:${bars("var(--_tone,var(--reed-mid))")} 0 100%/100% var(--_high,4px) no-repeat,color-mix(in srgb,var(--ui-ink) 6%,transparent);transition:background-size .3s var(--reed-ease)}${busy}{--_tone:var(--reed-ac);--_high:8px}${wrong}{--_tone:var(--ui-bad);--_high:8px}@media (prefers-reduced-motion:reduce){${s}{transition:none}}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{background:${bars("var(--reed-mid)")} 0 0/100% 4px no-repeat,var(--ui-surface)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:1.5px solid var(--reed-mid);border-radius:0;background:var(--ui-raised);color:var(--ui-ink)}`,
    /** Something new comes in: as bars that close up. */
    arrive: (el, time = 340, delay = 0) => grow(el, { time, delay, from: 0 }),
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 89 * Math.sin(t * 2 * Math.PI), 100 - 89 * Math.cos(t * 2 * Math.PI)], band: 13, thick: 21,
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

  style("reed-timer", timerStyle + `
ui-timer svg{${RAYS}}
ui-timer path[data-part="way"]{stroke:var(--reed-mid);stroke-width:7}`);

  class Timer extends SharedTimer {}
  define("ui-timer", Timer);
})();
