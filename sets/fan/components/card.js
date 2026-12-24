/* Banava UI, Fan set. <ui-card> 1.0.1. How to use it: spec/notes/card.md */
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
  /* component */

  style("fan-card", `
ui-card{position:relative;display:block;box-sizing:border-box;padding:24px 18px 30px;color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font)}
ui-card:not([data-wide]){isolation:isolate}
ui-card::before,ui-card::after{content:"";position:absolute;z-index:-1;inset:var(--_ground,0);clip-path:${blade("", "14px")};background:var(--fan-page);pointer-events:none;transition:background .2s}
ui-card::after{background:var(--fan-line);clip-path:${brim("14px")}}
ui-card[data-wide]{padding:40px 0 22px}
ui-card[data-wide]::before{clip-path:${blade("", "22px", { flat: "foot" })}}
ui-card[data-wide]::after{clip-path:${brim("22px")}}
ui-card[flush]{padding:0 0 4px}
ui-card[flush]:not([data-wide]){clip-path:${blade("", "14px", { flat: "over" })};margin-bottom:14px}
ui-card[flush]:not([data-wide])::before,ui-card[flush]:not([data-wide])::after{bottom:-14px}
ui-card[flush][data-wide]{padding:0 0 22px}
ui-card[pressable]{padding-right:46px;-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:translate .3s var(--fan-ease)}
ui-card[pressable]::before{background:conic-gradient(from 238deg at 100% 50%,var(--fan-pick) 64deg,transparent 0) right 20px top calc(var(--_mid,50%) - 1px)/14px 18px no-repeat var(--fan-page)}
ui-card[pressable][data-wide]{padding-right:28px}
ui-card[pressable]:active{translate:0 3px;transition-duration:.08s}
ui-card[pressable]:focus-visible{outline:3px solid var(--fan-pick);outline-offset:3px}
@media (prefers-reduced-motion:reduce){ui-card[pressable],ui-card::before{transition:none}}`);

  // Where a card is as wide as its page, it is a band: its ground reaches both edges of the screen under a wide arch
  // and runs on until the next card's arch, which has the other tone. So an app gets the look of the set from
  // ordinary cards. A card in a grid, a carousel or a panel is a piece of a band.
  const RIM = 22, TILES = "ui-sheet,ui-dialog,ui-carousel,[data-fan-panel],dialog,[popover]";
  const APART = "script,style,template,ui-header,ui-tab-bar,ui-fab,ui-sheet,ui-dialog,ui-side-menu,ui-toast";
  const bedOf = (el) => el.closest("[data-screen]") || doc.body;
  const beds = new WeakMap(); // bed -> its size when it was last laid out
  const clear = /^(transparent|rgba\(0, 0, 0, 0\))$/;
  /** The boxes between a card and its screen have to be see-through and roomy, or the ground can't be seen there. */
  const open = (card, bed) => {
    if (card.closest(TILES)) return false;
    for (let el = card.parentElement; el && el !== bed; el = el.parentElement) {
      const look = getComputedStyle(el);
      if (!clear.test(look.backgroundColor) || look.overflowX !== "visible" || /absolute|fixed/.test(look.position)) return false;
    }
    return true;
  };
  /** Where something lies in the page, whatever turn it is in the middle of. */
  const place = (el) => {
    let left = 0, top = 0;
    for (let at = el; at; at = at.offsetParent) { left += at.offsetLeft; top += at.offsetTop; }
    return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
  };
  const lay = (bed) => {
    if (!bed.offsetWidth) return;
    const box = place(bed);
    const all = [...bed.querySelectorAll("ui-card")].filter((card) => card._ready && card.offsetWidth && bedOf(card) === bed);
    const at = new Map(all.map((card) => [card, place(card)]));
    const wide = all.filter((card) => { const r = at.get(card), left = r.left - box.left, right = box.right - r.right; return left > -1 && right > -1 && left < 33 && right < 33 && open(card, bed); });
    const deep = (i) => 1 + i % 2; // the two tones in turn
    const hold = bed.closest("ui-screens") || bed;
    const end = Math.max(place(hold).bottom - box.top, hold === bed || !bed.hasAttribute("data-leaving") ? innerHeight - bed.offsetTop - (hold === bed ? 0 : hold.offsetTop) : 0);
    all.forEach((card) => {
      const i = wide.indexOf(card), r = at.get(card), style = card.style;
      card.toggleAttribute("data-wide", i >= 0);
      if (i < 0) return ["--_ground", "--_mid", "--fan-l", "--fan-r"].forEach((name) => style.removeProperty(name));
      card.dataset.deep = deep(i);
      const next = wide[i + 1], foot = next ? at.get(next).top - r.bottom + RIM + 10 : end - (r.bottom - box.top);
      const left = r.left - box.left, right = box.right - r.right;
      style.setProperty("--_ground", `0 ${-right}px ${-Math.max(0, foot)}px ${-left}px`);
      style.setProperty("--_mid", `${card.offsetHeight / 2 + 2}px`);
      style.setProperty("--fan-l", `${left}px`); // Rows in it reach the edges too.
      style.setProperty("--fan-r", `${right}px`);
    });
    // What stands on a card's ground takes its tone from it.
    let on = 0;
    const walk = (node) => {
      for (const el of node.children) {
        if (wide.includes(el)) on = el.dataset.deep;
        else if (el.matches(APART) || el.dataset.ui) continue;
        else if (wide.some((card) => el.contains(card))) { el.removeAttribute("data-fan-on"); walk(el); }
        else if (on) el.setAttribute("data-fan-on", on); else el.removeAttribute("data-fan-on");
      }
    };
    walk(bed);
    for (const card of all) if (!wide.includes(card)) card.dataset.deep = [1, 2, 1][card.closest("[data-fan-on]")?.dataset.fanOn || 0]; // a tile stands out from its ground
    if (!wide.length || beds.get(bed)?.met) return;
    beds.set(bed, { ...beds.get(bed), met: true });
    // The first time, the bands come up one after the other. What they carry stays where it is and can be tapped.
    if (!calm.matches && !bed.closest("[data-moving]")) wide.slice(0, 4).forEach((card, i) => card.animate?.([{ transform: `translateY(${70 + i * 40}px)` }, { transform: "none" }], { duration: 640, delay: i * 80, easing: EASE, fill: "backwards", pseudoElement: "::before" }));
  };
  const size = (bed) => `${bed.offsetWidth} ${bed.offsetHeight} ${innerHeight}`;
  // Laying out can change a card's height, so the watch pauses for it and goes on in the next frame.
  const watch = globalThis.ResizeObserver && new ResizeObserver((list) => {
    for (const { target: bed } of list) {
      if (beds.get(bed)?.size === size(bed)) continue;
      watch.unobserve(bed);
      lay(bed);
      beds.set(bed, { ...beds.get(bed), size: size(bed) });
      requestAnimationFrame(() => { if (bed.isConnected) watch.observe(bed); });
    }
  });
  const asked = new Set();
  /** Once for all cards that come or go together, before the next picture. */
  const ask = (bed) => {
    if (!asked.size) queueMicrotask(() => { const some = [...asked]; asked.clear(); some.forEach((one) => { if (!one.isConnected) return; lay(one); beds.set(one, { ...beds.get(one), size: size(one) }); watch?.observe(one); }); });
    asked.add(bed);
  };
  const near = new MutationObserver((list) => list.forEach((change) => { if (change.target.isConnected) ask(bedOf(change.target)); }));

  class Card extends UI {
    static observedAttributes = ["pressable"];
    build() {
      this.addEventListener("keydown", (e) => {
        if (!this.pressable || e.target !== this || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        if (!e.repeat) this.click();
      });
    }
    connectedCallback() {
      super.connectedCallback();
      if (this._ready) this.join();
    }
    disconnectedCallback() { if (this._bed?.isConnected) ask(this._bed); }
    join() {
      this._bed = bedOf(this);
      ask(this._bed);
      near.observe(this.parentElement, { childList: true });
    }
    draw(name) {
      if (this.pressable) { this.setAttribute("role", "button"); this.tabIndex = 0; }
      else if (this.getAttribute("role") === "button") { this.removeAttribute("role"); this.removeAttribute("tabindex"); }
      if (!name) this.join();
    }
  }
  reflect(Card, [], ["flush", "pressable"]);
  define("ui-card", Card);
})();
