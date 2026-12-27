/* Banava UI, Reed set. <ui-date> 1.0.0. How to use it: spec/notes/date.md */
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
  /* icons: today clock left right close warn */
  // Reed's icons: one even line with straight ends and sharp corners, like the bars. weight makes
  // the line of a chosen one heavier.
  const ICONS = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    today: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8M8 15h3"/>',
    clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 6.5V12l4 2.5"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="square" stroke-linejoin="miter">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight) => name ? el.style.setProperty("--_icon", icon(name, weight)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* over */
  // Brings something over the page and takes it away again: a field of bars grows, closes up into a panel, and its
  // words follow. from() is where the bars start, in pixels from the left; down() is true for one that hangs from above.
  const over = (el, { from, down, time = 340, dismiss, slide }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (a, b) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [a, b] }, { duration: 180, easing: "ease-out", fill: b ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
    };
    return {
      get shown() { return !!end; },
      show() {
        if (end) return;
        gone?.();
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = layer(el, dismiss);
        el.scrollTop = 0;
        if (!calm.matches) { go(rise(el, { from: from?.(), down: down?.(), time }), { duration: time }); follow(el.children); }
        shade(0, 1);
        el.focus({ preventScroll: true });
      },
      hide(why, at) {
        if (!end) return;
        end(why === "back");
        end = null;
        const done = gone = () => {
          if (gone !== done) return;
          gone = null;
          el.style.transform = "";
          try { el.hidePopover?.(); } catch { /* already hidden */ }
          el.toggleAttribute("data-shown", false);
          dim?.cancel();
        };
        // One pulled away by a finger goes on the way it was going; any other falls back into bars.
        const leaving = calm.matches ? null : at ? go([{ transform: at }, { transform: slide?.() || at }], { duration: 170, easing: "cubic-bezier(.3,0,.8,.6)", fill: "forwards" }) : go(rise(el, { from: from?.(), down: down?.(), out: true, time: 200 }), { duration: 200, fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(at) { go([{ transform: at }, { transform: "none" }], { duration: 320, easing: EASE }); },
      hold() { move?.cancel(); },
    };
  };
  /* end over */
  /* panel */
  // A panel that comes up from the bottom as a field of bars. A row of ticks is its upper edge, and the swell in
  // the middle of it is what you pull it by.
  style("reed-panel", `
[data-reed-panel]:not(#_){--reed-under:var(--ui-raised);display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 28px);max-height:calc(100dvh - var(--safe-top,0px) - 28px);margin:0 auto;box-sizing:border-box;border:0;border-bottom:var(--safe-bottom,env(safe-area-inset-bottom,0px)) solid var(--ui-raised);border-radius:0;padding:0 20px 22px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:0 60px 0 var(--ui-raised);outline:0}
[data-reed-panel]:not(#_)[data-shown]{display:block}
${veil("[data-reed-panel]:not(#_)","rgb(8 9 6/.66)")}
[data-ui="reed-head"]:not(#_){position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:12px;margin:0 -20px 18px;padding:28px 20px 6px;background:var(--ui-raised);touch-action:none;cursor:grab}
[data-ui="reed-head"]:not(#_)::before{content:"";position:absolute;top:0;left:0;right:0;height:15px;background:${bars("var(--reed-ac)", "3.5px")};scale:1 -1;${swell(108, "4px")}}
[data-ui="reed-title"]:not(#_){flex:1;min-width:0;margin:0;font:720 24px/1.2 ${big};letter-spacing:-.022em;color:var(--ui-ink);overflow-wrap:break-word}
[data-ui="reed-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;background:var(--reed-soft);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .2s}
[data-ui="reed-close"]:not(#_)::before{content:"";width:22px;height:22px;background:var(--ui-ink);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="reed-close"]:not(#_):active{background:color-mix(in srgb,var(--ui-ink) 22%,transparent)}
[data-ui="reed-close"]:not(#_):focus-visible{outline:3px solid var(--reed-ac);outline-offset:2px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "reed-head");
    const title = make("h2", "reed-title");
    const close = make("button", "reed-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close");
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-reed-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { from: () => pressed.x === null ? undefined : pressed.x - el.offsetLeft, slide: () => `translateY(${el.offsetHeight + 40}px)`, dismiss });
    let from = null, last = 0, time = 0, speed = 0, pull = 0;
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.button) return;
      from = { y: e.clientY, id: e.pointerId };
      last = e.clientY; time = e.timeStamp; speed = 0;
      head.setPointerCapture?.(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      speed = (e.clientY - last) / Math.max(1, e.timeStamp - time);
      last = e.clientY; time = e.timeStamp;
      const y = e.clientY - from.y;
      pull = y > 0 ? y : y / 8;
      motion.hold();
      el.style.transform = `translateY(${pull}px)`;
    });
    const up = (e) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      el.style.transform = "";
      if (e.type === "pointerup" && (speed > .5 || pull > el.offsetHeight * .35)) return dismiss("drag");
      if (pull) motion.settle(`translateY(${pull}px)`);
      pull = 0;
    };
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    return {
      get shown() { return motion.shown; },
      name(text) { title.textContent = text; el.setAttribute("aria-label", text || "Panel"); },
      show() { motion.show(); },
      hide(why) { const at = pull; pull = 0; motion.hide(why, at ? `translateY(${at}px)` : ""); },
    };
  };
  /* end panel */
  /* month */
  // A month of days. The chosen day is a solid block that rises as bars; today stands on ticks.
  style("reed-month", `
[data-reed-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:500 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-reed-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:6px;margin:0 0 8px}
[data-reed-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:700 21px/1.2 ${big};letter-spacing:-.018em}
[data-reed-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;background:var(--reed-soft);cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-reed-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-reed-month]:not(#_):not(#_) [data-ui="month-turn"]:active{background:color-mix(in srgb,var(--ui-ink) 22%,transparent)}
[data-reed-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-reed-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible{outline:3px solid var(--reed-ac);outline-offset:2px}
[data-reed-month]:not(#_):not(#_) [data-ui="month-week"],[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-reed-month]:not(#_):not(#_) [data-ui="month-week"]{background:${ticks()};padding-bottom:4px;margin-bottom:6px}
[data-reed-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0;text-align:center;color:var(--ui-ink-2);font-size:14px;font-weight:500}
[data-reed-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]{grid-auto-rows:46px}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;isolation:isolate;display:grid;place-items:center;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--ui-ink-3)}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.35;pointer-events:none}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:760}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";z-index:-1;box-sizing:border-box;inset:2px calc(50% - 21px)}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"])::before{inset-inline:calc(50% - 19.5px);background:${ticks("var(--reed-ac)", "6px")}}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:4px;left:calc(50% - 7.5px);width:15px;height:6px;background:${bars("var(--reed-ac)")}}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button:active::before{background:var(--ui-fill)}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--ui-on-primary);font-weight:760}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]::before{background:var(--ui-primary)}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{bottom:6px;background:${bars("currentColor")}}
[data-reed-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:3px solid var(--reed-ac);outline-offset:1px}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days");
    box.toggleAttribute("data-reed-month", true);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(days); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = "";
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
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 46, tall = base + (plan.lines ? plan.lines * 9 + 5 : 0);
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
      dressMonth(days, isos, { range, plan, base, tall });
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const on = days.children[at];
      if (on && spot && spot !== value && !calm.matches && on.animate) on.animate([{ clipPath: "inset(90% 0 0)" }, { clipPath: "inset(0)" }], { duration: 260, easing: EASE, pseudoElement: "::before" });
      spot = value || "none";
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved) grow(days, { from: moved > 0 ? days.offsetWidth : 0, time: 300 });
    };
  };
  /* end month */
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

  style("reed-date", `
ui-date{position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-date>[data-ui="box"]{position:absolute;top:0;left:0;right:0;height:64px;pointer-events:none}
${look.box('ui-date>[data-ui="box"]','ui-date:active>[data-ui="box"]','ui-date[error]:not([error=""])>[data-ui="box"]')}
ui-date>[data-ui="label"]{position:absolute;top:8px;left:16px;right:50px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink-2);font-size:max(14px,calc(var(--ui-text)*.875));line-height:1.25;pointer-events:none}
ui-date>[data-ui="sign"]{position:absolute;top:19px;right:16px;width:24px;height:24px;background:var(--ui-ink);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}

ui-date>[data-ui="help"]{margin:8px 0 0;color:var(--ui-ink-2);font-size:calc(var(--ui-text)*.9375)}
ui-date>[data-ui="help"]:empty{display:none}
ui-date[error]:not([error=""])>[data-ui="help"]{color:var(--ui-bad);font-weight:600}
ui-date[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-date>input{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:64px;color:transparent!important;caret-color:transparent;font:400 max(16px,var(--ui-text))/1.35 var(--ui-font);-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-date>input::-webkit-calendar-picker-indicator,ui-date>input::-webkit-datetime-edit{opacity:0;pointer-events:none}
ui-date>input:focus-visible{outline:3px solid var(--reed-ac);outline-offset:2px}
ui-date>[data-ui="shown"]{position:absolute;top:26px;left:16px;right:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 max(16px,calc(var(--ui-text)*1.0625))/1.35 var(--ui-font);pointer-events:none}
ui-date>[data-ui="shown"][data-none]{color:var(--ui-ink-2)}
[data-reed-wheels]:not(#_):not(#_){all:unset;position:relative;display:flex;justify-content:center;gap:10px;height:176px;margin:10px 0 0;font:680 26px/44px ${big};font-variant-numeric:tabular-nums}
[data-reed-wheels]:not(#_):not(#_)::before{all:unset;content:"";position:absolute;inset:63px 0 56px;box-sizing:border-box;background:${ticks("var(--reed-ac)", "7px")},var(--reed-soft);pointer-events:none}
[data-reed-wheels]:not(#_):not(#_)>[data-ui="wheel"]{all:unset;position:relative;width:88px;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;padding:66px 0;text-align:center;-webkit-mask:linear-gradient(transparent,rgb(0 0 0/.55) 36%,#000 37% 63%,rgb(0 0 0/.55) 64%,transparent);mask:linear-gradient(transparent,rgb(0 0 0/.55) 36%,#000 37% 63%,rgb(0 0 0/.55) 64%,transparent)}
[data-reed-wheels]:not(#_):not(#_)>[data-ui="wheel"]::-webkit-scrollbar{display:none}
[data-reed-wheels]:not(#_):not(#_)>[data-ui="wheel"]>span{display:block;height:44px;scroll-snap-align:center;cursor:pointer}
[data-reed-wheels]:not(#_):not(#_)>[data-ui="wheel"]:focus-visible{outline:3px solid var(--reed-ac);outline-offset:-3px}
[data-reed-foot]:not(#_):not(#_){all:unset;display:grid;grid-template-columns:1fr 1.5fr;gap:12px;margin-top:22px}
[data-reed-foot]:not(#_):not(#_)>button{all:unset;--_face:color-mix(in srgb,var(--ui-ink) 13%,var(--ui-raised));--reed-press:1;position:relative;box-sizing:border-box;height:52px;background:${ends(4)};text-align:center;font:680 calc(var(--ui-text)*1.0625)/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
[data-reed-foot]:not(#_):not(#_)>button:last-child{--_face:var(--ui-primary);color:var(--ui-on-primary)}
[data-reed-foot]:not(#_):not(#_)>button:active{filter:brightness(1.1)}
[data-reed-foot]:not(#_):not(#_)>button:focus-visible{outline:3px solid var(--reed-ac);outline-offset:3px}
${rangeStyle}
ui-date>input~input{display:none}`);

  const two = (n) => String(n).padStart(2, "0");
  class DatePick extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error"];
    get input() { return this.querySelector(":scope>input"); }
    /** A second input makes it a range of days. */
    get last() { return this.querySelector(":scope>input~input"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.labelText = this.part("span", "label", { "aria-hidden": "true" });
      this.shown = this.part("span", "shown", { "aria-hidden": "true" });
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box);
      this.append(this.labelText, this.shown, this.sign, this.help);
      this.wire();
    }
    mended() { this.wire(); }
    /** The app's own <input> stays and holds the value. Read-only keeps the phone's picker away. */
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      this.kind = input.type === "time" ? "time" : /datetime/.test(input.type) ? "both" : "date";
      setIcon(this.sign, this.kind === "time" ? "clock" : "today");
      this.panel?.hide("app");
      this.sheet?.remove();
      this.sheet = this.panel = this.view = this.spin = null;
      input.readOnly = true;
      input.addEventListener("click", (e) => { e.preventDefault(); this.show(); });
      input.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); this.show(); } });
      for (const type of ["input", "change"]) input.addEventListener(type, () => this.draw());
      input.form?.addEventListener("reset", () => setTimeout(() => this.draw()));
      const real = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      for (const one of [input, this.last]) if (one) Object.defineProperty(one, "value", { configurable: true, get() { return real.get.call(this); }, set: (text) => { real.set.call(one, text); this.draw(); } });
    }
    show() {
      const input = this.input;
      if (input.disabled || this.panel?.shown) return;
      const now = new Date(Math.round(Date.now() / 3e5) * 3e5); // The nearest five minutes.
      const [day, time] = this.kind === "time" ? ["", input.value] : input.value.split("T");
      this.day = day || isoDay(now);
      this.month = this.day.slice(0, 7);
      this.span = this.last && { from: input.value, to: this.last.value };
      this.time = time?.slice(0, 5) || `${two(now.getHours())}:${two(now.getMinutes())}`;
      if (!this.sheet) this.make();
      doc.body.append(this.sheet);
      this.panel.name(this.label);
      this.view?.();
      this.clear.textContent = input.required ? "Cancel" : "Clear";
      this.panel.show();
      this.spin?.();
    }
    make() {
      const input = this.input;
      this.sheet = doc.createElement("div");
      const inside = doc.createElement("div");
      this.sheet.append(inside);
      if (this.kind !== "time") this.view = monthView(inside, () => ({ value: this.span ? "" : this.day, month: this.month, min: input.min, max: input.max, range: this.span }), (day) => { if (this.span) this.span = nextRange(this.span, day); this.day = day; this.month = day.slice(0, 7); this.view(); }, (month) => { this.month = month; this.view(); });
      if (this.kind !== "date") this.wheels(inside);
      const foot = this.part("div", "date-foot", { "data-reed-foot": "" });
      this.clear = this.part("button", "clear");
      const done = this.part("button", "done");
      done.textContent = "Done";
      this.clear.addEventListener("click", () => { if (!input.required) { this.keep(""); if (this.last) this.keep("", this.last); } this.panel.hide("button"); });
      done.addEventListener("click", () => {
        if (this.span?.from) { this.keep(this.span.from); this.keep(this.span.to || this.span.from, this.last); }
        else if (!this.span) this.keep({ date: this.day, time: this.time, both: `${this.day}T${this.time}` }[this.kind]);
        this.panel.hide("choice");
      });
      foot.append(this.clear, done);
      this.sheet.append(foot);
      this.panel = panel(this.sheet, (why) => this.panel.hide(why));
    }
    keep(value, input = this.input) {
      if (input.value === value) return;
      input.value = value;
      for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
    }
    wheels(host) {
      const half = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
      const step = Math.max(1, Math.round((parseFloat(this.input.step) || 300) / 60));
      const box = this.part("div", "wheels", { "data-reed-wheels": "" });
      const lists = [
        half ? ["Hour", Array.from({ length: 12 }, (_, i) => String(i || 12))] : ["Hour", Array.from({ length: 24 }, (_, i) => two(i))],
        ["Minute", Array.from({ length: Math.ceil(60 / step) }, (_, i) => two(i * step))],
      ];
      if (half) lists.push(["Half of the day", ["AM", "PM"]]);
      const wheels = lists.map(([name, items]) => {
        const wheel = this.part("div", "wheel", { role: "listbox", "aria-label": name, tabindex: 0 });
        items.forEach((text) => { const el = doc.createElement("span"); el.textContent = text; wheel.append(el); });
        wheel.addEventListener("click", (e) => { const i = [...wheel.children].indexOf(e.target); if (i >= 0) wheel.scrollTo({ top: i * 44, behavior: calm.matches ? "auto" : "smooth" }); });
        wheel.addEventListener("scroll", () => read(), { passive: true });
        wheel.addEventListener("keydown", (e) => { const by = { ArrowDown: 44, ArrowUp: -44 }[e.key]; if (by) { e.preventDefault(); wheel.scrollBy({ top: by }); } });
        box.append(wheel);
        return wheel;
      });
      const at = (i) => Math.min(wheels[i].children.length - 1, Math.max(0, Math.round(wheels[i].scrollTop / 44)));
      const read = () => {
        if (this._setting) return;
        const h = half ? at(0) + (at(2) ? 12 : 0) : at(0);
        this.time = `${two(h)}:${two(at(1) * step)}`;
      };
      this.spin = () => {
        this._setting = true;
        const [h, m] = this.time.split(":").map(Number);
        wheels[0].scrollTop = (half ? h % 12 : h) * 44;
        wheels[1].scrollTop = Math.round(m / step) * 44;
        if (half) wheels[2].scrollTop = h >= 12 ? 44 : 0;
        requestAnimationFrame(() => requestAnimationFrame(() => { this._setting = false; read(); }));
      };
      host.append(box);
    }
    draw() {
      const input = this.input;
      this.labelText.textContent = this.label;
      if (!input) return;
      input.setAttribute("aria-label", this.label);
      input.setAttribute("aria-invalid", !!this.error);
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn", 2.2);
      const text = input.value;
      let words = this.kind === "time" ? "Pick a time" : this.last ? "Pick two days" : "Pick a date";
      if (text) {
        const [day, time] = this.kind === "time" ? ["2000-01-01", text] : text.split("T");
        const at = readDay(day);
        if (time) at.setHours(...time.split(":").map(Number));
        const year = Math.abs(at - Date.now()) < 300 * 864e5 ? undefined : "numeric"; // Only when it could be mistaken.
        const say = (at, short) => new Intl.DateTimeFormat(undefined, { ...(this.kind !== "time" && { weekday: short ? undefined : "short", day: "numeric", month: "short", year }), ...(this.kind !== "date" && { hour: "numeric", minute: "2-digit" }) }).format(at), end = this.last && readDay(this.last.value);
        words = end && this.last.value !== text ? `${say(at, true)} to ${say(end, true)}` : say(at);
      }
      this.shown.textContent = words;
      this.shown.toggleAttribute("data-none", !text);
    }
  }
  reflect(DatePick, ["label", "hint", "error"]);
  define("ui-date", DatePick);
})();
