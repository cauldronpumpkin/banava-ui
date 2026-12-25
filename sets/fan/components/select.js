/* Banava UI, Fan set. <ui-select> 1.1.0. How to use it: spec/notes/select.md */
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
  /* icons: down check close warn */
  // Fan's icons: an even line with straight ends and pointed corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    check: '<path d="M5 12.8l4.6 4.6L19 7.6"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    down: '<path d="M5.5 9.2l6.5 6.5 6.5-6.5"/>',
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
  /* over */
  // Brings something over the page and takes it away again. away() is how it looks while it waits, as a keyframe.
  const over = (el, { away, rest = { transform: "none" }, time = 380, dismiss, inside }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 260, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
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
        go([away(), rest], { duration: time, easing: EASE });
        shade(0, 1);
        if (inside) follow(inside());
        el.focus({ preventScroll: true });
      },
      hide(why, from) {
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
        const leaving = go([from ? { transform: from } : rest, away()], { duration: 220, easing: "cubic-bezier(.5,0,.8,.5)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 300, easing: EASE }); },
      hold() { move?.cancel(); },
    };
  };
  /* end over */
  /* panel */
  // A panel that comes up from the bottom under a wide arch, like the next band of the page. What it holds unfolds a
  // moment later. The short curved line at the top shows that it can be pulled.
  style("fan-panel", `
[data-fan-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 34px);max-height:calc(100dvh - var(--safe-top,0px) - 34px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));padding:0 22px 24px;overflow:hidden auto;overscroll-behavior:contain;clip-path:${blade("", "38px", { flat: "foot" })};background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:0 80px 0 var(--ui-raised);outline:0}
[data-fan-panel]:not(#_)[data-shown]{display:block}
[data-fan-panel]:not(#_)::backdrop{background:var(--fan-veil)}
[data-ui="fan-head"]:not(#_){position:sticky;z-index:4;top:0;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;margin:0 -22px 14px;padding:34px 18px 8px;background:var(--ui-raised);touch-action:none;cursor:grab}
[data-ui="fan-head"]:not(#_)::before{content:"";position:absolute;inset:0;background:var(--ui-ink-3);clip-path:${brim("38px", "2.5px")};pointer-events:none}
[data-ui="fan-head"]:not(#_)::after{content:"";position:absolute;top:12px;left:calc(50% - 26px);width:52px;height:12px;background:var(--ui-ink-3);clip-path:${brim("4px", "5px")};pointer-events:none}
[data-ui="fan-title"]:not(#_){display:block;grid-column:2;min-width:0;margin:0;font:760 24px/1.2 var(--ui-font);letter-spacing:-.014em;text-align:center;color:inherit;overflow-wrap:break-word;text-wrap:balance}
[data-ui="fan-close"]:not(#_){all:unset;grid-column:3;position:relative;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;margin-top:6px;clip-path:${blade("7px", "5px")};background:var(--fan-pick);color:var(--fan-on-pick);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .3s var(--fan-ease)}
[data-ui="fan-close"]:not(#_)::before{content:"";width:20px;height:20px;margin-bottom:3px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="fan-close"]:not(#_):active{translate:0 3px;transition-duration:.08s}
[data-ui="fan-close"]:not(#_):focus-visible{outline:3px solid var(--fan-on-pick);outline-offset:-9px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "fan-head");
    const title = make("h2", "fan-title");
    const close = make("button", "fan-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 2.6);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-fan-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { away: () => ({ transform: `translateY(${el.offsetHeight + 50}px)` }), dismiss, inside: () => [...el.children].filter((one) => one !== head).flatMap((one) => (one.children.length > 1 && el.children.length < 4 ? [...one.children] : [one])) });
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
  /* more-select */
  // <select multiple>: several choices, ticked one by one. And a box to search in when the list is long.
  const severalStyle = `
ui-select>select[multiple] option,ui-select>select[multiple] optgroup{display:none}
ui-select>[data-ui="chosen"]{position:absolute;z-index:1;pointer-events:none;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-select>[data-ui="chosen"][data-none]{color:${look.quiet}}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::before{content:"";position:static;order:-1;flex:none;box-sizing:border-box;width:25px;height:25px;border:2px solid ${look.mid};border-radius:${look.small};background:none;clip-path:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button[aria-selected="true"]{color:var(--ui-ink);background:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button[aria-selected="true"]::before{border-color:${look.pick};background:linear-gradient(${look.onPick} 0 0) no-repeat center/0,${look.pick}}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::after{position:absolute;left:var(--_tick,5px);width:16px;height:16px;margin:0;color:${look.onPick};transition:none!important}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{position:relative}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>[data-ui="patch"]{display:none}
[data-ui="choices-find"]:not(#_){position:relative;z-index:1;display:block;margin:0 0 10px}
[data-ui="choices-find"]:not(#_)>input{all:unset;position:relative;z-index:1;box-sizing:border-box;width:100%;height:50px;padding:0 16px;color:var(--ui-ink);caret-color:${look.ac};font:${look.plain} max(16px,var(--ui-text))/1.35 var(--ui-font)}
[data-ui="choices-find"]:not(#_)>input::placeholder{color:${look.quiet};opacity:1}
[data-ui="choices-find"]:not(#_)>input::-webkit-search-cancel-button{display:none}
[data-ui="choices-find"]:not(#_)>i{position:absolute;z-index:-1;inset:0}
[data-ui="choices"]:not(#_):not(#_):not(#_)>[data-ui="nothing"]{padding:22px 16px;color:${look.quiet};text-align:center}
[data-ui="choices"]:not(#_):not(#_):not(#_)>[hidden]{display:none}
[data-ui="choices-done"]:not(#_){all:unset;position:sticky;z-index:3;bottom:0;box-sizing:border-box;display:grid;place-items:center;width:100%;min-height:54px;margin-top:18px;font-size:calc(var(--ui-text)*1.0625);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
${look.solid('[data-ui="choices-done"]:not(#_)')}
${look.box('[data-ui="choices-find"]:not(#_)>i', '[data-ui="choices-find"]:not(#_):focus-within>i', "[data-never]>i")}`;
  const plainWords = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  /** Dresses the list each time it opens. */
  const dressChoices = (el) => {
    const { select, list, sheet } = el, all = [...list.querySelectorAll(":scope>button")];
    list.toggleAttribute("data-several", select.multiple);
    if (select.multiple) list.setAttribute("aria-multiselectable", "true"); else list.removeAttribute("aria-multiselectable");
    if (select.multiple && !el._done) {
      el._done = el.part("button", "choices-done");
      el._done.textContent = "Done";
      el._done.addEventListener("click", () => el.hide("button"));
    }
    if (select.multiple) list.after(el._done); else el._done?.remove();
    if (all.length > 12 && !el._find) {
      const find = el._find = el.part("div", "choices-find"), input = doc.createElement("input"), none = el._nothing = el.part("p", "nothing");
      none.textContent = "Nothing found";
      input.type = "search";
      input.placeholder = "Search";
      input.setAttribute("aria-label", "Search");
      input.autocomplete = "off";
      find.append(doc.createElement("i"), input);
      input.addEventListener("input", () => {
        const word = plainWords(input.value.trim());
        let group = null, some = false;
        for (const one of el.list.children) {
          if (one.localName === "b") { group = one; one.hidden = true; continue; }
          if (one.localName !== "button") continue;
          one.hidden = !!word && !plainWords(one.textContent).includes(word);
          if (!one.hidden) { some = true; if (group) group.hidden = false; }
        }
        el.list.querySelectorAll(':scope>[data-ui="patch"]').forEach((one) => { one.hidden = !!word; });
        none.hidden = some;
        el.sheet.scrollTop = 0;
      });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el.list.querySelector(":scope>button:not([hidden],:disabled)")?.click(); } });
    }
    if (all.length > 12) { list.before(el._find); el._find.lastChild.value = ""; el._nothing.hidden = true; list.append(el._nothing); } else el._find?.remove();
    // Its height stays as the list gets shorter, so the box doesn't move from under the finger.
    sheet.style.minHeight = all.length > 12 ? "min(620px,calc(100dvh - var(--safe-top,0px) - 28px))" : "";
  };
  /** A tap in a list where several can be chosen. */
  const tickChoice = (el, item) => {
    const option = el.select.options[+item.dataset.at];
    option.selected = !option.selected;
    item.setAttribute("aria-selected", option.selected);
    for (const type of ["input", "change"]) el.select.dispatchEvent(new Event(type, { bubbles: true }));
  };
  /** The closed box of such a list says what is chosen. */
  const drawChosen = (el) => {
    const { select } = el;
    if (!select?.multiple) { el._chosen?.remove(); return; }
    // It lies on the select, so it is laid again once that shows, for instance on another tab, and when it changes size.
    if (el._over !== select) { el._over = select; el._fits?.disconnect(); (el._fits = new ResizeObserver(() => drawChosen(el))).observe(select); }
    el._chosen ||= el.part("span", "chosen", { "aria-hidden": "true" });
    if (el._chosen.parentNode !== el) el.append(el._chosen);
    const on = [...select.selectedOptions].map((one) => one.label);
    el._chosen.textContent = on.length ? on.join(", ") : "None";
    el._chosen.toggleAttribute("data-none", !on.length);
    const look = getComputedStyle(select);
    Object.assign(el._chosen.style, { left: `${select.offsetLeft}px`, top: `${select.offsetTop}px`, width: `${select.offsetWidth}px`, height: `${select.offsetHeight}px`, padding: look.padding, font: look.font, lineHeight: look.lineHeight });
  };
  /* end more-select */
  /* component */

  // In its list every line is a band, and the dark band moves to your choice.
  style("fan-select", `
ui-select{--_strip:24px;position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-select:not([label]),ui-select[label=""]{--_strip:0px}
ui-select>[data-ui="box"]{position:absolute;top:var(--_strip);left:0;right:0;height:58px;pointer-events:none;clip-path:${blade("", "10px")};background:var(--fan-line);transition:background .2s,translate .3s var(--fan-ease)}
ui-select>[data-ui="box"]::after{content:"";position:absolute;inset:2px;clip-path:${blade("", "10px")};background:var(--fan-well);transition:inset .2s}
ui-select:active>[data-ui="box"]{translate:0 2px;transition-duration:.08s}
ui-select>[data-ui="label"]{position:absolute;top:0;left:3px;right:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink-2);font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:640;line-height:20px;pointer-events:none}
ui-select>[data-ui="sign"]{position:absolute;top:calc(var(--_strip) + 17px);right:16px;width:23px;height:23px;background:var(--fan-pick);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat;transition:rotate .36s var(--fan-ease)}
ui-select:active>[data-ui="sign"]{rotate:-18deg;transition-duration:.08s}
@media (prefers-reduced-motion:reduce){ui-select>[data-ui]{transition:none!important}}
ui-select>[data-ui="help"]{margin:6px 3px 0;color:var(--ui-ink-2);font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-select>[data-ui="help"]:empty{display:none}
ui-select[error]:not([error=""])>[data-ui="box"]{background:var(--fan-bad)}
ui-select[error]:not([error=""])>[data-ui="box"]::after{inset:3px}
ui-select[error]:not([error=""])>[data-ui="help"]{color:var(--fan-bad);font-weight:680}
ui-select[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-select>select{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:calc(var(--_strip) + 58px);padding:var(--_strip) 50px 1px 17px;color:var(--ui-ink);font:520 max(16px,calc(var(--ui-text)*1.0625))/56px var(--ui-font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-select:has(>select:focus-visible)>[data-ui="box"]{background:var(--fan-pick)}
ui-select:has(>select:focus-visible)>[data-ui="box"]::after{inset:4px}
ui-select>select:disabled{opacity:.45}
ui-select>select option{color:#241a29;background:#fff}
[data-fan-choices]:not(#_):not(#_){all:unset;position:relative;isolation:isolate;display:grid;margin:0 -22px 18px}
[data-fan-choices]:not(#_):not(#_)>[data-ui="patch"]{position:absolute;z-index:-1;top:0;left:0;right:0;clip-path:${blade("", "18px")};background:var(--fan-pick);transition:translate .46s var(--fan-ease)}
[data-fan-choices]:not(#_):not(#_)>button{all:unset;position:relative;display:flex;align-items:center;gap:12px;box-sizing:border-box;min-height:58px;padding:21px 26px 3px;color:var(--ui-ink);font:540 calc(var(--ui-text)*1.0625)/1.3 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .2s}
[data-fan-choices]:not(#_):not(#_)>button::before{content:"";position:absolute;inset:0;background:var(--fan-line);clip-path:${brim("18px", "1.5px")};pointer-events:none}
[data-fan-choices]:not(#_):not(#_)>button>span{flex:1}
[data-fan-choices]:not(#_):not(#_)>button::after{content:"";flex:none;width:23px;height:23px;background:currentColor;opacity:0;transform:rotate(-70deg) scale(.5);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-fan-choices]:not(#_):not(#_)>button[aria-selected="true"]{color:var(--fan-on-pick);font-weight:760}
[data-fan-choices]:not(#_):not(#_)>button[aria-selected="true"]::after{opacity:1;transform:none;transition:opacity .2s .08s,transform .4s .06s var(--fan-ease)}
[data-fan-choices]:not(#_):not(#_)>button:not([aria-selected="true"]):active{translate:5px 0}
[data-fan-choices]:not(#_):not(#_)>button:focus-visible{outline:3px solid currentColor;outline-offset:-10px}
[data-fan-choices]:not(#_):not(#_)>button:disabled{opacity:.5;pointer-events:none}
[data-fan-choices]:not(#_):not(#_)>b{padding:20px 26px 4px;color:var(--ui-ink-2);font:760 15px/1.2 var(--ui-font)}
${severalStyle}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{--_tick:31px;padding:16px 26px 3px;background:var(--fan-line);clip-path:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button:nth-child(n){background:none;box-shadow:0 1.5px 0 var(--fan-line)}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{padding-block:6px}
[data-ui="choices-find"]:not(#_)>input{height:56px}
@media (prefers-reduced-motion:reduce){[data-fan-choices]:not(#_):not(#_)>button,[data-fan-choices]:not(#_):not(#_)>button::after,[data-fan-choices]:not(#_):not(#_)>[data-ui="patch"]{transition:none!important}}`);

  class Select extends UI {
    static needs = "select";
    static observedAttributes = ["label", "hint", "error"];
    get select() { return this.querySelector(":scope>select"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.labelText = this.part("span", "label", { "aria-hidden": "true" });
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      setIcon(this.sign, "down", 2.6);
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box);
      this.append(this.labelText, this.sign, this.help);
      this.wire();
    }
    mended() { this.wire(); }
    /** The app's own <select> stays and holds the value. Only its list is replaced by a panel. */
    wire() {
      const select = this.select;
      if (!select || select === this._wired) return;
      this._wired = select;
      this.panel?.hide("app");
      this.sheet?.remove();
      this.sheet = this.panel = null;
      for (const type of ["input", "change"]) select.addEventListener(type, () => drawChosen(this));
      select.form?.addEventListener("reset", () => setTimeout(() => drawChosen(this)));
      select.addEventListener("mousedown", (e) => { e.preventDefault(); select.focus(); });
      select.addEventListener("click", () => this.show());
      // iPhones open their own list from the touch itself, so there the touch has to be taken.
      let touch = null;
      select.addEventListener("touchstart", (e) => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
      select.addEventListener("touchend", (e) => {
        const end = e.changedTouches[0];
        if (!touch || Math.hypot(end.clientX - touch.x, end.clientY - touch.y) > 10) return;
        e.preventDefault();
        this.show();
      });
      select.addEventListener("keydown", (e) => { if ([" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); this.show(); } });
    }
    /** Everything chosen in a <select multiple>, as values. */
    get values() { return [...this.select.selectedOptions].map((one) => one.value); }
    set values(list) { const on = [].concat(list).map(String); for (const one of this.select.options) one.selected = on.includes(one.value); this.draw(); }
    show() {
      const select = this.select;
      if (select.disabled || this.panel?.shown) return;
      if (!this.sheet) {
        this.sheet = doc.createElement("div");
        this.list = this.part("div", "choices", { role: "listbox", "data-fan-choices": "" });
        this.sheet.append(this.list);
        this.panel = panel(this.sheet, (why) => this.hide(why));
        this.list.addEventListener("click", (e) => {
          const item = e.target.closest("button");
          if (!item) return;
          if (select.multiple) return tickChoice(this, item);
          this.list.querySelectorAll("button").forEach((el) => el.setAttribute("aria-selected", el === item));
          this.mark();
          if (select.selectedIndex !== +item.dataset.at) {
            select.selectedIndex = +item.dataset.at;
            for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, { bubbles: true }));
          }
          setTimeout(() => this.hide("choice"), calm.matches ? 0 : 300);
        });
        this.list.addEventListener("keydown", (e) => {
          const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          const all = [...this.list.querySelectorAll("button:not(:disabled)")];
          all[Math.min(all.length - 1, Math.max(0, all.indexOf(doc.activeElement) + by))]?.focus();
        });
      }
      const items = [];
      let group = null;
      [...select.options].forEach((option, at) => {
        if (option.hidden) return;
        const parent = option.parentElement.localName === "optgroup" ? option.parentElement : null;
        if (parent && parent !== group) { const b = doc.createElement("b"); b.textContent = parent.label; items.push(b); }
        group = parent;
        const item = doc.createElement("button"), text = doc.createElement("span");
        item.type = "button";
        item.dataset.at = at;
        item.disabled = option.disabled;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", option.selected);
        setIcon(item, "check", 3);
        text.textContent = option.label;
        item.append(text);
        items.push(item);
      });
      this.patch ||= this.part("span", "patch", { "aria-hidden": "true" });
      this.list.replaceChildren(...items, this.patch);
      dressChoices(this);
      doc.body.append(this.sheet);
      this.panel.name(this.label);
      this.panel.show();
      this.mark(true);
      const on = this.list.querySelector('[aria-selected="true"]');
      if (on && on.offsetTop > this.sheet.clientHeight * .62) this.sheet.scrollTop = on.offsetTop - this.sheet.clientHeight / 2;
    }
    /** The dark band behind the chosen line. It moves there, and the list closes when it has arrived. */
    mark(jump) {
      const on = this.list.querySelector('[aria-selected="true"]');
      this.patch.style.opacity = on ? 1 : 0;
      if (on) settle(this.patch, { translate: `0 ${on.offsetTop}px`, height: `${on.offsetHeight + 18}px` }, jump);
    }
    hide(why) { this.panel?.hide(why); }
    draw() {
      this.labelText.textContent = this.label;
      if (!this.select) return;
      this.select.setAttribute("aria-label", this.label);
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn", 2.2);
      this.select.setAttribute("aria-invalid", !!this.error);
      drawChosen(this);
    }
  }
  reflect(Select, ["label", "hint", "error"]);
  define("ui-select", Select);
})();
