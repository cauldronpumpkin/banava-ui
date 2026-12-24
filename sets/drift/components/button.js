/* Banava UI, Drift set. <ui-button> 0.1.0. How to use it: notes/button.md */
(() => {
  "use strict";
  /* core */
  // Shared by every component of every set. Edit spec/core.js, then run `node tests/check.mjs --stamp`.
  const doc = document;
  const root = doc.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /** Puts a style sheet on the page once. It goes first in <head>, so the app's own CSS wins a tie. */
  const style = (name, text) => {
    if (doc.querySelector(`style[data-ui="${name}"]`)) return;
    const el = doc.createElement("style");
    el.dataset.ui = name;
    el.textContent = text;
    (doc.head || root).prepend(el);
  };

  // Theme defaults, at zero weight: anything the app or a set's theme.css says wins.
  const dark = "--ui-bg:#0e0e0d;--ui-surface:#1a1a19;--ui-raised:#242423;--ui-fill:rgb(255 255 255/.085);--ui-line:rgb(255 255 255/.1);--ui-ink:#f5f5f2;--ui-ink-2:#a3a39d;--ui-ink-3:#6b6b66;--ui-accent:#ff7040;--ui-on-accent:#1c0a03;--ui-good:#4cc38a;--ui-warn:#f0b03f;--ui-bad:#ff6a5e;--ui-shade:0 0 0;color-scheme:dark";
  style("theme", `
:where(:root){--ui-bg:#f1f1ef;--ui-surface:#fff;--ui-raised:#fff;--ui-fill:rgb(23 23 22/.06);--ui-line:rgb(23 23 22/.1);--ui-ink:#171716;--ui-ink-2:#686864;--ui-ink-3:#a2a29d;--ui-accent:#ff5b2e;--ui-on-accent:#1c0a03;--ui-good:#1b8556;--ui-warn:#a96a00;--ui-bad:#d0342b;--ui-shade:23 23 22;--ui-font:system-ui,-apple-system,"Segoe UI",sans-serif;--ui-text:16px;--ui-gap:16px;color-scheme:light}
@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${dark}}}
:where(:root[data-theme="dark"]){${dark}}`);

  class UI extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      const go = () => {
        if (this._ready || !this.isConnected) return;
        this._ready = true;
        this.build?.();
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
    tell(type, detail) { this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail })); }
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
    addEventListener("click", (e) => {
      const top = stack.open.at(-1);
      if (top && e.timeStamp > top.since && !top.host.contains(e.target) && !e.target.closest?.("[data-ui-live]")) top.dismiss("outside");
    });
  }
  /** Opens a layer over the page. Returns a function that ends it; pass true when Back did it already. */
  const layer = (host, dismiss) => {
    const before = doc.activeElement;
    const covered = [];
    for (let node = host; node && node !== doc.body && node.parentNode; node = node.parentNode) {
      for (const other of node.parentNode.children) {
        if (other === node || other.inert || other.matches("script,style,link,[data-ui-live]")) continue;
        other.inert = true;
        covered.push(other);
      }
    }
    const me = { host, dismiss, since: performance.now(), pushed: false };
    const push = () => {
      if (!stack.open.includes(me)) return;
      try { history.pushState({ ...history.state, ui: stack.open.length }, ""); me.pushed = true; } catch { /* no history here */ }
    };
    stack.open.push(me);
    if (stack.backs) stack.waiting.push(push); else push();
    return (byBack) => {
      const at = stack.open.indexOf(me);
      if (at < 0) return;
      stack.open.splice(at, 1);
      covered.forEach((el) => { el.inert = false; });
      if (me.pushed && !byBack) { stack.backs++; history.back(); }
      if (before?.isConnected) before.focus?.({ preventScroll: true });
    };
  };
  /* end core */
  /* set */
  // Drift's own motion and icon drawings. Edit sets/drift/shared.js, then run `node tests/check.mjs --stamp`.
  style("drift", `
:where(:root){--drift-spring:cubic-bezier(.3,1.4,.5,1);--drift-glide:cubic-bezier(.2,.9,.25,1)}
@supports (transition-timing-function:linear(0,1)){:where(:root){--drift-spring:linear(0,.083,.269,.486,.689,.852,.968,1.04,1.075,1.084,1.076,1.06,1.042,1.025,1.012,1.002,.996,.994,.993,.994,.995,.997,1);--drift-glide:linear(0,.053,.176,.327,.479,.616,.732,.825,.895,.945,.979,1,1.013,1.018,1.02,1.019,1.016,1.013,1.01,1.008,1.005,1.003,1)}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_h{syntax:"<length-percentage>";inherits:true;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}`);

  const ICONS = {
    play: '<path fill="#000" d="M8 6v12c0 .8.9 1.3 1.6.8l8.7-6c.6-.4.6-1.2 0-1.6l-8.7-6C8.9 4.7 8 5.2 8 6z"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    minus: '<path d="M5.5 12h13"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    right: '<path d="M9.5 6l6 6-6 6"/>',
    today: '<rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
    chart: '<path d="M5.5 19v-6M12 19V5M18.5 19v-9"/>',
    settings: '<path d="M4 8h8.5M17.5 8H20M4 16h2.5M11.5 16H20"/><circle cx="15" cy="8" r="2.5"/><circle cx="9" cy="16" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="8.25"/><path d="M12 7.5V12l3 2"/>',
    bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10.5 21h3"/>',
    trash: '<path d="M5 7h14M10 4h4M7 7l.8 11.2a2 2 0 0 0 2 1.8h4.4a2 2 0 0 0 2-1.8L17 7M10.5 11v5M13.5 11v5"/>',
    edit: '<path d="M5 19l.8-3.8L15.5 5.5a2.12 2.12 0 0 1 3 3L8.8 18.2z"/>',
    music: '<path d="M9 17.5V6.5l10-2v11"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    book: '<path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2zM12 6.5v13"/>',
    beat: '<path d="M9.5 4h5L18 20H6zM7.5 15h9M12 15l5.5-8.5"/>',
    eye: '<path d="M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>',
  };
  /** A CSS image of an icon, for mask. Unknown names give nothing, so a typo shows no broken box. */
  const icon = (name) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : "none";
  const setIcon = (el, name) => name ? el.style.setProperty("--_icon", icon(name)) : el.style.removeProperty("--_icon");

  /** Writes text a character at a time and rolls the ones that changed, up for more and down for less. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.replaceChildren(...[...text].map((char, i) => {
      const old = was[was.length - text.length + i];
      const cell = doc.createElement("span");
      cell.textContent = char;
      if (!was || old === char || calm.matches || !cell.animate) return cell;
      cell.style.display = "inline-block";
      cell.animate([{ transform: `translateY(${up ? 55 : -55}%) scale(.8)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, delay: i * 25, fill: "backwards", easing: "cubic-bezier(.2,1.25,.4,1)" });
      return cell;
    }));
  };
  /* end set */

  style("drift-button", `
ui-button{--_face:var(--ui-ink);--_text:var(--ui-bg);position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;min-height:52px;padding:0 24px;border-radius:18px;corner-shape:superellipse(1.4);background:var(--_face);color:var(--_text);font:600 var(--ui-text)/1 var(--ui-font);letter-spacing:-.01em;white-space:nowrap;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;box-shadow:inset 0 1px 0 rgb(255 255 255/.16),0 1px 2px rgb(var(--ui-shade)/.2),0 10px 20px -12px rgb(var(--ui-shade)/.55);transition:scale .55s var(--drift-spring),opacity .2s,color .15s}
ui-button[wide]{display:flex;width:100%}
ui-button[size="small"]{min-height:44px;padding:0 18px;border-radius:15px;font-size:calc(var(--ui-text)*.9375)}
ui-button[kind="accent"]{--_face:var(--ui-accent);--_text:var(--ui-on-accent)}
ui-button[kind="danger"]{--_face:var(--ui-bad);--_text:var(--ui-surface)}
ui-button[kind="quiet"]{--_face:var(--ui-fill);--_text:var(--ui-ink);box-shadow:none}
ui-button[kind="plain"]{--_face:transparent;--_text:var(--ui-ink);box-shadow:none}
ui-button::before{content:none;width:1.25em;height:1.25em;margin-left:-4px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-button[icon]::before{content:""}
ui-button::after{content:"";position:absolute;inset:0;border-radius:inherit;corner-shape:inherit;background:radial-gradient(circle at var(--_px,50%) var(--_py,50%),currentColor,transparent 62%);opacity:0;transition:opacity .5s;pointer-events:none}
ui-button:active{scale:.965;transition-duration:.14s}
ui-button:active::after{opacity:.16;transition-duration:.05s}
ui-button:focus-visible{outline:3px solid var(--ui-accent);outline-offset:3px}
ui-button[disabled]{opacity:.38;pointer-events:none;box-shadow:none}
ui-button[loading]{color:transparent;pointer-events:none}
ui-button[loading]::before{background:transparent}
ui-button[loading]::after{inset:auto;width:20px;height:20px;border-radius:50%;corner-shape:round;opacity:1;background:conic-gradient(transparent 20%,var(--_text));-webkit-mask:radial-gradient(circle,transparent 7px,#000 7.5px);mask:radial-gradient(circle,transparent 7px,#000 7.5px);animation:drift-turn .8s linear infinite}
@keyframes drift-turn{to{rotate:1turn}}
@media (prefers-reduced-motion:reduce){ui-button,ui-button::after{transition:none}ui-button:active{scale:1}ui-button[loading]::after{animation-duration:2.4s}}`);

  class Button extends UI {
    static observedAttributes = ["icon", "disabled", "loading"];
    constructor() {
      super();
      // Runs before the app's own click listeners, so a disabled button really does nothing.
      this.addEventListener("click", (e) => { if (this.disabled || this.loading) e.stopImmediatePropagation(); }, true);
    }
    build() {
      if (!this.hasAttribute("role")) this.setAttribute("role", "button");
      this.addEventListener("pointerdown", (e) => {
        const box = this.getBoundingClientRect();
        this.style.setProperty("--_px", `${e.clientX - box.left}px`);
        this.style.setProperty("--_py", `${e.clientY - box.top}px`);
      });
      this.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) this.click();
      });
      this.addEventListener("click", () => {
        if (this.getAttribute("type") === "submit") this.closest("form")?.requestSubmit();
      });
    }
    draw() {
      setIcon(this, this.icon);
      const off = this.disabled || this.loading;
      this.tabIndex = off ? -1 : 0;
      this.setAttribute("aria-disabled", off);
      this.setAttribute("aria-busy", this.loading);
    }
  }
  reflect(Button, ["icon", "kind"], ["disabled", "loading"]);
  define("ui-button", Button);
})();
