/* Banava UI, Cove set. <ui-row> 1.0.2. How to use it: spec/notes/row.md */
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
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const GIVE = "transition:scale .32s var(--cove-ease),background .22s,color .16s,box-shadow .2s", SHOWN = "outline:2.5px solid var(--ui-ink);outline-offset:3px";
  const look = {
    ac: "var(--cove-data)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--cove-edge)", line: "var(--ui-line)", quiet: "var(--cove-quiet)",
    slot: "var(--cove-slot)", well: "var(--cove-top)", page: "var(--cove-page)", mid: "var(--cove-edge)", good: "var(--cove-good)", warn: "var(--cove-warn)", bad: "var(--cove-bad)",
    ease: "var(--cove-ease)", time: ".5s", round: "26px", small: "16px", strong: 650, plain: 500,
    title: (px) => `font:500 ${px}px/1.2 var(--ui-font);letter-spacing:-.025em`,
    figure: (px) => `font:450 ${px}px/1 var(--ui-font);letter-spacing:-.045em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a flat piece; chosen, it is black. */
    key: (s, on) => `${s}{border-radius:26px;background:var(--cove-top);color:var(--ui-ink);font-weight:600;${GIVE}}${s}${on}{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:active{scale:.95;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:32px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650;${GIVE}}${s}:active{scale:.965;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** A small control beside other things: a circle. */
    knob: (s) => `${s}{border-radius:32px;background:var(--cove-top);color:var(--ui-ink);font-weight:600;${GIVE}}${s}:active{scale:.92;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:26px;color:inherit;${GIVE}}${s}:active{scale:.85;transition-duration:.08s}${s}:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:-2px}`,
    /** The frame of something you write in: grey on the page, white in a card. While you write, it has a black line round it. */
    box: (s, busy, wrong) => `${s}{border-radius:30px;background:var(--cove-top);box-shadow:inset 0 0 0 0 var(--ui-ink);transition:box-shadow .24s var(--cove-ease)}${busy}{box-shadow:inset 0 0 0 1.75px var(--ui-ink)}${wrong}{box-shadow:inset 0 0 0 2px var(--cove-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:32px;background:var(--cove-top)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:30px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:0 0 0 6px var(--ui-bg),var(--cove-high)}`,
    /** Something new comes in: it opens from a circle. */
    arrive: (el, time = 460, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ clipPath: "inset(0 calc(100% - 54px) 0 0 round 32px)", opacity: 0 }, { opacity: 1, offset: .25 }, { clipPath: "inset(0 round 32px)", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 17, thick: 23,
  };
  /* end look */
  /* more-row */
  // A picture at the start of a row in place of the icon.
  const pictureStyle = `
ui-row[src]:not([src=""])>[data-ui="icon"]{width:46px;height:46px;margin-right:14px;border-radius:${look.small};background:${look.slot} var(--_picture) center/cover no-repeat;-webkit-mask:none;mask:none}
ui-row>[data-start]{grid-area:1/1;margin-right:14px}
ui-row:has(>[data-start])>[data-ui="icon"]{display:none!important}
ui-row [data-ui="label"]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow-wrap:break-word}
ui-row>[data-ui="value"]{min-width:0;overflow:hidden;text-overflow:ellipsis;padding-block:.25em;margin-block:-.25em}
/* A long list's rows are all one height. */
ui-long-list ui-row [data-ui="label"]{display:block;white-space:nowrap}`;
  /* end more-row */
  /* component */

  // A line of a list. Its icon stands in a white circle, and one that opens something ends in a round arrow. Pull it to the left
  // and its actions open beside it as circles and capsules.
  style("cove-row", `
ui-row{--_n:1;position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;box-sizing:border-box;min-height:64px;padding:10px 18px;overflow:hidden;color:var(--ui-ink);font:500 var(--ui-text)/1.25 var(--ui-font);touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;isolation:isolate;transition:--_pull .4s var(--cove-ease)}
ui-row+ui-row{background:linear-gradient(var(--ui-line) 0 0) 50% 0/100% 1px no-repeat}
ui-row[data-drag]{transition:none}
ui-row[data-pulled]>:not([data-swipe]){translate:calc(var(--_pull)*-1) 0}
ui-row[data-pulled]>[data-ui="text"]{translate:calc(min(var(--_pull),var(--_shift))*-1) 0;max-width:calc(var(--_wide) - var(--_pull) - 36px)}
ui-row[open]>[data-ui="value"]{opacity:0}
ui-row[pressable]{cursor:pointer}
ui-row[pressable]::before{content:"";position:absolute;z-index:-1;inset:5px 7px 4px;border-radius:26px;background:var(--cove-slot);opacity:0;transition:opacity .28s;pointer-events:none}
ui-row[pressable]:active::before{opacity:1;transition-duration:.04s}
ui-row:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:-3px;border-radius:28px}
ui-row>[data-ui="icon"]{grid-column:1;width:23px;height:23px;margin-right:14px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-ui="text"]{grid-column:2;display:grid;gap:2px}
ui-row [data-ui="label"]{font-size:calc(var(--ui-text)*1.0625);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-row [data-ui="note"]{color:var(--cove-quiet);font-size:max(14px,calc(var(--ui-text)*.9375));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-row [data-ui="note"]:empty,ui-row>[data-ui="value"]:empty{display:none}
ui-row>[data-ui="value"]{grid-column:3;margin-left:12px;font-size:calc(var(--ui-text)*1.0625);font-variant-numeric:tabular-nums;white-space:nowrap}
ui-row>[data-end]{grid-column:4;margin-left:14px}
ui-row>[data-swipe]{all:unset;position:absolute;z-index:1;top:7px;bottom:7px;right:calc(var(--_pull)/var(--_n)*var(--_i) + 7px);width:max(0px,calc(var(--_pull)/var(--_n) - 7px));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;overflow:hidden;visibility:hidden;border-radius:26px;background:var(--cove-slot);color:var(--ui-ink);font:500 14px/1 var(--ui-font);cursor:pointer;white-space:nowrap}
ui-row[data-pulled]>[data-swipe]{visibility:visible}
ui-row>[data-swipe]::before{content:"";width:21px;height:21px;flex:none;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row>[data-swipe="danger"]{background:var(--ui-bad);color:var(--ui-surface)}
ui-row>[data-swipe]:active{scale:.95}
${pictureStyle}
@media (prefers-reduced-motion:reduce){ui-row,ui-row::before{transition:none!important}}
ui-row{min-height:74px;padding:11px 18px 11px 14px;letter-spacing:-.01em}
ui-row+ui-row{background:linear-gradient(var(--ui-line) 0 0) 0 0/100% 1.5px no-repeat}
ui-row>[data-ui="icon"]{width:50px;height:50px;border-radius:50%;background:var(--cove-top);-webkit-mask:none;mask:none;display:grid;place-items:center}
ui-row>[data-ui="icon"]::before{content:"";width:23px;height:23px;background:var(--ui-ink);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-row[src]:not([src=""])>[data-ui="icon"]{width:50px;height:50px;border-radius:50%}
ui-row[src]:not([src=""])>[data-ui="icon"]::before{content:none}
ui-row:not([icon],[src]):not(:has(>[data-start])){padding-left:20px}
ui-row [data-ui="label"]{font-weight:650}
ui-row>[data-ui="value"]{font-weight:600;font-variant-numeric:normal}
ui-row[pressable]:not([value]):not(:has(>[data-end]))::after{content:"";grid-column:4;width:44px;height:44px;margin-left:12px;border-radius:50%;background:var(--cove-arrow) center/20px no-repeat var(--cove-top);transition:scale .32s var(--cove-ease)}
ui-row[pressable]:active::after{scale:.88}
ui-row[data-pulled]::after{visibility:hidden}
ui-row>[data-swipe]{border-radius:32px;font-weight:600;background:var(--cove-top)}`);

  const SLOT = 84;

  class Row extends UI {
    static observedAttributes = ["label", "note", "icon", "value", "pressable", "open", "src"];
    get actions() { return [...this.children].filter((el) => el.hasAttribute("data-swipe")); }
    build() {
      this.tile = this.part("span", "icon", { "aria-hidden": "true" });
      const text = this.part("span", "text");
      this.labelText = this.part("span", "label");
      this.noteText = this.part("span", "note");
      this.valueText = this.part("span", "value");
      text.append(this.labelText, this.noteText);
      this.prepend(this.tile, text, this.valueText);
      this.swipe();
      // One that joins a list already on show comes in from above. A list written anew just stands there.
      if (!calm.matches && this.animate && [...this.parentElement.children].some((el) => el !== this && el._stood)) {
        const h = this.offsetHeight;
        this.animate([{ height: 0, minHeight: 0, paddingBlock: 0, opacity: 0 }, { height: `${h}px`, minHeight: `${h}px`, opacity: 1 }], { duration: 380, easing: EASE });
      }
      requestAnimationFrame(() => { this._stood = true; });
      this.addEventListener("click", (e) => {
        const action = this.actions.find((el) => el.contains(e.target));
        if (action) { this.open = false; return; }
        // A tap anywhere on a row that ends in a switch or a checkbox turns it.
        const end = this.querySelector(":scope > [data-end]") || (!this.pressable && this.querySelector(":scope > [data-start]"));
        if (end && !e.target.closest("[data-start],[data-end]") && end.matches("ui-switch,ui-checkbox,ui-radio")) end.click();
      });
      this.addEventListener("contextmenu", (e) => { if (this.actions.length) { e.preventDefault(); this.open = true; } });
      this.addEventListener("keydown", (e) => {
        if (e.target !== this) { if (e.key === "Escape" && this.open) { e.stopPropagation(); this.open = false; this.focus(); } return; }
        if ((e.key === "Enter" || e.key === " ") && this.pressable) { e.preventDefault(); if (!e.repeat) this.click(); }
        else if (e.key === "ArrowLeft" && this.actions.length) { this.open = true; this.actions[0].focus(); }
        else if ((e.key === "ArrowRight" || e.key === "Escape") && this.open) { e.stopPropagation(); this.open = false; }
      });
    }
    /** Pull left to see the actions. A long pull runs the last one. */
    swipe() {
      let from = null, base = 0, pull = 0, last = 0, speed = 0, time = 0;
      const set = (px) => { pull = px; this.toggleAttribute("data-pulled", px > 0); this.style.setProperty("--_pull", `${px}px`); };
      this.addEventListener("pointerdown", (e) => {
        if (!this.actions.length || e.target.closest("[data-swipe],[data-start],[data-end]") || e.button) return;
        from = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
        base = this.open ? this.actions.length * SLOT : 0;
        last = e.clientX; time = e.timeStamp; speed = 0;
      });
      this.addEventListener("pointermove", (e) => {
        if (!from || e.pointerId !== from.id) return;
        const x = from.x - e.clientX;
        if (!from.on) {
          if (Math.abs(x) < 8 || Math.abs(x) < Math.abs(e.clientY - from.y)) return;
          from.on = true;
          this.measure();
          this.setPointerCapture(e.pointerId);
          this.toggleAttribute("data-drag", true);
        }
        speed = (last - e.clientX) / Math.max(1, e.timeStamp - time);
        last = e.clientX; time = e.timeStamp;
        const want = base + x;
        set(want < 0 ? 0 : want);
      });
      const end = (e) => {
        if (!from || e.pointerId !== from.id) return;
        const dragged = from.on;
        from = null;
        if (!dragged) return;
        this.toggleAttribute("data-drag", false);
        const eat = (click) => { click.stopImmediatePropagation(); click.preventDefault(); };
        this.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => this.removeEventListener("click", eat, true), 60);
        if (e.type === "pointerup" && pull > this.offsetWidth * .68) {
          const action = this.actions.at(-1);
          setTimeout(() => action.click(), 80);
          this.settle(false);
        } else this.settle(speed > .35 || (speed > -.35 && pull > SLOT * this.actions.length * .5));
      };
      this.addEventListener("pointerup", end);
      this.addEventListener("pointercancel", end);
    }
    /** The label stays in view while the rest moves out, so you see what you're about to delete. */
    measure() {
      this.style.setProperty("--_wide", `${this.offsetWidth}px`);
      this.style.setProperty("--_shift", this.tile.hidden ? "0px" : "64px");
    }
    settle(open) {
      if (this.open !== open) this.open = open; else this.place();
      this.tell("swipe", { open });
    }
    place() {
      const px = this.open ? this.actions.length * SLOT : 0;
      if (px) { this.measure(); this.toggleAttribute("data-pulled", true); }
      else setTimeout(() => { if (!this.open) this.toggleAttribute("data-pulled", false); }, calm.matches ? 0 : 400);
      this.style.setProperty("--_pull", `${px}px`);
    }
    /** Closes the gap, then takes the row off the page. Await it before you redraw the list. */
    async leave() {
      if (!calm.matches && this.animate) {
        const h = this.offsetHeight;
        await this.animate([{ height: `${h}px`, minHeight: `${h}px`, opacity: 1 }, { height: `${h}px`, minHeight: `${h}px`, opacity: 0, offset: .35 }, { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 }], { duration: 400, easing: EASE }).finished.catch(() => {});
      }
      this.remove();
    }
    draw(name) {
      this.labelText.textContent = this.getAttribute("label") || "";
      this.noteText.textContent = this.getAttribute("note") || "";
      this.valueText.textContent = this.getAttribute("value") || "";
      this.tile.hidden = !this.icon && !this.src;
      this.tile.style.display = this.tile.hidden ? "none" : "";
      setIcon(this.tile, this.icon);
      if (this.src) this.tile.style.setProperty("--_picture", `url(${JSON.stringify(new URL(this.src, doc.baseURI).href)})`);
      const actions = this.actions;
      this.style.setProperty("--_n", actions.length || 1);
      actions.forEach((el, i) => {
        el.style.setProperty("--_i", actions.length - 1 - i);
        el.tabIndex = this.open ? 0 : -1;
        setIcon(el, el.dataset.icon);
      });
      if (this.pressable) this.setAttribute("role", "button");
      if (this.pressable || actions.length) this.tabIndex = 0;
      if (name === undefined || name === "open") this.place();
      if (name === "open" && this.open && this.parentElement) {
        for (const other of this.parentElement.querySelectorAll(":scope > ui-row[open]")) if (other !== this) other.open = false;
      }
    }
  }
  reflect(Row, ["label", "note", "icon", "value", "src"], ["pressable", "open"]);
  define("ui-row", Row);
})();
