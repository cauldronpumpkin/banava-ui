/* Banava UI, Cove set. <ui-toast> 1.0.1. How to use it: spec/notes/toast.md */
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
  // Cove's surfaces and motion. A pale page with flat grey cards in it, and white pieces in those: circles and capsules.
  // No shadows. Where a round piece sits at the edge of a card or a picture, a bay is cut out for it. What is chosen is
  // black (light, at night) and swells where it is, from a circle to a capsule; nothing glides from place to place.
  // --cove-page is what a component lies on, --cove-top a piece on it: grey on the page, white in a card.
  // --cove-slot is a groove, --cove-rest data that isn't chosen, --cove-data the calm colour of figures and lines: far from
  // the accent on the colour wheel, and weak. The accent itself is kept for the one main action and for what is new.
  // --cove-live is the accent, kept strong enough for a small dot or line; -strong, -quiet, -edge, -good, -warn and -bad are
  // the theme's own colours, kept dark (at night: light) enough to be read on all of these. (Mixed in OKLab: in OKLCH a
  // nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { live: ["--ui-accent", ".64", ".74"], strong: ["--ui-primary", ".46", ".82"], quiet: ["--ui-ink-2", ".475", ".77"], edge: ["--ui-ink-3", ".59", ".64"], good: ["--ui-good", ".43", ".81"], warn: ["--ui-warn", ".43", ".82"], bad: ["--ui-bad", ".47", ".78"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--cove-${name}:${how(...from)}`).join(";");
  const arrow = (colour) => `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="' + colour + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.500 17.500l11-11M8.500 6.500h9v9"/></svg>')}")`;
  style("cove", `
:where(:root){--cove-ease:cubic-bezier(.2,.75,.15,1);--cove-even:cubic-bezier(.45,0,.2,1);--cove-high:0 18px 50px -18px rgb(var(--ui-shade)/.3);--cove-up:#fff;--cove-go:${arrow("#141414")};--cove-arrow:var(--cove-go);--cove-piece:var(--cove-up);--cove-page:var(--ui-bg);--cove-top:var(--ui-surface);--cove-data:#2f6e8a;${read((from) => `var(${from})`)}}
${nights("--cove-high:0 24px 60px -16px #000;--cove-up:color-mix(in srgb,var(--ui-ink) 11%,var(--ui-surface));--cove-data:#86bdd4;--cove-arrow:" + arrow("#f5f5f2"))}
@supports (color:oklch(from red l c h)){:where(:root){--cove-data:oklch(from var(--ui-accent) .5 min(c*.42,.075) calc(h + 187));${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(`--cove-data:oklch(from var(--ui-accent) .77 min(c*.45,.07) calc(h + 187));${read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`)}`)}}
:where(ui-card,ui-sheet,ui-dialog,[data-cove-panel]){--cove-page:var(--ui-surface);--cove-top:var(--cove-up);--cove-piece:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-cove-panel]){--cove-page:var(--ui-raised)}
:where(ui-card,ui-sheet,ui-dialog,[data-cove-panel]) :where(ui-card){--cove-page:var(--cove-up);--cove-top:var(--ui-surface);--cove-piece:var(--cove-up)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-cove-panel]){--cove-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--cove-page));--cove-rest:color-mix(in srgb,var(--ui-ink) 25%,var(--cove-page))}
:where(body){word-spacing:.07em}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes cove-breathe{50%{opacity:.4}}
@keyframes cove-grow{0%{scale:.3;opacity:0}}
@keyframes cove-swell{0%{clip-path:inset(0 calc(100% - var(--_from,52px)) 0 0 round 60px);opacity:0}25%{opacity:1}100%{clip-path:inset(0 round 60px)}}
[data-cove-count]{display:inline-block;position:relative;-webkit-text-fill-color:transparent}
[data-cove-count]::after{content:attr(data-cove-count);position:absolute;inset:0;white-space:nowrap;-webkit-text-fill-color:currentColor}`);
  const EASE = "cubic-bezier(.2,.75,.15,1)", EVEN = "cubic-bezier(.45,0,.2,1)";
  /** Where a finger last came down and on what, so that what it calls up can grow out of that. */
  const finger = { x: 0, y: 0, time: -1e4, box: null };
  addEventListener("pointerdown", (e) => Object.assign(finger, { x: e.clientX, y: e.clientY, time: performance.now(), box: e.target.closest?.('button,[role="button"],ui-select,ui-date,ui-row,ui-chip')?.getBoundingClientRect() }), { capture: true, passive: true });
  const fresh = () => performance.now() - finger.time < 900;
  /** How wide the words in an element are, also while they are cut off or their screen is still growing. */
  const wordsWide = (el) => { const line = doc.createRange(); line.selectNodeContents(el); return Math.ceil(line.getBoundingClientRect().width / (el.getBoundingClientRect().width / el.offsetWidth || 1)); };
  /** One of several circles is open: it is as wide as its words, the others show just their icon. The first time without a move. */
  const swell = (host, all, at, side, room = Infinity) => {
    const first = !host._swelled;
    all.forEach((one, i) => {
      if (!one.dataset.icon) return;
      const words = wordsWide(one), wide = i === at ? Math.min(room, side + words + side * .32) : side;
      if (first) one.style.transition = "none";
      one.style.width = `${wide}px`;
      if (words) host._swelled = true;
    });
    if (first) requestAnimationFrame(() => all.forEach((one) => { one.style.transition = ""; }));
  };
  /** Puts a piece in its place without a move the first time. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a surface holds comes just after it, one thing after the other. It can be tapped meanwhile. */
  const follow = (things, { by = 10, wait = 80, apart = 26, time = 420 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
  /* end motion */
  /* icons: check warn */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    check: '<path d="M5.5 12.7l4.3 4.3L18.5 7.5"/>',
    warn: '<path d="M10.6 4.8L3.4 17.4A1.6 1.6 0 0 0 4.8 19.8h14.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.8a1.6 1.6 0 0 0-2.8 0zM12 9.5v4M12 16.7h.1"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.8, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .3 : 0)}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* component */

  // A black dot that opens into a capsule with the words. Its action is a white capsule.
  style("cove-toast", `
