/* Banava UI, Drift set. <ui-segments> 0.1.0. How to use it: notes/segments.md */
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

  // The dark pill is a full copy of the row, cut down to the chosen part. Its two edges move at
  // different speeds, so it stretches as it travels, and labels change colour exactly where it passes.
  style("drift-segments", `
ui-segments{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);box-sizing:border-box;padding:4px;border-radius:17px;corner-shape:superellipse(1.4);background:var(--ui-fill);font:600 calc(var(--ui-text)*.9375)/1 var(--ui-font);letter-spacing:-.01em;-webkit-user-select:none;user-select:none;touch-action:pan-y}
ui-segments>button{all:unset;box-sizing:border-box;min-height:40px;padding:0 6px;text-align:center;color:var(--ui-ink-2);cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;position:relative;-webkit-tap-highlight-color:transparent}
ui-segments>button::after{content:"";position:absolute;inset:-4px 0}
ui-segments>button:focus-visible{outline:3px solid var(--ui-accent);outline-offset:1px;border-radius:13px}
ui-segments>[data-ui="pill"]{position:absolute;inset:4px;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);background:var(--ui-ink);color:var(--ui-bg);pointer-events:none;clip-path:inset(0 var(--_r) 0 var(--_l) round 13px);transition:--_l .3s var(--drift-glide),--_r .52s var(--drift-glide)}
ui-segments>[data-ui="pill"][data-to="right"]{transition-duration:.52s,.3s}
ui-segments>[data-ui="pill"]>i{display:grid;place-items:center;font-style:normal;padding:0 6px;overflow:hidden;white-space:nowrap}
ui-segments>[data-ui="pill"]>i::before{content:attr(data-text)}
@media (prefers-reduced-motion:reduce){ui-segments>[data-ui="pill"]{transition:none!important}}`);

  class Segments extends UI {
    static observedAttributes = ["value", "label"];
    get options() { return [...this.children].filter((el) => el.matches("button:not([data-ui])")); }
    build() {
      this.setAttribute("role", "radiogroup");
      this.pill = this.part("span", "pill", { "aria-hidden": "true" });
      this.append(this.pill);
      this.addEventListener("click", (e) => {
        const option = this.options.find((el) => el.contains(e.target));
        if (option) this.choose(option);
      });
      this.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const all = this.options;
        const next = all[(all.findIndex((el) => el.value === this.value) + step + all.length) % all.length];
        this.choose(next);
        next.focus();
      });
      // Slide a finger along the row to change it, as well as tapping.
      this.addEventListener("pointermove", (e) => {
        if (!e.buttons) return;
        const box = this.getBoundingClientRect();
        const all = this.options;
        const at = Math.min(all.length - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * all.length)));
        this.choose(all[at]);
      });
      new MutationObserver((list) => {
        if (list.some((m) => !this.pill.contains(m.target))) this.draw();
      }).observe(this, { childList: true, characterData: true, subtree: true });
    }
    choose(option) {
      if (!option || option.value === this.value) return;
      this.value = option.value;
      this.tell("change", { value: this.value });
    }
    draw() {
      const all = this.options;
      if (!all.length) return;
      if (!this.pill.isConnected) this.append(this.pill);
      if (this.label) this.setAttribute("aria-label", this.label);
      let at = all.findIndex((el) => el.value === this.value);
      if (at < 0) { at = 0; this.setAttribute("value", all[0].value); }
      all.forEach((el, i) => {
        el.type = "button";
        el.setAttribute("role", "radio");
        el.setAttribute("aria-checked", i === at);
        el.tabIndex = i === at ? 0 : -1;
      });
      const words = all.map((el) => el.textContent.trim());
      if (words.join("\n") !== this._words) {
        this._words = words.join("\n");
        this.pill.replaceChildren(...words.map((word) => { const i = doc.createElement("i"); i.dataset.text = word; return i; }));
      }
      this.pill.dataset.to = at >= (this._at ?? at) ? "right" : "left";
      this._at = at;
      this.pill.style.setProperty("--_l", `${at / all.length * 100}%`);
      this.pill.style.setProperty("--_r", `${(all.length - 1 - at) / all.length * 100}%`);
    }
  }
  reflect(Segments, ["value", "label"]);
  define("ui-segments", Segments);
})();
