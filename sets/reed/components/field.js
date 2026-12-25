/* Banava UI, Reed set. <ui-field> 1.0.0. How to use it: spec/notes/field.md */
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
  /* icons */
  // Reed's icons: one even line with straight ends and sharp corners, like the bars. weight makes
  // the line of a chosen one heavier.
  const ICONS = {
    play: '<path d="M7.5 4.8v14.4L19 12z"/>',
    plus: '<path d="M12 4.5v15M4.5 12h15"/>',
    minus: '<path d="M4.5 12h15"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    today: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8M8 15h3"/>',
    list: '<path d="M9 6h11.5M9 12h11.5M9 18h11.5M3.5 6H5M3.5 12H5M3.5 18H5"/>',
    chart: '<path d="M3 20.5h18M6.5 16.5v-4M12 16.5V4.5M17.5 16.5V9"/>',
    settings: '<path d="M2.5 7.5h9M18.5 7.5h3M2.5 16.5h3M12.5 16.5h9"/><circle cx="15" cy="7.5" r="3.2"/><circle cx="9" cy="16.5" r="3.2"/>',
    clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 6.5V12l4 2.5"/>',
    bell: '<path d="M5.5 17v-7a6.5 6.5 0 0 1 13 0v7M3 17h18M9.5 20.8h5"/>',
    trash: '<path d="M3.5 6.5h17M9 6.5v-3h6v3M5.8 6.5l1 14h10.4l1-14M10 10.5v6M14 10.5v6"/>',
    edit: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM13.5 7l3.5 3.5"/>',
    music: '<path d="M9.5 17.5V5.5L20 3.5v12"/><circle cx="6.7" cy="17.5" r="2.8"/><circle cx="17.2" cy="15.5" r="2.8"/>',
    book: '<path d="M12 6.5C10 4.8 7 4.3 3 4.5v14c4-.2 7 .3 9 2 2-1.7 5-2.2 9-2v-14c-4-.2-7 .3-9 2zM12 6.5v14"/>',
    beat: '<path d="M9 3.5h6l4 17H5zM6.5 14.5h11M12 14.5L18.5 6"/>',
    eye: '<path d="M2.5 12C5 7.8 8.2 5.8 12 5.8s7 2 9.5 6.2c-2.5 4.2-5.7 6.2-9.5 6.2S5 16.2 2.5 12z"/><circle cx="12" cy="12" r="2.9"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
    up: '<path d="M4.5 15.5L12 8l7.5 7.5"/>',
    down: '<path d="M4.5 8.5L12 16l7.5-7.5"/>',
    more: '<circle cx="5" cy="12" r="1.2" fill="#000"/><circle cx="12" cy="12" r="1.2" fill="#000"/><circle cx="19" cy="12" r="1.2" fill="#000"/>',
    menu: '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.5 15.5l5.5 5.5"/>',
    home: '<path d="M3.5 11L12 3.5l8.5 7.5M5.5 9.5v11h13v-11M12 20.5v-6"/>',
    user: '<circle cx="12" cy="8" r="4.3"/><path d="M4 20.5v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"/>',
    people: '<circle cx="9" cy="8" r="3.8"/><path d="M2 20.5V19a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1.5M16 4.5a3.8 3.8 0 0 1 0 7M18.5 14.5A5 5 0 0 1 22 19.2v1.3"/>',
    heart: '<path d="M12 20.3C6 16.3 3 12.8 3 9.2a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 3.6-3 7.1-9 11.1z"/>',
    star: '<path d="M12 3l2.7 6 6.3.700-4.7 4.3 1.3 6.3L12 17.2l-5.6 3.1L7.7 14 3 9.7 9.3 9z"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h14l-3.5 5 3.5 5h-14"/>',
    tag: '<path d="M3.5 3.5H12l8.5 8.5-8.5 8.5L3.5 12z"/><circle cx="8" cy="8" r="1.3"/>',
    folder: '<path d="M3 19.5V5h6.5l2 3H21v11.5zM3 11h18"/>',
    file: '<path d="M5.5 3.5H14L18.5 8v12.5h-13zM14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
    image: '<path d="M3 5h18v14.5H3zM3 16l5-4.5 4 3.5 4-4 5 4.5"/><circle cx="8.3" cy="8.8" r="1.3"/>',
    camera: '<path d="M3 7.5h4.5l1.7-3h5.6l1.7 3H21v12H3z"/><circle cx="12" cy="13" r="3.7"/>',
    mic: '<rect x="8.8" y="3" width="6.4" height="11.5" rx="3.2"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V21M8.5 21h7"/>',
    phone: '<path d="M8.7 3.5l2 5-2.5 1.8a12 12 0 0 0 5.5 5.5l1.8-2.5 5 2v3.2a2 2 0 0 1-2.2 2C10.5 19.8 4.2 13.5 3.5 5.7a2 2 0 0 1 2-2.2z"/>',
    mail: '<path d="M3 5.5h18v13.5H3zM3 6l9 7.5L21 6"/>',
    chat: '<path d="M4 4.5h16v12h-8.5L7 20.5v-4H4zM8 8.7h8M8 12.3h5"/>',
    send: '<path d="M21 3L3 10l7 4 4 7zM10 14L21 3"/>',
    share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M7.5 11.5H5v9h14v-9h-2.5"/>',
    download: '<path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5M4 16v4.5h16V16"/>',
    link: '<path d="M9.5 14.5l5-5M11 6.5l1.8-1.8a4.6 4.6 0 0 1 6.5 6.5L17.5 13M13 17.5l-1.8 1.8a4.6 4.6 0 0 1-6.5-6.5L6.5 11"/>',
    copy: '<path d="M8.5 8.5h12v12h-12zM15.5 5.5v-2h-12v12h2"/>',
    lock: '<path d="M4.5 10.5h15v10h-15zM8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.5M12 7.3v.4"/>',
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8L20 8.5M20 3.5v5h-5"/>',
    filter: '<path d="M3 6h18M6.5 12h11M10 18h4"/>',
    pin: '<path d="M12 21.5C7.5 16.7 5 13.2 5 10a7 7 0 0 1 14 0c0 3.2-2.5 6.7-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
    cart: '<path d="M2.5 4h3l2.3 11.5h10.7L21 7.5H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    money: '<path d="M2.5 6h19v12h-19zM6 12h.500M17.5 12h.500"/><circle cx="12" cy="12" r="2.8"/>',
    bolt: '<path d="M13.5 2.5L5 13.5h6.5l-1 8 8.5-11h-6.5z"/>',
    drop: '<path d="M12 3c4.3 4.7 6.5 8.2 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 11.2 7.7 7.7 12 3zM9 14.5a3 3 0 0 0 3 3"/>',
    fire: '<path d="M12 3c1 4 6.5 6 6.5 11.5a6.5 6.5 0 0 1-13 0c0-2.5 1.2-4.2 2.5-5.5.2 1.8 1 3 2.3 3.5C9.8 9 10.5 6 12 3z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.7M12 18.8v2.7M2.5 12h2.7M18.8 12h2.7M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>',
    stop: '<path d="M6 6h12v12H6z"/>',
    undo: '<path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 0 1 0 10H9.5"/>',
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
  /* more-field */
  // reveal: an eye that shows a password. format: phone numbers in groups, money with its separators, as somebody types.
  const revealStyle = `
ui-field>button[data-ui="reveal"]{appearance:none;border:0;padding:0;background:none;color:inherit;position:relative;box-sizing:border-box;display:grid;place-items:center;width:46px;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-field>[data-ui="reveal"]::before{content:"";width:24px;height:24px;${SIGN}}
ui-field>[data-ui="reveal"][aria-pressed="true"]::after{content:"";position:absolute;left:calc(50% - 14px);top:calc(50% - 1px);width:28px;height:2px;rotate:-45deg;background:currentColor;box-shadow:0 2px 0 ${look.well}}
${look.bare('ui-field>button[data-ui="reveal"]')}`;
  const drawReveal = (el) => {
    const input = el.input;
    if (!el.reveal || !input) { el._eye?.remove(); return; }
    if (!el._eye) {
      const eye = el._eye = el.part("button", "reveal", { "data-end": "", "aria-label": "Show password", "aria-pressed": "false" });
      setIcon(eye, "eye", 1.9);
      eye.addEventListener("pointerdown", (e) => e.preventDefault()); // The keyboard stays.
      eye.addEventListener("click", () => {
        const input = el.input, show = input.type === "password", at = input.selectionStart;
        input.type = show ? "text" : "password";
        eye.setAttribute("aria-pressed", show);
        if (doc.activeElement === input) input.setSelectionRange(at, at);
      });
    }
    if (el._eye.parentNode !== el) el.append(el._eye);
  };
  const signs = () => { const parts = new Intl.NumberFormat().formatToParts(-12345.6), get = (type, or) => parts.find((one) => one.type === type)?.value || or; return { group: get("group", ","), point: get("decimal", ".") }; };
  const TWO = /^(2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58])/;
  const formats = {
    phone(text) {
      const plus = text.trim().startsWith("+"), all = text.replace(/\D/g, "").slice(0, 15);
      if (!plus) return /-(US|CA)$/.test(navigator.language) && all.length <= 10 ? all.length < 4 ? all : all.length < 7 ? `(${all.slice(0, 3)}) ${all.slice(3)}` : `(${all.slice(0, 3)}) ${all.slice(3, 6)}-${all.slice(6)}` : all.replace(/(\d{3})(?=\d)/g, "$1 ");
      const code = /^[17]/.test(all) ? 1 : TWO.test(all) ? 2 : 3;
      return `+${all.slice(0, code)}${all.length > code ? ` ${all.slice(code).replace(/(\d{3})(?=\d)/g, "$1 ")}` : ""}`;
    },
    money(text) {
      const { group, point } = signs(), minus = /^\s*-/.test(text) ? "-" : "", at = text.indexOf(point), whole = (at < 0 ? text : text.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15), part = at < 0 ? "" : point + text.slice(at + 1).replace(/\D/g, "").slice(0, 2);
      return minus + (whole || (part ? "0" : "")).replace(/\B(?=(\d{3})+$)/g, group) + part;
    },
  };
  /** The number in a text as formatted above, or NaN. */
  const numberIn = (text) => { const { point } = signs(), clean = text.replace(new RegExp(`[^\\d\\-\\${point}]`, "g"), "").replace(point, "."); return /\d/.test(clean) ? parseFloat(clean) : NaN; };
  /** Writes the field's text anew and leaves the caret where it was among the digits. */
  const reformat = (el, real) => {
    const input = el.input, make = formats[el.format];
    if (!make || !input || input.localName !== "input") return;
    if (!input.inputMode) input.inputMode = el.format === "phone" ? "tel" : "decimal";
    const was = real ?? input.value, now = make(was);
    if (now === input.value) return;
    const caret = input.selectionStart ?? was.length, before = was.slice(0, caret).replace(/[^\d+\-.,]/g, "").replace(new RegExp(`\\${signs().group}`, "g"), "").length;
    input.value = now;
    if (doc.activeElement !== input) return;
    let at = 0, seen = 0;
    const own = el.format === "money" ? signs().group : " ()-";
    while (at < now.length && seen < before) { if (!own.includes(now[at])) seen++; at++; }
    try { input.setSelectionRange(at, at); } catch { /* not a kind with a caret */ }
  };
  /** A text or number set by code, as the format shows it. A number is written as code writes it: 1234.5 */
  const formatted = (format, value) => { const text = String(value ?? ""); return format === "money" && /^-?\d+(\.\d+)?$/.test(text) ? formats.money(text.replace(".", signs().point)) : format === "phone" ? formats.phone(text) : text; };
  /* end more-field */
  /* component */

  style("reed-field", `
ui-field{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;box-sizing:border-box;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-field>[data-ui="box"]{grid-area:1/1/2/4;pointer-events:none}
${look.box('ui-field>[data-ui="box"]','ui-field:focus-within>[data-ui="box"]','ui-field[error]:not([error=""])>[data-ui="box"]')}
ui-field>[data-ui="icon"]{grid-area:1/1;z-index:1;align-self:start;width:24px;height:24px;margin:19px 0 0 16px;background:var(--ui-ink-2);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-field:not([icon])>[data-ui="icon"]{display:none}
ui-field>input,ui-field>textarea{all:unset;grid-area:1/2;z-index:1;box-sizing:border-box;width:100%;min-width:0;height:64px;padding:25px 16px 13px;color:var(--ui-ink);caret-color:var(--reed-ac);font:500 max(16px,calc(var(--ui-text)*1.0625))/1.35 var(--ui-font);text-align:start;overflow:hidden;text-overflow:ellipsis}
ui-field[icon]>input,ui-field[icon]>textarea{padding-left:12px}
ui-field>textarea{height:auto;min-height:108px;padding-top:31px;padding-bottom:17px;field-sizing:content;white-space:pre-wrap;overflow-wrap:break-word;overflow:auto}
ui-field>input::placeholder,ui-field>textarea::placeholder{color:var(--ui-ink-2);opacity:0}
ui-field>input:focus::placeholder,ui-field>textarea:focus::placeholder{opacity:1}
ui-field>label{grid-area:1/2;z-index:2;align-self:start;margin:19px 16px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink-2);font:400 calc(var(--ui-text)*1.0625)/1.3 var(--ui-font);pointer-events:none;transform-origin:0 0;transition:transform .2s var(--reed-ease)}
ui-field[icon]>label{margin-left:12px}
ui-field:focus-within>label,ui-field[data-full]>label{transform:translateY(-12px) scale(.8236)}
ui-field:focus-within>label{color:var(--reed-ac)}
ui-field>[data-end]{grid-area:1/3;z-index:2;align-self:start;margin:8px 9px 0 0}
ui-field>[data-ui="help"]{grid-column:1/4;margin:8px 0 0;color:var(--ui-ink-2);font-size:calc(var(--ui-text)*.9375)}
ui-field>[data-ui="help"]:empty{display:none}
ui-field[error]:not([error=""])>[data-ui="help"]{color:var(--ui-bad);font-weight:600}
ui-field[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-field>input:disabled,ui-field>textarea:disabled{opacity:.42}
ui-field>input[type="number"]{appearance:textfield;-moz-appearance:textfield}
ui-field>input::-webkit-inner-spin-button{display:none}
${revealStyle}
@media (prefers-reduced-motion:reduce){ui-field>label{transition:none}}`);

  let count = 0;
  class Field extends UI {
    static needs = "input,textarea";
    static observedAttributes = ["label", "hint", "error", "icon", "reveal", "format"];
    get input() { return this.querySelector(":scope>input,:scope>textarea"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.tile = this.part("span", "icon", { "aria-hidden": "true" });
      this.labelText = this.part("label", "label");
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box, this.tile);
      this.append(this.labelText, this.help);
      this.wire();
      // Before the app hears of it, so it reads the text as it stands.
      this.addEventListener("input", () => reformat(this), true);
      for (const type of ["input", "change", "focusin", "focusout"]) this.addEventListener(type, () => this.fill());
    }
    mended() { this.wire(); }
    /** The number in a field with format="money". */
    get number() { return numberIn(this.input?.value || ""); }
    set number(value) { this.input.value = value === null || Number.isNaN(+value) ? "" : String(+value); }
    /** Ties the label and hint to the app's input, once for each input it is given. */
    wire() {
      const input = this.input;
      if (input === this._wired) return;
      this._wired = input;
      if (input) {
        if (!input.id || input.id.startsWith("ui-field-")) input.id = `ui-field-${++count}`; // A copy gets its own.
        this.labelText.htmlFor = input.id;
        this.help.id = `${input.id}-help`;
        input.setAttribute("aria-describedby", this.help.id);
      }
      // form.reset() and input.value = "" send no event, so look again when they could have happened.
      input?.form?.addEventListener("reset", () => setTimeout(() => this.fill()));
      if (input) {
        const real = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value");
        Object.defineProperty(input, "value", { configurable: true, get() { return real.get.call(this); }, set: (text) => { real.set.call(input, formatted(this.format, text)); this.fill(); } });
      }
    }
    fill() {
      const input = this.input;
      if (!input) return;
      this.toggleAttribute("data-full", !!input.value || /^(date|time|datetime-local|month|week|color)$/.test(input.type));
      if (input.localName === "textarea" && !CSS.supports("field-sizing", "content")) { input.style.height = "auto"; input.style.height = `${input.scrollHeight}px`; }
    }
    draw(name) {
      this.labelText.textContent = this.label;
      setIcon(this.tile, this.icon);
      const wrong = this.error;
      setIcon(this.help, wrong && "warn", 2.2);
      this.help.textContent = wrong || this.hint;
      this.input?.setAttribute("aria-invalid", !!wrong);
      if (name === "error" && wrong && !calm.matches && this.animate) this.help.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 260, easing: EASE });
      drawReveal(this);
      if (name === undefined || name === "format") reformat(this);
      this.fill();
    }
  }
  reflect(Field, ["label", "hint", "error", "icon", "format"], ["reveal"]);
  define("ui-field", Field);
})();
