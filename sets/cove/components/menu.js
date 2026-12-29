/* Banava UI, Cove set. <ui-menu> 1.0.1. How to use it: spec/notes/menu.md */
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
  /* icons */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    play: '<path fill="#000" d="M8.2 5.6v12.8a.6.6 0 0 0 .9.5l10.3-6.4a.6.6 0 0 0 0-1L9.1 5.1a.6.6 0 0 0-.9.5z"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    minus: '<path d="M5.5 12h13"/>',
    check: '<path d="M5.5 12.7l4.3 4.3L18.5 7.5"/>',
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    today: '<rect x="4" y="5.5" width="16" height="15" rx="4.5"/><path d="M4.2 10.5h15.6M8.5 3.3v3.7M15.5 3.3v3.7"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1"/>',
    chart: '<path d="M5.5 20v-5.5M12 20V5M18.5 20v-9.5"/>',
    settings: '<path d="M3.5 8h8M18.5 8h2M3.5 16h2M12.5 16h8"/><circle cx="15" cy="8" r="3"/><circle cx="9" cy="16" r="3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.3V12l3.2 2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10.3 21h3.4"/>',
    trash: '<path d="M4.5 6.8h15M9.5 6.5V5a1.2 1.2 0 0 1 1.2-1.2h2.6A1.2 1.2 0 0 1 14.5 5v1.5M6.3 7l.8 11.7a1.8 1.8 0 0 0 1.8 1.7h6.2a1.8 1.8 0 0 0 1.8-1.7L17.7 7M10.2 11v5.3M13.8 11v5.3"/>',
    edit: '<path d="M4.5 19.5l.9-4L16 4.9a1.8 1.8 0 0 1 2.5 0l.6.6a1.8 1.8 0 0 1 0 2.5L8.5 18.6zM14 7l3 3"/>',
    music: '<path d="M9.5 17.5V6.2L19 4.3v11.2"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    book: '<path d="M12 7c-1.8-1.5-4.5-2-8-1.9v13c3.5-.1 6.2.4 8 1.9 1.8-1.5 4.5-2 8-1.9v-13C16.5 5 13.8 5.5 12 7zM12 7v13"/>',
    beat: '<path d="M3 12h3.5l2.2-6 4 12.5 2.6-8 1.2 1.5H21"/>',
    eye: '<path d="M2.8 12C5 8 8.2 6 12 6s7 2 9.2 6c-2.2 4-5.4 6-9.2 6s-7-2-9.2-6z"/><circle cx="12" cy="12" r="2.8"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
    more: '<path fill="#000" stroke="none" d="M5.5 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM18.5 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.5 4.5"/>',
    home: '<path d="M4 11l8-7 8 7v7.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 18.5z"/>',
    user: '<circle cx="12" cy="8" r="3.9"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>',
    people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.8a6.2 6.2 0 0 1 12.4 0M15.8 5.2a3.5 3.5 0 0 1 0 6.6M18 14.3a6.2 6.2 0 0 1 3.2 5.5"/>',
    heart: '<path d="M12 20C6.5 16.3 3.5 13 3.5 9.5a4.5 4.5 0 0 1 8.5-2.1 4.5 4.5 0 0 1 8.5 2.1c0 3.5-3 6.8-8.5 10.5z"/>',
    star: '<path d="M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8z"/>',
    flag: '<path d="M6 20.5V4M6 4.8c4-2 7.5 2 12.5 0v8.7c-5 2-8.5-2-12.5 0"/>',
    tag: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h6l8 8a1.6 1.6 0 0 1 0 2.3l-5.2 5.2a1.6 1.6 0 0 1-2.3 0l-8-8z"/><circle cx="8.3" cy="8.3" r="1.1" fill="#000"/>',
    folder: '<path d="M3.5 17.5v-10A1.9 1.9 0 0 1 5.4 5.6h3.4l2.2 2.6h7.6a1.9 1.9 0 0 1 1.9 1.9v7.4a1.9 1.9 0 0 1-1.9 1.9H5.4a1.9 1.9 0 0 1-1.9-1.9z"/>',
    file: '<path d="M13.5 3.8H8A2 2 0 0 0 6 5.8v12.4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8.3zM13.5 3.8v4.5H18M9.3 13h5.4M9.3 16.3h5.4"/>',
    image: '<rect x="3.8" y="4.8" width="16.4" height="14.4" rx="3.5"/><path d="M4.2 16.3l4-4a1.5 1.5 0 0 1 2.1 0l3 3 1.3-1.3a1.5 1.5 0 0 1 2.1 0l3 3"/><circle cx="15.2" cy="9" r="1.2" fill="#000"/>',
    camera: '<path d="M3.5 17v-7.6a2 2 0 0 1 2-2h2.3l1.4-2.2h5.6l1.4 2.2h2.3a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.3"/>',
    mic: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.8"/><path d="M11 18h2"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4.5 7.5l6.5 5a1.6 1.6 0 0 0 2 0l6.5-5"/>',
    chat: '<path d="M12 4a8 8 0 1 1-3.8 15L4 20l1-4.2A8 8 0 0 1 12 4z"/><path stroke-width="2.2" d="M8.6 12h.01M12 12h.01M15.4 12h.01"/>',
    send: '<path d="M12 19.5V5M6 11l6-6 6 6"/>',
    share: '<path d="M12 15V4M8 7.8L12 3.8l4 4M4.5 14v4A1.8 1.8 0 0 0 6.3 19.8h11.4A1.8 1.8 0 0 0 19.5 18v-4"/>',
    download: '<path d="M12 4v11M8 11.2l4 4 4-4M4.5 14.5V18a1.8 1.8 0 0 0 1.8 1.8h11.4A1.8 1.8 0 0 0 19.5 18v-3.5"/>',
    link: '<path d="M9.8 14.2l4.4-4.4M11.2 7l1.6-1.6a4 4 0 0 1 5.8 5.8L17 12.8M12.8 17l-1.6 1.6a4 4 0 0 1-5.8-5.8L7 11.2"/>',
    copy: '<rect x="8.8" y="8.8" width="11.2" height="11.2" rx="2.8"/><path d="M15.2 5.5A1.9 1.9 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5a1.9 1.9 0 0 0 1.5 1.7"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.8"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.3v4.7M12 8h.1"/>',
    warn: '<path d="M10.6 4.8L3.4 17.4A1.6 1.6 0 0 0 4.8 19.8h14.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.8a1.6 1.6 0 0 0-2.8 0zM12 9.5v4M12 16.7h.1"/>',
    refresh: '<path d="M19.5 12.5a7.5 7.5 0 1 1-2.3-5.9L19.5 9M19.7 4.5V9h-4.5"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    pin: '<path d="M12 21c-4.3-4.3-6.5-7.7-6.5-10.7a6.5 6.5 0 0 1 13 0c0 3-2.2 6.4-6.5 10.7z"/><circle cx="12" cy="10.3" r="2.3"/>',
    cart: '<path d="M3 4.5h1.7a1 1 0 0 1 1 .8L7.6 15a1.3 1.3 0 0 0 1.3 1h8.3a1.3 1.3 0 0 0 1.3-1L20 8H6.3"/><circle cx="9.5" cy="19.5" r="1.2" fill="#000"/><circle cx="16.5" cy="19.5" r="1.2" fill="#000"/>',
    money: '<rect x="3" y="6.5" width="18" height="11" rx="2.8"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 12h.1M17.4 12h.1"/>',
    bolt: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
    drop: '<path d="M12 3.5c4 4.2 6 7.5 6 10.5a6 6 0 0 1-12 0c0-3 2-6.3 6-10.5z"/>',
    fire: '<path d="M12 3.5c1 3.5 5.8 5.5 5.8 10.7a5.8 5.8 0 0 1-11.6 0c0-2 1-3.5 2-4.5.5 1.5 1.2 2 2 2.5-.5-3 .3-6.2 1.8-8.7z"/>',
    moon: '<path fill="#000" d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8 8 0 1 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    pause: '<path stroke-width="3" d="M8.8 7v10M15.2 7v10"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="#000"/>',
    undo: '<path d="M8.5 5L4.5 9l4 4M4.8 9h9.7a5 5 0 0 1 0 10H10"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.8, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .3 : 0)}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* over */
  /** A surface that grows out of what was tapped: it starts as that thing's size and place, and opens from there. */
  const grow = (el, else_) => {
    let from = null;
    const frame = (box, soft) => {
      const w = el.offsetWidth, h = el.offsetHeight, now = el.getBoundingClientRect(), wide = Math.min(w, box.width), high = Math.min(h, box.height), side = (w - wide) / 2;
      return { transform: `translate(${Math.round(box.left + box.width / 2 - now.left - now.width / 2)}px,${Math.round(box.top - now.top)}px)`, clipPath: `inset(0 ${side}px ${h - high}px ${side}px round ${Math.min(34, high / 2)}px)`, opacity: soft };
    };
    return {
      rest: { transform: "none", clipPath: "inset(-60px -60px -60px -60px round 80px)", opacity: 1 },
      away: (leaving) => {
        if (!leaving) from = fresh() && finger.box?.width ? finger.box : null;
        return from ? frame(from, 0) : else_();
      },
    };
  };
  // Brings something over the page and takes it away again. away() is how it looks while it waits, as a keyframe.
  const over = (el, { away, rest = { transform: "none" }, time = 480, dismiss, inside }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 280, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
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
        const start = away();
        go(start.clipPath ? [start, { opacity: 1, offset: .22 }, rest] : [start, rest], { duration: time, easing: EASE });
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
        const leaving = go([from ? { transform: from } : rest, away(true)], { duration: 260, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 380, easing: EASE }); },
      hold() { move?.cancel(); },
    };
  };
  /* end over */
  /* more-menu */
  // hold: a menu that opens by a long press on the thing in it, where the finger is. A tap still does what it did.
  const holdStyle = `
ui-menu[hold]>:not([data-ui]){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
ui-menu[hold][data-press]>:not([data-ui]){scale:.98;transition:scale .4s}`;
  const holdMenu = (el) => {
    let timer = 0, from = null;
    const stop = () => { clearTimeout(timer); timer = 0; from = null; el.toggleAttribute("data-press", false); };
    const open = (x, y) => {
      stop();
      if (el.open) return;
      el._finger = { left: x, right: x, top: y, bottom: y, width: 0, height: 0 };
      el.open = true;
      // Letting go is not a tap, neither on the thing nor beside the menu.
      const eat = (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, free = () => setTimeout(() => removeEventListener("click", eat, true), 60);
      addEventListener("click", eat, true);
      addEventListener("pointerup", free, { once: true, capture: true });
      addEventListener("pointercancel", free, { once: true, capture: true });
    };
    el.addEventListener("pointerdown", (e) => {
      if (!el.hold || el.open || e.button || !el.opener?.contains(e.target)) return;
      stop();
      from = { x: e.clientX, y: e.clientY };
      el.toggleAttribute("data-press", true);
      timer = setTimeout(() => { if (from) open(from.x, from.y); }, 480);
    });
    el.addEventListener("pointermove", (e) => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) stop(); });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, stop);
    addEventListener("scroll", stop, { capture: true, passive: true });
    // The phone's own long press, a mouse's other button, and the keyboard's menu key.
    el.addEventListener("contextmenu", (e) => {
      if (!el.hold || !el.opener?.contains(e.target)) return;
      e.preventDefault();
      if (from) return; // The finger is still down: the timer opens it.
      const box = el.opener.getBoundingClientRect();
      open(e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height / 2);
      if (e.pointerType !== "touch") dispatchEvent(new Event("pointercancel"));
    });
  };
  /* end more-menu */
  /* component */

  // A grey card that opens out of its button, with a line of the page's own colour round it.
  style("cove-menu", `
ui-menu{position:relative;display:inline-block}
[data-cove-menu]:not(#_):not(#_){display:none;position:fixed;z-index:70;inset:auto;margin:0;box-sizing:border-box;min-width:228px;max-width:min(300px,calc(100vw - 24px));max-height:calc(100vh - 34px - var(--safe-top,0px) - var(--safe-bottom,0px));overflow:hidden auto;border:0;border-radius:32px;padding:7px;background:var(--ui-raised);color:var(--ui-ink);font:500 calc(var(--ui-text)*1.0625)/1.2 var(--ui-font);letter-spacing:0;box-shadow:var(--cove-high);outline:0;-webkit-user-select:none;user-select:none}
[data-cove-menu]:not(#_):not(#_)[data-shown]{display:block}
[data-cove-menu]:not(#_):not(#_)::backdrop{background:transparent}
[data-cove-menu]:not(#_):not(#_)>button{all:unset;display:flex;align-items:center;gap:13px;box-sizing:border-box;width:100%;min-height:49px;padding:0 17px 0 13px;border-radius:26px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
[data-cove-menu]:not(#_):not(#_)>button::before{content:"";flex:none;width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-cove-menu]:not(#_):not(#_)>button:not([data-icon])::before{display:none}
[data-cove-menu]:not(#_):not(#_)>button:active{background:var(--ui-primary);color:var(--ui-on-primary)}
[data-cove-menu]:not(#_):not(#_)>button:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:-3px}
[data-cove-menu]:not(#_):not(#_)>button[data-tone="danger"]:not(:active){color:var(--cove-bad)}
[data-cove-menu]:not(#_):not(#_)>button:disabled{opacity:.45;pointer-events:none}
[data-cove-menu]:not(#_):not(#_)>hr{margin:5px 13px;border:0;border-top:1px solid var(--ui-line)}
${holdStyle}
[data-cove-menu]:not(#_):not(#_){min-width:240px;border-radius:32px;padding:8px;box-shadow:0 0 0 6px var(--ui-bg),var(--cove-high)}
[data-cove-menu]:not(#_):not(#_)>button{min-height:52px;border-radius:26px;font-weight:600;padding:0 20px 0 16px}`);

  class Menu extends UI {
    static observedAttributes = ["open", "label", "hold"];
    build() {
      // The one component that moves the app's buttons: into its list, once. Ids and listeners stay.
      this.box = this.part("div", "menu-list", { role: "menu", "data-ui-holds": "", "data-cove-menu": "" });
      this.append(this.box);
      this.take();
      this.motion = over(this.box, { away: () => this.closed(), rest: { clipPath: "inset(-60px round 80px)", opacity: 1 }, time: 400, inside: () => (this._above ? [...this.box.children].reverse() : [...this.box.children]), dismiss: (why) => { this._why = why; this.open = false; } });
      this.addEventListener("click", (e) => {
        const item = e.target.closest?.("button[value]");
        if (item && this.box.contains(item)) {
          this.open = false;
          this.tell("change", { value: item.value });
        } else if (!this.hold && (e.target === this || this.opener?.contains(e.target))) this.open = !this.open;
      });
      holdMenu(this);
      this.box.addEventListener("keydown", (e) => {
        const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        const all = [...this.box.querySelectorAll("button:not(:disabled)")];
        all[(all.indexOf(doc.activeElement) + by + all.length) % all.length]?.focus();
      });
    }
    take() {
      this.box.replaceChildren(...[...this.children].filter((el) => el.matches("button[value],hr")));
      this.opener = [...this.children].find((el) => el !== this.box);
      this.opener?.setAttribute("aria-haspopup", "menu");
    }
    mended() { this.take(); }
    /** As small as the opener, in the corner beside it. */
    closed() {
      const at = (this.opener || this).getBoundingClientRect(), box = this.box, w = Math.max(0, box.offsetWidth - at.width), h = Math.max(0, box.offsetHeight - at.height), right = box.style.transformOrigin.startsWith("88");
      return { clipPath: `inset(${this._above ? h : 0}px ${right ? 0 : w}px ${this._above ? 0 : h}px ${right ? w : 0}px round 22px)`, opacity: 0 };
    }
    /** Below the opener if it fits, above if not, and it grows out of that corner. */
    place() {
      const at = this.hold && this._finger || (this.opener || this).getBoundingClientRect();
      const w = this.box.offsetWidth, h = this.box.offsetHeight;
      const right = at.left + at.width / 2 > innerWidth / 2;
      const top = bar("top") + 12, end = innerHeight - bar("bottom") - 12;
      const above = at.bottom + 8 + h > end && at.top - 8 - h > top;
      const x = Math.min(innerWidth - w - 12, Math.max(12, right ? at.right - w : at.left));
      const y = Math.min(end - h, Math.max(top, above ? at.top - 8 - h : at.bottom + 8));
      Object.assign(this.box.style, { left: `${x}px`, top: `${y}px`, transformOrigin: `${right ? "88%" : "12%"} ${above ? "100%" : "0%"}` });
      this._above = above;
    }
    draw() {
      this.box.setAttribute("aria-label", this.label || "Menu");
      this.box.querySelectorAll("button").forEach((el) => { el.type = "button"; el.setAttribute("role", "menuitem"); if (el.dataset.icon) setIcon(el, el.dataset.icon); });
      this.opener?.setAttribute("aria-expanded", this.open);
      if (this.open === this.motion.shown) return;
      if (this.open) {
        this.box.toggleAttribute("data-shown", true);
        try { this.box.showPopover?.(); } catch { /* already in front */ }
        this.place();
        this.motion.show();
        this.tell("open");
      } else {
        const why = this._why || "choice";
        this._why = "";
        this.motion.hide(why);
        this.tell("close", { why });
      }
    }
  }
  reflect(Menu, ["label"], ["open", "hold"]);
  define("ui-menu", Menu);
})();
