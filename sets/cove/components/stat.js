/* Banava UI, Cove set. <ui-stat> 1.0.2. How to use it: spec/notes/stat.md */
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
  /* roll */
  /** Writes a figure. A number counts to its new value; the element has the new one at once, for whoever reads it, and shows the count over it. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    cancelAnimationFrame(el._count);
    delete el.dataset.coveCount;
    el.style.minWidth = "";
    if (!was || calm.matches || !el.animate) return;
    const NUMBER = /\d[\d.,\s\u00a0\u202f]*\d|\d/, a = NUMBER.exec(was), b = NUMBER.exec(text), of = (m) => Number(m[0].replace(/[\s\u00a0\u202f]/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));
    const same = a && b && was.replace(a[0], "") === text.replace(b[0], "");
    if (!same || !(Math.abs(of(a) - of(b)) > 1)) {
      el.style.display = "inline-block";
      el.animate([{ transform: `translateY(${up ? 32 : -32}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: EASE });
      return;
    }
    const from = of(a), to = of(b), places = (/[.,](\d{1,2})$/.exec(b[0]) || ["", ""])[1].length, start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 620);
      if (k >= 1) { delete el.dataset.coveCount; el.style.minWidth = ""; return; }
      const shown = el.dataset.coveCount = text.replace(b[0], (from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places }));
      el.style.minWidth = `${shown.length * .98}ch`; // what stands beside it keeps clear of a longer count
      el._count = requestAnimationFrame(step);
    };
    step(start);
  };
  /* end roll */
  /* fit */
  // Text that doesn't fit gets smaller, goes to more lines or ends in "…". It is never cut without a sign.
  const buttonFit = `ui-button{flex-shrink:0;max-width:100%;white-space:normal;text-align:center;overflow-wrap:break-word}
/* A wide one makes room for its neighbours; a short label stays on one line however the app sizes it. */
ui-button[wide]{flex-shrink:1}
ui-button[data-short]{min-width:fit-content}
ui-button>[data-words]{min-width:0;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.35;pointer-events:none}
/* In a narrow box the words take the room that balances the side part. */
ui-button[side][wide]{padding-left:clamp(8px,calc(50% - 40px),calc(var(--_side,54px) + 16px))}`;
  const chipFit = `ui-chip{max-width:100%;flex-shrink:0;white-space:normal;overflow-wrap:break-word}
ui-chip>[data-words]{min-width:0;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow-wrap:anywhere;line-height:1.35;pointer-events:none}
ui-chip>[data-ui="remove"]{flex:none}`;
  // A tile's figure, and its unit, shrink to the tile's width; at the smallest size they go on to a next line.
  const statFit = `ui-stat{min-width:0}
ui-stat>[data-ui="figure"]{justify-self:stretch;min-width:0;flex-wrap:wrap}
ui-stat [data-long]{min-width:0;white-space:normal;overflow-wrap:anywhere}`;

  /** Calls again, before the next frame, when what el shows or the room it has may have changed. */
  const refit = (el, again) => {
    let waiting = false;
    const later = () => { if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; again(el); }); };
    new ResizeObserver(later).observe(el);
    new MutationObserver(later).observe(el, { childList: true, characterData: true, subtree: true });
    doc.fonts?.ready.then(later);
  };
  /**
   * Puts the app's words in a box of their own, which can end in "…", once they need more than so many
   * lines. Words that fit are left as they are. A tap still arrives at el itself.
   */
  const clampWords = (el, lines) => {
    if (el.querySelector(":scope>[data-words]")) return;
    const own = [...el.childNodes].filter((node) => !node.dataset?.ui), range = doc.createRange(), rects = [];
    for (const node of own) { if (!node.textContent.trim()) continue; range.selectNodeContents(node); rects.push(...[...range.getClientRects()].filter((r) => r.width)); }
    if (!rects.length) return;
    let count = 0, below = -Infinity;
    for (const r of rects.sort((a, b) => a.top - b.top)) if (r.top > below) { count++; below = r.top + r.height / 2; }
    if (count <= lines) return;
    const box = doc.createElement("span");
    box.setAttribute("data-words", "");
    own[0].before(box);
    box.append(...own);
  };
  const fitFigure = (el) => {
    const figure = el.querySelector(':scope>[data-ui="figure"]');
    for (const one of figure.children) {
      one.style.fontSize = "";
      one.removeAttribute("data-long");
      const room = figure.clientWidth;
      for (let i = 0; room && i < 2 && one.offsetWidth > room; i++) {
        const size = parseFloat(getComputedStyle(one).fontSize);
        one.style.fontSize = `${Math.max(14, Math.floor(size * room / one.offsetWidth * 10) / 10)}px`;
      }
      if (room && one.offsetWidth > room) one.setAttribute("data-long", "");
    }
  };
  /* end fit */
  /* component */

  // A flat card with a large figure, its unit in grey at the same height, and for some values a row of capsules, on a white field beside it where the card is wide; the last one is in
  // the accent.
  style("cove-stat", `
ui-stat{position:relative;display:grid;align-content:start;gap:7px;box-sizing:border-box;min-width:0;padding:17px 18px 16px;border-radius:36px;background:var(--cove-top);color:var(--ui-ink);font:500 max(14px,calc(var(--ui-text)*.9375))/1.25 var(--ui-font);overflow:hidden}
ui-stat>[data-ui="top"]{display:flex;align-items:center;gap:8px;font-size:var(--ui-text)}
ui-stat>[data-ui="top"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-stat[icon]>[data-ui="top"]::before{content:"";flex:none;width:20px;height:20px;margin-left:-1px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-stat>[data-ui="figure"]{display:flex;align-items:baseline;gap:5px;white-space:nowrap}
ui-stat [data-ui="value"]{font:450 35px/1.15 var(--ui-font);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
ui-stat [data-ui="unit"]{color:var(--cove-quiet);font-size:calc(var(--ui-text)*1.0625)}
ui-stat>[data-ui="change"]{justify-self:start;display:inline-flex;align-items:center;gap:5px;color:var(--cove-quiet);font-variant-numeric:tabular-nums}
ui-stat>[data-ui="change"]:empty,ui-stat [data-ui="unit"]:empty{display:none}
ui-stat>[data-ui="change"][data-tone="good"]{color:var(--cove-good)}
ui-stat>[data-ui="change"][data-tone="bad"]{color:var(--cove-bad)}
ui-stat>[data-ui="change"][data-way]::before{content:"";width:8px;height:8px;box-sizing:border-box;margin:3px 3px 0 1px;border:solid currentColor;border-width:1.75px 0 0 1.75px;border-radius:1px;rotate:45deg}
ui-stat>[data-ui="change"][data-way="down"]::before{rotate:225deg;margin-top:-4px}
ui-stat>svg{display:block;width:100%;height:38px;margin-top:5px;overflow:visible}
ui-stat path{fill:none;stroke:var(--cove-rest);stroke-width:5px;stroke-linecap:round;vector-effect:non-scaling-stroke}
ui-stat path:last-child{stroke:var(--cove-live)}
ui-stat[data-many] path{stroke-width:3.5px}
ui-stat{padding:19px 20px 18px;border-radius:34px;gap:6px}
ui-stat>[data-ui="top"]{font-weight:600;letter-spacing:-.01em}
ui-stat [data-ui="value"]{font:450 40px/1.12 var(--ui-font);letter-spacing:-.055em}
ui-stat [data-ui="unit"]{font:450 24px/1 var(--ui-font);letter-spacing:-.04em}
ui-stat>[data-ui="change"]{font-weight:600}
ui-stat>svg{height:44px;margin-top:8px}
ui-stat path{stroke-width:9px}
ui-stat path:last-child{stroke:var(--ui-accent)}
ui-stat[data-many] path{stroke-width:3.5px}
ui-stat:not([icon],[change],[values]){justify-items:center;align-content:center;gap:0;min-height:84px;padding:12px 14px;border-radius:42px;text-align:center}
ui-stat:not([icon],[change],[values])>[data-ui="top"]{order:2;max-width:100%;font-size:15px;color:var(--cove-quiet)}
ui-stat:not([icon],[change],[values])>[data-ui="figure"]{justify-content:center}
ui-stat:not([icon],[change],[values]) [data-ui="value"]{font-size:32px}
ui-stat:not([icon],[change],[values]) [data-ui="unit"]{font-size:21px}
ui-stat[data-wide]:has(>svg){grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);column-gap:14px;grid-template-rows:auto 1fr auto auto;min-height:168px;padding:12px 12px 12px 20px;border-radius:36px}
ui-stat[data-wide]:has(>svg)>[data-ui="top"]{padding-top:8px;font:500 20px/1.2 var(--ui-font);letter-spacing:-.03em}
ui-stat[data-wide]:has(>svg)>[data-ui="top"]>span{white-space:normal}
ui-stat[data-wide]:has(>svg)>[data-ui="figure"]{grid-row:3}
ui-stat[data-wide]:has(>svg)>[data-ui="change"]{grid-row:4;margin-bottom:6px}
ui-stat[data-wide]>svg{grid-area:1/2/-1/3;box-sizing:border-box;height:100%;margin:0;padding:22px 16px 14px;border-radius:28px;background:var(--cove-up)}
ui-stat[data-wide]:not([data-many]) path{stroke-width:11px}
ui-stat[data-wide]>svg path:not(:last-child){stroke:color-mix(in srgb,var(--ui-ink) 32%,var(--cove-up))}
${statFit}`);

  class Stat extends UI {
    static observedAttributes = ["label", "value", "unit", "change", "icon", "values", "tone"];
    get value() { return this.getAttribute("value") ?? ""; }
    set value(value) { this.setAttribute("value", value); }
    get values() { return this.hasAttribute("values") ? this.getAttribute("values").split(",").map((v) => Number(v) || 0) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    build() {
      refit(this, fitFigure);
      this.setAttribute("role", "group");
      this.top = this.part("div", "top");
      this.labelText = doc.createElement("span");
      this.top.append(this.labelText);
      const figure = this.part("div", "figure");
      this.number = this.part("span", "value");
      this.unitText = this.part("span", "unit");
      figure.append(this.number, this.unitText);
      this.moved = this.part("div", "change");
      this.append(this.top, figure, this.moved);
      // Wide enough for the values to stand beside the figure.
      const wide = () => this.toggleAttribute("data-wide", this.offsetWidth > 270);
      wide();
      if (globalThis.ResizeObserver) new ResizeObserver(wide).observe(this);
    }
    draw(name) {
      this.setAttribute("aria-label", this.label);
      this.labelText.textContent = this.label;
      setIcon(this.top, this.icon);
      // A plain number is written the way the reader's language writes it; anything else stays as it is.
      const text = /^-?\d+(\.\d+)?$/.test(this.value) ? Number(this.value).toLocaleString() : this.value;
      const size = parseFloat(this.value) || 0;
      roll(this.number, text, size >= (this._was ?? size));
      this._was = size;
      this.unitText.textContent = this.unit;
      const change = this.change.trim();
      const way = /^[-−]/.test(change) ? "down" : /^\+/.test(change) ? "up" : "";
      this.moved.textContent = change.replace(/^[-−+]\s*/, "");
      if (way) this.moved.setAttribute("aria-label", `${way} ${this.moved.textContent}`);
      this.moved.dataset.way = way;
      if (!way) delete this.moved.dataset.way;
      this.moved.dataset.tone = this.tone || { up: "good", down: "bad" }[way] || "";
      if (name && name !== "values") return;
      this.querySelector(":scope>svg")?.remove();
      const values = this.values;
      if (values.length < 2) return;
      const low = Math.min(...values), high = Math.max(...values), span = high - low || 1;
      const points = values.map((v, i) => [(i + .5) / values.length * 100, 24 - (v - low) / span * 18]);
      const bars = (some) => some.map(([x, y]) => `M${x.toFixed(1)} 28V${y.toFixed(1)}`).join("");
      this.toggleAttribute("data-many", values.length > 10);
      this.insertAdjacentHTML("beforeend", `<svg data-ui="line" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="${bars(points.slice(0, -1))}"/><path d="${bars(points.slice(-1))}"/></svg>`);
      const svg = this.lastElementChild;
      if (!calm.matches && svg.animate) svg.animate([{ transform: "scaleY(.2)", transformOrigin: "0 100%", opacity: 0 }, { transform: "none", transformOrigin: "0 100%", opacity: 1 }], { duration: 620, easing: EASE });
    }
  }
  reflect(Stat, ["label", "unit", "change", "icon", "tone"]);
  define("ui-stat", Stat);
})();
