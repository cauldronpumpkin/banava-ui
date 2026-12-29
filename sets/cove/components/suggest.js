/* Banava UI, Cove set. <ui-suggest> 1.0.1. How to use it: spec/notes/suggest.md */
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
  /* icons: close warn */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    warn: '<path d="M10.6 4.8L3.4 17.4A1.6 1.6 0 0 0 4.8 19.8h14.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.8a1.6 1.6 0 0 0-2.8 0zM12 9.5v4M12 16.7h.1"/>',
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
  /* suggest */
  // Suggestions while somebody types. The app's own <input> holds the text; the suggestions come from a <datalist> in it or from code.
  const suggestStyle = `
ui-suggest{position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-suggest>[data-ui="label"]{display:block;margin:0 3px 5px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-suggest>[data-ui="label"]:empty{display:none}
ui-suggest>[data-ui="room"]{position:relative;z-index:0;display:flex;flex-wrap:wrap;align-items:center;gap:7px;box-sizing:border-box;min-height:56px;padding:6px 9px;cursor:text}
ui-suggest [data-ui="box"]{position:absolute;z-index:-1;inset:0}
ui-suggest>input{all:unset;position:absolute;z-index:1;left:var(--_x,9px);top:var(--_y,6px);box-sizing:border-box;width:var(--_w,calc(100% - 18px));height:44px;padding:0 8px;color:var(--ui-ink);caret-color:${look.ac};font:${look.plain} max(16px,calc(var(--ui-text)*1.0625))/1.35 var(--ui-font);overflow:hidden;text-overflow:ellipsis}
ui-suggest>input::placeholder{color:${look.quiet};opacity:1}
ui-suggest>input:disabled{opacity:.45}
ui-suggest>input::-webkit-calendar-picker-indicator,ui-suggest>input::-webkit-search-cancel-button{display:none!important}
ui-suggest [data-ui="hold"]{flex:1 1 110px;height:44px}
ui-suggest [data-ui="tag"]{all:unset;position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;max-width:100%;height:44px;padding:0 9px 0 14px;font-size:max(15px,calc(var(--ui-text)*.9375));font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-suggest [data-ui="tag"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-suggest [data-ui="tag"]::before{content:"";order:1;flex:none;width:17px;height:17px;${SIGN}}
${look.key('ui-suggest [data-ui="tag"]', "[data-never]")}
${look.box('ui-suggest [data-ui="box"]', 'ui-suggest:focus-within [data-ui="box"]', 'ui-suggest[error]:not([error=""]) [data-ui="box"]')}
ui-suggest>[data-ui="help"]{margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-suggest>[data-ui="help"]:empty{display:none}
ui-suggest[error]:not([error=""])>[data-ui="help"]{color:${look.bad};font-weight:600}
ui-suggest[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;${SIGN}}
ui-suggest>[data-ui="list"]{display:none;position:fixed;z-index:75;inset:auto;margin:0;box-sizing:border-box;padding:6px;overflow:hidden auto;overscroll-behavior:contain;font:500 calc(var(--ui-text)*1.0625)/1.25 var(--ui-font);outline:0}
ui-suggest>[data-ui="list"][data-shown]{display:block}
ui-suggest>[data-ui="list"]::backdrop{background:transparent}
${look.float('ui-suggest>[data-ui="list"]')}
ui-suggest [data-ui="list"]>button{all:unset;position:relative;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:12px;width:100%;min-height:50px;padding:7px 14px;border-radius:${look.small};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-suggest [data-ui="list"]>button>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-suggest [data-ui="list"]>button b{font-weight:800;text-decoration:underline 1.5px;text-underline-offset:3px}
ui-suggest [data-ui="list"]>button>small{font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:400;opacity:.86}
ui-suggest [data-ui="list"]>button[aria-selected="true"],ui-suggest [data-ui="list"]>button:active{background:color-mix(in srgb,currentColor 14%,transparent)}
@media (prefers-reduced-motion:reduce){ui-suggest *,ui-suggest *::after{transition:none!important}}`;

  class SharedSuggest extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error", "multiple", "free"];
    get input() { return this.querySelector(":scope>input"); }
    build() {
      this._values = this._values || [];
      this.labelText = this.part("label", "label");
      this.room = this.part("div", "room");
      this.hold = this.part("span", "hold");
      this.room.append(this.part("span", "box", { "aria-hidden": "true" }), this.hold);
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.list = this.part("div", "list", { role: "listbox" });
      if (this.list.showPopover) this.list.popover = "manual";
      this.prepend(this.labelText, this.room);
      this.append(this.help, this.list);
      this.room.addEventListener("click", (e) => {
        const tag = e.target.closest('[data-ui="tag"]');
        if (!tag) return this.input.focus();
        this.values = this._values.filter((value) => value !== tag.dataset.value);
        this.tell("change", { values: this.values });
      });
      // The keyboard stays up while a suggestion is tapped.
      this.list.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); });
      this.list.addEventListener("click", (e) => { const item = e.target.closest("button"); if (item) this.pick(item._option); });
      // With several, the text is only a search: its own change says nothing.
      this.addEventListener("change", (e) => { if (this.multiple && e.target === this.input) e.stopImmediatePropagation(); });
      const follow = () => { if (this.shown) this.place(); };
      addEventListener("scroll", follow, { capture: true, passive: true });
      addEventListener("resize", follow);
      globalThis.visualViewport?.addEventListener("resize", follow);
      doc.addEventListener("pointerdown", (e) => { if (this.shown && !this.contains(e.target)) this.hide(); }, true);
      if (globalThis.ResizeObserver) new ResizeObserver(() => this.fit()).observe(this.room);
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      const words = this.querySelector(":scope>datalist");
      if (words && input.getAttribute("list") === words.id) input.removeAttribute("list"); // Or the browser shows a list of its own.
      input.autocomplete = "off";
      input.id ||= `ui-${Math.random().toString(36).slice(2, 9)}`;
      this.labelText.htmlFor = input.id;
      input.setAttribute("role", "combobox");
      input.setAttribute("aria-autocomplete", "list");
      input.addEventListener("input", () => this.look());
      input.addEventListener("focus", () => this.look());
      input.addEventListener("click", () => { if (!this.shown) this.look(); });
      input.addEventListener("blur", () => setTimeout(() => { if (!this.contains(doc.activeElement)) this.hide(); }, 120));
      input.addEventListener("keydown", (e) => {
        const all = [...this.list.children], at = all.findIndex((el) => el.getAttribute("aria-selected") === "true"), by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (by && all.length) {
          e.preventDefault();
          if (!this.shown) return this.look();
          const next = all[(at + by + all.length) % all.length];
          all.forEach((el) => el.setAttribute("aria-selected", el === next));
          next.scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter" && this.shown && all.length) {
          e.preventDefault();
          this.pick((all[at] || all[0])._option);
        } else if (e.key === "Enter" && this.multiple && this.free && input.value.trim()) {
          e.preventDefault();
          this.pick({ value: input.value.trim(), label: input.value.trim() });
        } else if (e.key === "Escape" && this.shown) { e.stopPropagation(); this.hide(); }
        else if (e.key === "Backspace" && !input.value && this._values.length) { this.values = this._values.slice(0, -1); this.tell("change", { values: this.values }); }
      });
    }
    /** The suggestions: texts, or { value, label, note }. Without any set by code, the <option>s of the datalist. */
    get options() { return this._options || [...this.querySelectorAll(":scope>datalist>option")].map((one) => ({ value: one.value, label: one.label || one.value, note: one.dataset.note || "" })); }
    set options(list) {
      this._options = [...(list || [])].map((one) => typeof one === "object" ? { ...one, value: String(one.value ?? one.label), label: String(one.label ?? one.value) } : { value: String(one), label: String(one) });
      if (this._ready) { this.draw(); if (doc.activeElement === this.input) this.look(); }
    }
    get values() { return [...(this._values || [])]; }
    set values(list) { this._values = [...new Set([...(list || [])].map(String))]; if (this._ready) this.draw(); }
    static plain(text) { return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(); }
    /** What fits the text so far: first what begins with it, then what has it at the start of a word, then anywhere. */
    look() {
      const typed = this.input.value.trim(), plain = SharedSuggest.plain(typed), taken = new Set(this.multiple ? this._values : []), exact = this.options.some((one) => one.label === typed && !this.multiple);
      const found = this.options.filter((one) => !taken.has(one.value)).map((one) => { const text = SharedSuggest.plain(one.label), at = text.indexOf(plain); return { one, at, rank: at === 0 ? 0 : at > 0 && /[\s\-(]/.test(text[at - 1]) ? 1 : 2 }; }).filter(({ at }) => at >= 0);
      if (typed) found.sort((a, b) => a.rank - b.rank);
      const items = (exact ? [] : found.slice(0, 40)).map(({ one, at }) => this.item(one, at, typed.length));
      if (this.multiple && this.free && typed && !taken.has(typed) && !found.some(({ one }) => SharedSuggest.plain(one.label) === plain)) { const own = this.item({ value: typed, label: typed }, -1, 0); own.firstElementChild.textContent = `Add "${typed}"`; items.push(own); }
      this.list.replaceChildren(...items);
      if (items.length && doc.activeElement === this.input) this.show(); else this.hide();
    }
    item(option, at, long) {
      const el = this.part("button", "option", { role: "option", tabindex: "-1", "aria-selected": "false" }), text = doc.createElement("span");
      el._option = option;
      el.value = option.value;
      if (at >= 0 && long) { const on = doc.createElement("b"); on.textContent = option.label.slice(at, at + long); text.append(option.label.slice(0, at), on, option.label.slice(at + long)); } else text.textContent = option.label;
      el.append(text);
      if (option.note) { const note = doc.createElement("small"); note.textContent = option.note; el.append(note); }
      return el;
    }
    get shown() { return this.list.hasAttribute("data-shown"); }
    show() {
      const fresh = !this.shown;
      this.list.toggleAttribute("data-shown", true);
      try { if (!this.list.matches(":popover-open")) this.list.showPopover?.(); } catch { /* already in front */ }
      this.input.setAttribute("aria-expanded", true);
      this.place();
      if (fresh) look.arrive(this.list, 240);
    }
    hide() {
      if (!this.shown) return;
      try { this.list.hidePopover?.(); } catch { /* already hidden */ }
      this.list.toggleAttribute("data-shown", false);
      this.input?.setAttribute("aria-expanded", false);
    }
    /** Under the box, or over it when the keyboard leaves more room there. */
    place() {
      const at = this.room.getBoundingClientRect(), view = globalThis.visualViewport, top = bar("top") + 10, end = (view ? view.offsetTop + view.height : innerHeight) - Math.max(10, bar("bottom") + 8);
      const under = end - at.bottom - 6, above = at.top - 6 - top, up = under < 160 && above > under, high = Math.min(320, Math.max(110, up ? above : under));
      Object.assign(this.list.style, { left: `${at.left}px`, width: `${at.width}px`, maxHeight: `${high}px`, top: up ? "auto" : `${at.bottom + 6}px`, bottom: up ? `${innerHeight - at.top + 6}px` : "auto" });
    }
    pick(option) {
      const input = this.input;
      if (this.multiple) {
        this.values = [...this._values, option.value];
        input.value = "";
        this.look();
        this.tell("change", { values: this.values });
      } else {
        input.value = option.label;
        this.hide();
        for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
        this.hide();
        this.tell("pick", { value: option.value, option });
      }
    }
    /** The input lies over the free end of the row of tags. */
    fit() {
      const at = this.hold, box = this.room;
      this.style.setProperty("--_x", `${box.offsetLeft + at.offsetLeft}px`);
      this.style.setProperty("--_y", `${box.offsetTop + at.offsetTop}px`);
      this.style.setProperty("--_w", `${at.offsetWidth}px`);
    }
    draw() {
      const input = this.input;
      if (!input) return;
      this.labelText.textContent = this.label;
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn");
      input.setAttribute("aria-invalid", !!this.error);
      for (const tag of [...this.room.querySelectorAll('[data-ui="tag"]')]) if (!this.multiple || !this._values.includes(tag.dataset.value)) tag.remove();
      if (this.multiple) for (const value of this._values) {
        if ([...this.room.children].some((el) => el.dataset.value === value)) continue;
        const tag = this.part("button", "tag"), text = doc.createElement("span");
        text.textContent = this.options.find((one) => one.value === value)?.label || value;
        tag.dataset.value = value;
        tag.setAttribute("aria-label", `Remove ${text.textContent}`);
        setIcon(tag, "close");
        tag.append(text);
        this.hold.before(tag);
      }
      this.fit();
    }
  }
  reflect(SharedSuggest, ["label", "hint", "error"], ["multiple", "free"]);
  /* end suggest */
  /* component */

  // A capsule that grows with black tags, and its suggestions on a grey card below.
  style("cove-suggest", suggestStyle + `
ui-suggest>[data-ui="label"]{font-weight:600}
ui-suggest>[data-ui="room"]{padding:7px 8px}
ui-suggest [data-ui="box"]{border-radius:28px}
ui-suggest [data-ui="tag"]{height:42px;border-radius:21px;font-weight:600;background:color-mix(in srgb,var(--ui-ink) 13%,var(--cove-top));box-shadow:none;animation:cove-grow .34s var(--cove-ease)}
ui-suggest [data-ui="tag"]::after{content:"";position:absolute;inset:-1px 0}
ui-suggest [data-ui="list"]>button{border-radius:24px;font-weight:600}
ui-suggest [data-ui="list"]>button b{font-weight:600;text-decoration:none}
ui-suggest [data-ui="list"]>button[aria-selected="true"],ui-suggest [data-ui="list"]>button:active{background:var(--ui-primary);color:var(--ui-on-primary)}
@media (prefers-reduced-motion:reduce){ui-suggest [data-ui="tag"]{animation:none}}
ui-suggest>[data-ui="label"]{font-weight:600}
ui-suggest [data-ui="box"]{border-radius:29px}
ui-suggest [data-ui="tag"]{background:var(--ui-primary);color:var(--ui-on-primary);height:44px;border-radius:22px}
ui-suggest [data-ui="list"]>button b{font-weight:800}
ui-suggest [data-ui="list"]>button{font-weight:500}`);

  class Suggest extends SharedSuggest {}
  define("ui-suggest", Suggest);
})();