ui-toast{display:none;position:fixed;z-index:90;inset:auto 16px calc(var(--ui-tab-bar-room,calc(20px + var(--safe-bottom,env(safe-area-inset-bottom,0px)))) - 4px);width:fit-content;max-width:min(440px,calc(100vw - 32px));height:auto;margin:0 auto;box-sizing:border-box;border:0;overflow:hidden;align-items:center;gap:10px;min-height:54px;padding:5px 22px;border-radius:27px;background:var(--ui-primary);color:var(--ui-on-primary);font:500 var(--ui-text)/1.3 var(--ui-font);touch-action:none;-webkit-user-select:none;user-select:none}
ui-toast[data-shown]{display:flex}
ui-toast[action]:not([action=""]){padding-right:5px}
ui-toast>[data-ui="mark"]{flex:none;width:22px;height:22px;margin-left:-5px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-toast[data-shown]>[data-ui="mark"]{animation:cove-grow .4s .24s backwards var(--cove-ease)}
ui-toast:not([tone])>[data-ui="mark"]{display:none}
ui-toast>[data-ui="text"]{flex:1;min-width:0}
ui-toast>[data-ui="action"]{all:unset;position:relative;flex:none;box-sizing:border-box;min-height:44px;display:grid;place-items:center;margin-left:6px;padding:0 19px;border-radius:28px;background:var(--ui-on-primary);color:var(--ui-primary);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:scale .32s var(--cove-ease),box-shadow .2s,color .16s}
ui-toast>[data-ui="action"]:active{scale:.96;transition-duration:.08s}
ui-toast>[data-ui="action"]:focus-visible{outline:3px solid var(--ui-primary);outline-offset:-5px}
ui-toast:not([action])>[data-ui="action"],ui-toast[action=""]>[data-ui="action"]{display:none}
@media (prefers-reduced-motion:reduce){ui-toast>[data-ui="mark"]{animation:none!important}}
ui-toast{min-height:60px;border-radius:30px;padding:6px 24px;font-weight:600;box-shadow:0 0 0 5px var(--ui-bg)}
ui-toast>[data-ui="action"]{min-height:48px;border-radius:24px;padding:0 21px;font-weight:650}`);

  class Toast extends UI {
    static observedAttributes = ["open", "label", "action", "tone"];
    build() {
      this.toggleAttribute("data-ui-live", true); // A sheet or dialog leaves this reachable.
      if (this.showPopover) this.popover = "manual";
      this.mark = this.part("span", "mark", { "aria-hidden": "true" });
      this.text = this.part("span", "text", { role: "status" });
      this.button = this.part("button", "action");
      this.append(this.mark, this.text, this.button);
      this.button.addEventListener("click", () => { this.tell("action"); this.close("action"); });
      let from = null, x = 0, y = 0;
      this.addEventListener("pointerdown", (e) => { clearTimeout(this._timer); if (!e.target.closest("button")) from = { x: e.clientX, y: e.clientY }; });
      this.addEventListener("pointermove", (e) => {
        if (!from) return;
        x = e.clientX - from.x;
        y = Math.max(-6, e.clientY - from.y);
        if (Math.hypot(x, y) > 6) this.setPointerCapture?.(e.pointerId);
        this.style.transform = Math.abs(x) > y ? `translateX(${x}px)` : `translateY(${y}px)`;
      });
      const up = () => {
        const at = this.style.transform;
        this.style.transform = "";
        const far = from && (Math.abs(x) > 70 || y > 26);
        from = null; x = y = 0;
        if (far) this.close("swipe", at);
        else { if (at) this.animate?.([{ transform: at }, { transform: "none" }], { duration: calm.matches ? 0 : 300, easing: "ease-out" }); this.wait(); }
      };
      this.addEventListener("pointerup", up);
      this.addEventListener("pointercancel", up);
      this.addEventListener("focusin", () => clearTimeout(this._timer));
      this.addEventListener("focusout", () => this.wait());
    }
    /** toast.show("Deleted", { action: "Undo" }); an open one changes to the new words. */
    show(label = this.label, { action = "", tone = "" } = {}) {
      this.label = label;
      if (action) this.action = action; else this.removeAttribute("action");
      if (tone) this.tone = tone; else this.removeAttribute("tone");
      this._again = this.open;
      if (this.open) this.draw("open"); else this.open = true;
    }
    close(why = "app", at) { this._why = why; this._at = at; this.open = false; }
    wait() {
      clearTimeout(this._timer);
      if (this.open) this._timer = setTimeout(() => this.close("time"), this.action ? 7000 : 3600 + this.label.length * 30);
    }
    draw(name) {
      setIcon(this.mark, this.tone === "bad" ? "warn" : "check", 2.4);
      this.button.textContent = this.action;
      if (this._shown) this.text.textContent = this.label;
      if (name && name !== "open") return;
      const move = (frames, options) => { this._move?.cancel(); return this._move = calm.matches || !this.animate ? null : this.animate(frames, options); };
      const low = "translateY(40px)";
      if (this.open) {
        if (this._shown && !this._again) return;
        this._leaving = null;
        this.toggleAttribute("data-shown", true);
        // Shown again each time, so it is in front of whatever opened since.
        try { this.hidePopover?.(); } catch { /* wasn't shown */ }
        try { this.showPopover?.(); } catch { /* already in front */ }
        const first = !this._shown;
        this._shown = true;
        this._again = false;
        this.text.textContent = this.label; // After it shows, so screen readers read it out.
        // It ends short of a floating button instead of lying on it.
        this._move?.cancel();
        this.style.right = "";
        const mine = this.getBoundingClientRect();
        const fab = doc.elementsFromPoint?.(mine.right - 34, mine.top + mine.height / 2).find((el) => el.closest("ui-fab"))?.getBoundingClientRect();
        if (fab && fab.left > mine.left + 160) this.style.right = `${root.clientWidth - fab.left + 12}px`;
        const wide = Math.max(0, mine.width / 2 - 30);
        move(first ? [{ transform: "translateY(36px)", clipPath: `inset(0 ${wide}px round 30px)`, opacity: 0 }, { transform: "none", clipPath: `inset(0 ${wide * .9}px round 30px)`, opacity: 1, offset: .34, easing: EVEN }, { transform: "none", clipPath: "inset(-8px round 60px)", opacity: 1 }] : [{ clipPath: `inset(0 ${wide * .4}px round 30px)` }, { clipPath: "inset(-8px round 60px)" }], { duration: first ? 560 : 340, easing: EASE });
        this.wait();
      } else if (this._shown) {
        clearTimeout(this._timer);
        const why = this._why || "app", at = this._at;
        this._why = this._at = undefined;
        this._shown = false;
        const done = this._leaving = () => {
          if (this._leaving !== done) return;
          this._leaving = null;
          try { this.hidePopover?.(); } catch { /* already hidden */ }
          this.toggleAttribute("data-shown", false);
          this.text.textContent = "";
        };
        const to = at?.startsWith("translateX") ? `translateX(${at.includes("-") ? -110 : 110}%)` : low;
        const leaving = move([{ transform: at || "none", opacity: 1 }, { transform: to, opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" });
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
        this.tell("close", { why });
      }
    }
  }
  reflect(Toast, ["label", "action", "tone"], ["open"]);
  define("ui-toast", Toast);
})();
