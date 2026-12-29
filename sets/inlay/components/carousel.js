/* Banava UI, Inlay set. <ui-carousel> 1.0.2. How to use it: spec/notes/carousel.md */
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
    // What was on top when the tap began: a tap that closes it, such as Done, isn't also outside the one below.
    addEventListener("click", (e) => { e.__uiTop = stack.open.at(-1); }, true);
    addEventListener("click", (e) => {
      const top = stack.open.at(-1);
      if (top?.host && top === e.__uiTop && e.timeStamp > top.since && !e.composedPath().includes(top.host) && !e.target.closest?.("[data-ui-live],[inert]")) top.dismiss("outside");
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
  // Focus goes back where it was. Not to a date or time input on a touch screen: iOS opens its own picker on
  // focus, even over a read-only one. A ui-date takes the focus itself; a finger never tabs to it, so no ring.
  const giveBack = (before) => {
    if (!before?.isConnected) return;
    let to = before;
    if (before.matches?.('input:is([type="date"],[type="time"],[type="datetime-local"],[type="month"],[type="week"])') && matchMedia("(pointer:coarse)").matches) {
      to = before.closest("ui-date");
      if (!to) return;
      style("back", "ui-date[tabindex]:focus{outline:none}");
      to.tabIndex = -1;
    }
    to.focus?.({ preventScroll: true });
  };
  /** Opens a layer over the page: a step for Back, and nothing behind it can be reached until it ends. */
  const layer = (host, dismiss) => {
    const before = doc.activeElement;
    const covered = [], lifted = [], mine = { open: true };
    // Something live inside, such as a toast, keeps its box reachable; only what is around it is shut off.
    const cover = (el) => {
      if (el.inert || el.matches("script,style,link,[data-ui-live]")) return;
      if (el.querySelector("[data-ui-live]")) return [...el.children].forEach(cover);
      el.inert = true;
      el.__uiBy = mine;
      covered.push(el);
    };
    for (let node = host; node && node !== doc.body && node.parentNode; node = node.parentNode) {
      // A layer below may have shut off what now opens: a panel kept in the page since it last closed, or a
      // dialog inside the page. It is let go while this layer is up.
      if (node.inert && node.__uiBy?.open) { node.inert = false; lifted.push([node, node.__uiBy]); }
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
      mine.open = false;
      covered.forEach((el) => { if (el.__uiBy === mine) el.inert = false; });
      lifted.forEach(([el, by]) => { if (by.open) { el.inert = true; el.__uiBy = by; } }); // still behind what shut it off
      giveBack(before);
    };
  };
  /* end core */
  /* motion */
  // Inlay's own colours and motion. --inlay-frame is the frame: the primary colour, never lighter than white
  // text can stand on, and a deeper shade of it on a dark page. --inlay-on is what is written on the frame.
  // --inlay-out is the page around the frame, also inside the header, which turns the other colours round.
  // --inlay-page is what lies behind a component, so an opening can join it; --inlay-slot is a groove in that.
  // --inlay-ac is the accent as a tick on the page, dark or light enough to be seen there.
  // (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const lab = (from, l, by = "1") => `oklab(from var(${from}) ${l} calc(a*${by}) calc(b*${by}))`;
  const strong = "min(3.4,.052/max(hypot(a,b),.0001))"; // The pale primary colour of a dark page, back at full strength.
  style("inlay", `
:where(:root){--inlay-ease:cubic-bezier(.25,.8,.25,1);--inlay-out:var(--ui-bg);--inlay-dip:-.062;--inlay-frame:var(--ui-primary);--inlay-on:var(--ui-on-primary);--inlay-ac:var(--ui-accent);--inlay-page:var(--ui-bg)}
${nights("--inlay-dip:.075")}
:where(ui-card){--inlay-page:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-page:var(--ui-raised)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--inlay-page))}
@supports (color:oklab(from red l calc(a*${strong}) b)){:where(:root){--inlay-on:#fff;--inlay-frame:${lab("--ui-primary", "min(l,.45)")};--inlay-ac:${lab("--ui-accent", "min(l,.48)")}}${nights(`--inlay-frame:${lab("--ui-primary", ".38", strong)};--inlay-ac:${lab("--ui-accent", "max(l,.78)")}`)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:${lab("--inlay-page", "calc(l + var(--inlay-dip))", "1.35")}}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes inlay-turn{to{rotate:1turn}}
@keyframes inlay-breathe{50%{opacity:.4}}`);
  const EASE = "cubic-bezier(.25,.8,.25,1)";
  /* end motion */
  /* component */

  style("inlay-carousel", `
ui-carousel{position:relative;display:grid;grid-auto-flow:column;grid-template-rows:auto 28px;grid-auto-columns:86%;gap:0 12px;overflow:auto hidden;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:none;padding:6px 0 0;margin-top:-6px;outline:0;color:var(--ui-ink);-webkit-tap-highlight-color:transparent}
ui-carousel[bleed]{margin-inline:calc(var(--ui-gap)*-1);padding-inline:var(--ui-gap);scroll-padding-inline:var(--ui-gap)}
ui-carousel::-webkit-scrollbar{display:none}
ui-carousel>*{scroll-snap-align:start;scroll-snap-stop:always;min-width:0;box-sizing:border-box}
ui-carousel>:first-child:nth-last-child(2){grid-column:1;width:calc(100%/.86)}
ui-carousel>[data-ui="dots"]{grid-area:2/1;position:sticky;left:0;justify-self:start;align-self:end;width:var(--_w,100%);height:12px;display:flex;justify-content:center;scroll-snap-align:none;pointer-events:none}
ui-carousel>[data-ui="dots"]>span{position:relative;display:flex;border-radius:6px;background:var(--inlay-slot);box-shadow:inset 0 0 0 1.5px var(--ui-ink-3);overflow:hidden}
ui-carousel>[data-ui="dots"] i{width:28px;height:12px}
ui-carousel>[data-ui="dots"] b{position:absolute;inset:0;background:var(--ui-primary);clip-path:inset(0 var(--_r) 0 var(--_l) round 6px)}
ui-carousel:focus-visible>[data-ui="dots"]>span{outline:3px solid var(--inlay-ac);outline-offset:3px}
ui-carousel[data-one]{grid-template-rows:auto}
ui-carousel[data-one]>[data-ui="dots"]{display:none}`);

  class Carousel extends UI {
    static observedAttributes = ["value", "label"];
    get slides() { return [...this.children].filter((el) => el.dataset.ui !== "dots"); }
    /** The slide in view, counted from 0. */
    get value() { return Math.max(0, this.num("value", 0)); }
    set value(at) { this.setAttribute("value", at); }
    build() {
      this.setAttribute("role", "group");
      this.setAttribute("aria-roledescription", "carousel");
      this.tabIndex = 0;
      this.dots = this.part("div", "dots", { "aria-hidden": "true" });
      this.append(this.dots);
      let still = 0;
      this.addEventListener("scroll", () => {
        this.follow();
        clearTimeout(still);
        still = setTimeout(() => {
          const at = Math.round(this.at());
          if (at === this.value) return;
          this._own = true;
          this.value = at;
          this._own = false;
          this.tell("slide", { value: at });
        }, 90);
      }, { passive: true });
      this.addEventListener("keydown", (e) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!by || e.target !== this) return;
        e.preventDefault();
        this.show(Math.round(this.at()) + by);
      });
      new MutationObserver(() => { if (this.slides.length !== this._count || !this.dots.isConnected) this.draw(); }).observe(this, { childList: true });
      if (globalThis.ResizeObserver) new ResizeObserver(() => { this.style.setProperty("--_w", `${this.clientWidth - 2 * parseFloat(getComputedStyle(this).paddingLeft || 0)}px`); this.follow(); }).observe(this);
    }
    /** How far along it is, as a number between slides; the last stop counts as the last slide. */
    at() {
      const all = this.slides, end = this.scrollWidth - this.clientWidth;
      if (all.length < 2 || end < 1) return 0;
      const stops = all.map((el) => Math.min(end, el.offsetLeft - all[0].offsetLeft));
      const x = Math.min(end, Math.max(0, this.scrollLeft));
      const next = stops.findIndex((stop) => stop > x + .5);
      if (next < 0) return all.length - 1;
      return next - 1 + (x - stops[next - 1]) / (stops[next] - stops[next - 1]);
    }
    show(at, smooth = true) {
      const all = this.slides, to = Math.min(all.length - 1, Math.max(0, at));
      if (all[to]) this.scrollTo({ left: all[to].offsetLeft - all[0].offsetLeft, behavior: smooth && !calm.matches ? "smooth" : "instant" });
    }
    /** The solid part slides along its groove with your finger. */
    follow() {
      if (!this.pill) return;
      const at = this.at(), last = this._count - 1;
      const spot = Math.min(last, at);
      this.pill.style.setProperty("--_l", `${spot * 28}px`);
      this.pill.style.setProperty("--_r", `${(last - spot) * 28}px`);
    }
    draw(name) {
      if (this._own) return;
      if (this.label) this.setAttribute("aria-label", this.label);
      const all = this.slides;
      if (!this.dots.isConnected) this.append(this.dots);
      if (all.length !== this._count) {
        this._count = all.length;
        this.toggleAttribute("data-one", all.length < 2);
        const line = doc.createElement("span");
        this.pill = doc.createElement("b");
        line.append(...all.map(() => doc.createElement("i")), this.pill);
        this.dots.replaceChildren(line);
        this.dots.style.gridColumn = `1 / span ${Math.max(1, all.length)}`;
      }
      if (name === "value" || (name === undefined && this.value)) this.show(this.value, name === "value");
      this.follow();
    }
  }
  reflect(Carousel, ["label"], ["bleed"]);
  define("ui-carousel", Carousel);
})();
