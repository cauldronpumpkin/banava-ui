/* Banava UI, Cove set. <ui-special-chart> 1.0.1. How to use it: spec/notes/special-chart.md */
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
  /* icons: info */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.3v4.7M12 8h.1"/>',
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
  /* tools */
  // Small helpers for the components after the first 54.
  const HIT = "all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation";
  const STILL = "-webkit-user-select:none;user-select:none";
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  /** A part with its attributes and what is in it. `icon` draws one of the set's icons. */
  const h = (tag, name, attrs, ...kids) => {
    const el = doc.createElement(tag);
    if (name) el.dataset.ui = name;
    if (tag === "button") el.type = "button";
    for (const key in attrs) if (key === "icon") setIcon(el, attrs[key]); else if (attrs[key] !== false && attrs[key] != null) el.setAttribute(key, attrs[key] === true ? "" : attrs[key]);
    el.append(...kids);
    return el;
  };
  const art = (name, box, inside = "") => {
    const el = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.dataset.ui = name;
    el.setAttribute("viewBox", box);
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = inside;
    return el;
  };
  const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const own = (el) => [...el.children].filter((one) => !one.dataset.ui);
  /** Draws again when the app adds, takes away or changes what it put inside. */
  const watch = (el, go = () => el.draw(), on = el) => {
    let due = 0;
    new MutationObserver((list) => {
      const mine = (node) => { const part = (node.nodeType === 1 ? node : node.parentElement)?.closest("[data-ui]"); return !!part && part !== el && el.contains(part); }, app = (node) => node.nodeType !== 8 && !node.dataset?.ui;
      if (!due && list.some((c) => !mine(c.target) && (c.type === "childList" ? [...c.addedNodes, ...c.removedNodes].some(app) : c.type === "attributes" ? c.target !== el : true))) { due = 1; queueMicrotask(() => { due = 0; go(); }); }
    }).observe(on, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src", "value", "data-value", "data-score", "data-votes", "data-at", "data-start", "data-end", "data-taken", "data-done", "data-part", "data-lat", "data-lng", "data-price", "data-count", "data-likes"] });
  };
  /** A finger that drags. A tap stays a tap: nothing is caught before it has moved a little, and a drag doesn't end as a tap. */
  const drag = (el, { down, move, up, slack = 5 }) => {
    let it = null;
    el.addEventListener("dragstart", (e) => e.preventDefault()); // a mouse would pick up a picture
    el.addEventListener("pointerdown", (e) => {
      if (e.button || it) return;
      const next = { x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, dx: 0, dy: 0, vx: 0, vy: 0, id: e.pointerId, time: e.timeStamp, target: e.target, moved: false };
      if (down?.(e, next) !== false) { it = next; for (const [what, how] of ways) addEventListener(what, how); }
    });
    const go = (e) => {
      if (!it || e.pointerId !== it.id) return;
      const ms = Math.max(1, e.timeStamp - it.time);
      it.vx = it.vx * .4 + (e.clientX - it.nx) / ms * .6; it.vy = it.vy * .4 + (e.clientY - it.ny) / ms * .6;
      it.time = e.timeStamp; it.nx = e.clientX; it.ny = e.clientY; it.dx = e.clientX - it.x; it.dy = e.clientY - it.y;
      if (!it.moved && Math.hypot(it.dx, it.dy) < slack) return;
      if (!it.moved) { it.moved = true; try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } }
      move?.(e, it);
    };
    const end = (e) => {
      if (!it || e.pointerId !== it.id) return;
      const was = it;
      it = null;
      for (const [what, how] of ways) removeEventListener(what, how);
      if (e.timeStamp - was.time > 90) was.vx = was.vy = 0;
      if (was.moved) {
        const eat = (c) => c.stopImmediatePropagation();
        el.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", eat, true), 60);
      }
      up?.(e, was, e.type === "pointercancel");
    };
    // On the window, because a quick finger is off a small thing before its first move arrives.
    const ways = [["pointermove", go], ["pointerup", end], ["pointercancel", end]];
  };
  const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const hrs = Math.floor(s / 3600), min = Math.floor(s / 60) % 60; return `${hrs ? `${hrs}:${String(min).padStart(2, "0")}` : min}:${String(s % 60).padStart(2, "0")}`; };
  const move = (el, frames, time = 420, more = {}) => calm.matches ? null : el.animate?.(frames, { duration: time, easing: look.ease.startsWith("var") ? getComputedStyle(el).getPropertyValue(look.ease.slice(4, -1)).trim() || "ease-out" : look.ease, ...more });
  /** Things that changed places travel there. Call it before the change; call what it gives after it. */
  const travel = (things) => {
    const from = new Map(things.map((el) => [el, el.getBoundingClientRect()]));
    return () => from.forEach((was, el) => { const now = el.getBoundingClientRect(), x = was.left - now.left, y = was.top - now.top; if (x || y) move(el, [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], 520); });
  };
  /** Colours of data that belong together: shades of one colour, never a rainbow. */
  const shade = (i, n) => n < 2 ? look.ac : `color-mix(in oklab,${look.ac} ${Math.round(100 - i * 72 / Math.max(1, n - 1))}%,${look.page})`;
  /* end tools */
  /* special-chart */
  // Charts for special jobs: radar, scatter, candles, funnel, treemap and flow. A tap on a part reads it.
  const specialChartStyle = `
ui-special-chart{position:relative;display:grid;gap:10px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-special-chart>[data-ui="head"]{display:flex;justify-content:space-between;align-items:baseline;gap:12px;min-height:26px}
ui-special-chart [data-ui="head"]>b{${look.title(20)}}
ui-special-chart [data-ui="head"]>span{color:${look.quiet};text-align:end}
ui-special-chart>svg{display:block;width:100%;overflow:visible;font:15px var(--ui-font)}
ui-special-chart text{fill:${look.quiet}}
ui-special-chart text[data-in]{fill:var(--ui-ink);font-size:16px;pointer-events:none}
ui-special-chart [data-part="grid"]{fill:none;stroke:${look.line};stroke-width:1.2}
ui-special-chart [data-i]{cursor:pointer;outline:0;transition:opacity .25s}
ui-special-chart [data-i]:focus-visible{stroke:var(--ui-ink);stroke-width:2.5}
ui-special-chart[data-some] [data-i]:not([data-on]){opacity:.5}
ui-special-chart [data-part="area"]{fill:${look.ac};fill-opacity:.16;stroke:${look.ac};stroke-width:2.5;stroke-linejoin:round}
ui-special-chart [data-part="area"][data-second]{fill:none;stroke:var(--ui-ink);stroke-width:2;stroke-dasharray:2 6;stroke-linecap:round}
ui-special-chart [data-part="dot"]{fill:${look.ac}}
ui-special-chart [data-part="up"]{fill:${look.page};stroke:${look.ac};stroke-width:2}
ui-special-chart [data-part="down"]{fill:var(--ui-ink);stroke:var(--ui-ink);stroke-width:2}
ui-special-chart [data-part="hit"]{fill:transparent}`;

  class SharedSpecialChart extends UI {
    static observedAttributes = ["type", "label", "unit", "x", "y", "max"];
    /**
     * radar: [{ name, value, second }] of `max`; scatter: [{ name, x, y, size }]; candles: [{ name, open, high, low, close }];
     * funnel and treemap: [{ name, value }]; flow: [{ from, to, value }]
     */
    get data() { if (this._data) return this._data; const own_ = this.querySelector(':scope>script[type="application/json"]'); try { return own_ ? JSON.parse(own_.textContent) : []; } catch { console.error("<ui-special-chart> can't read its data"); return []; } }
    set data(list) { this._data = list; if (this._ready) this.draw(); }
    build() {
      this.heading = h("b"); this.said = h("span", "", { "aria-live": "polite" }); this.append(h("div", "head", {}, this.heading, this.said));
      const tap = (e) => { const g = e.target.closest?.("[data-i]"); this.pick(g ? +g.dataset.i : -1); };
      this.addEventListener("click", tap); this.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(e); } });
    }
    n(v) { return `${(+v).toLocaleString()}${this.unit ? ` ${this.unit}` : ""}`; }
    pick(i) {
      if (i === this._on) i = -1;
      this._on = i; const d = this._list[i];
      this.flag("data-some", !!d); this.svg.querySelectorAll("[data-i]").forEach((g) => g.toggleAttribute("data-on", +g.dataset.i === i));
      this.said.textContent = d ? this._words(d) : this._rest || "";
      if (d) this.tell("change", { index: i, item: d });
    }
    draw() {
      const type = this.type || "radar", data = this._list = this.data, on = (i, words) => `data-i="${i}" role="button" tabindex="0" aria-label="${safe(words)}"`, cut = (s, n) => s.length > n ? `${s.slice(0, n - 1)}…` : s;
      let out = "", W = 340, H = 250; this._rest = ""; if (!data.length) return; this._words = (d) => `${d.name}: ${this.n(d.value)}`;
      if (type === "radar") {
        H = 290; const top = this.num("max", 0) || Math.max(...data.map((d) => Math.max(d.value, d.second || 0))), n = data.length, at = (i, p) => [170 + 104 * p * Math.sin(i / n * 2 * Math.PI), 146 - 104 * p * Math.cos(i / n * 2 * Math.PI)], poly = (f) => data.map((d, i) => at(i, f(d)).map((v) => v.toFixed(1)).join(" ")).join("L");
        for (const p of [.25, .5, .75, 1]) out += `<path data-part="grid" d="M${poly(() => p)}Z"/>`;
        data.forEach((d, i) => { const [x, y] = at(i, 1); out += `<path data-part="grid" d="M170 146L${x} ${y}"/>`; });
        if (data.some((d) => d.second != null)) out += `<path data-part="area" data-second d="M${poly((d) => (d.second || 0) / top)}Z"/>`;
        out += `<path data-part="area" d="M${poly((d) => d.value / top)}Z"/>`;
        data.forEach((d, i) => { const [x, y] = at(i, d.value / top), [a, b] = at(i, 1.13); out += `<g ${on(i, this._words(d))}><circle data-part="hit" cx="${x}" cy="${y}" r="20"/><circle data-part="dot" cx="${x}" cy="${y}" r="5"/><text x="${a}" y="${b + 5}" text-anchor="${Math.abs(a - 170) < 12 ? "middle" : a > 170 ? "start" : "end"}">${safe(d.name)}</text></g>`; });
        this._words = (d) => `${d.name}: ${this.n(d.value)}${d.second != null ? `, before ${this.n(d.second)}` : ""}`;
      } else if (type === "scatter" || type === "candles") {
        const nice = (lo, hi) => { const step = 10 ** Math.floor(Math.log10((hi - lo) / 3 || 1)), s = [1, 2, 5, 10].map((k) => k * step).find((k) => (hi - lo) / k <= 4.5); const a = Math.floor(lo / s) * s, b = Math.ceil(hi / s) * s; return { a, b, all: Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(6)) }; };
        const candle = type === "candles", ys = nice(Math.min(...data.map((d) => candle ? d.low : d.y)), Math.max(...data.map((d) => candle ? d.high : d.y))), xs = candle ? null : nice(Math.min(...data.map((d) => d.x)), Math.max(...data.map((d) => d.x))), left = 40, low = H - 44, X = (v) => left + (v - xs.a) / (xs.b - xs.a) * (W - left - 12), Y = (v) => low - (v - ys.a) / (ys.b - ys.a) * (low - 10);
        ys.all.forEach((v) => { out += `<path data-part="grid" d="M${left} ${Y(v)}H${W}"/><text x="${left - 8}" y="${Y(v) + 5}" text-anchor="end">${v.toLocaleString()}</text>`; });
        if (candle) {
          const s = (W - left) / data.length, w = Math.min(16, s * .56); data.forEach((d, i) => { const x = left + s * (i + .5), up = d.close >= d.open; out += `<g ${on(i, `${d.name}: ${d.open} to ${d.close}`)}><rect data-part="hit" x="${x - s / 2}" y="0" width="${s}" height="${low}"/><path d="M${x} ${Y(d.high)}V${Y(d.low)}" stroke="${up ? look.ac : "var(--ui-ink)"}" stroke-width="2" stroke-linecap="round"/><rect data-part="${up ? "up" : "down"}" x="${x - w / 2}" y="${Y(Math.max(d.open, d.close))}" width="${w}" height="${Math.max(2, Math.abs(Y(d.open) - Y(d.close)))}" rx="3.500"/></g>`; });
          [0, data.length >> 1, data.length - 1].forEach((i, k) => { if (data[i]) out += `<text x="${left + (W - left) / data.length * (i + .5)}" y="${low + 22}" text-anchor="${k === 2 ? "end" : k ? "middle" : "start"}">${safe(data[i].name)}</text>`; });
          this._words = (d) => `${d.name}: ${d.open} to ${d.close}`; this._rest = "outline up, solid down";
        } else {
          xs.all.forEach((v) => { out += `<text x="${X(v)}" y="${low + 22}" text-anchor="middle">${v.toLocaleString()}</text>`; });
          out += `<text x="${W}" y="${H - 2}" text-anchor="end">${safe(this.x)}</text>`;
          data.forEach((d, i) => { out += `<g ${on(i, `${d.name}: ${d.x}, ${d.y}`)}><circle data-part="hit" cx="${X(d.x)}" cy="${Y(d.y)}" r="18"/><circle data-part="dot" cx="${X(d.x)}" cy="${Y(d.y)}" r="${d.size || 6}" fill-opacity=".8" stroke="${look.page}" stroke-width="1.500"/></g>`; });
          this._words = (d) => `${d.name}: ${d.x} ${this.x}, ${d.y} ${this.y}`; this._rest = this.y;
        }
      } else if (type === "funnel") {
        const top = data[0]?.value || 1, high = 46, gap = 5; H = data.length * (high + gap); data.forEach((d, i) => { const w = Math.max(.05, d.value / top) * W; out += `<g ${on(i, `${d.name}: ${this.n(d.value)}`)}><rect data-part="hit" x="0" y="${i * (high + gap)}" width="${W}" height="${high}"/><rect x="${(W - w) / 2}" y="${i * (high + gap)}" width="${w}" height="${high}" rx="14" style="fill:color-mix(in oklab,${look.ac} ${Math.round(34 - i * 22 / Math.max(1, data.length - 1))}%,${look.page})"/><text data-in ${`${d.name} ${d.value}`.length * 8.6 > w ? `x="${(W + w) / 2 + 10}"` : `x="${W / 2}" text-anchor="middle"`} y="${i * (high + gap) + 28.5}">${safe(d.name)}  ${(+d.value).toLocaleString()}</text></g>`; });
        this._words = (d) => { const i = data.indexOf(d); return i ? `${Math.round(d.value / data[i - 1].value * 100)} % of ${data[i - 1].name.toLowerCase()}` : this.n(d.value); };
      } else if (type === "treemap") {
        const all = data.map((d, i) => ({ d, i, v: d.value })).sort((a, b) => b.v - a.v), sum = all.reduce((s, o) => s + o.v, 0), boxes = [];
        const cutUp = (list, x, y, w, H_) => { if (list.length === 1) { boxes.push({ ...list[0], x, y, w, h: H_ }); return; } const total = list.reduce((s, o) => s + o.v, 0); let acc = 0, k = 0; while (k < list.length - 1 && (acc + list[k].v <= total / 2 || !k)) acc += list[k++].v; const p = acc / total; if (w > H_) { cutUp(list.slice(0, k), x, y, w * p, H_); cutUp(list.slice(k), x + w * p, y, w * (1 - p), H_); } else { cutUp(list.slice(0, k), x, y, w, H_ * p); cutUp(list.slice(k), x, y + H_ * p, w, H_ * (1 - p)); } };
        cutUp(all, 0, 0, W, H); const big = all[0].v;
        boxes.forEach((b) => { out += `<g ${on(b.i, this._words(b.d))}><rect x="${b.x + 2}" y="${b.y + 2}" width="${b.w - 4}" height="${b.h - 4}" rx="12" style="fill:color-mix(in oklab,${look.ac} ${Math.round(8 + 28 * b.v / big)}%,${look.page})"/>${b.w > 54 && b.h > 30 ? `<text data-in x="${b.x + 13}" y="${b.y + 25}">${safe(cut(b.d.name, Math.floor((b.w - 18) / 7.8)))}</text>${b.h > 54 ? `<text x="${b.x + 13}" y="${b.y + 44}" style="fill:var(--ui-ink)">${Math.round(b.v / sum * 100)} %</text>` : ""}` : ""}</g>`; });
      } else if (type === "flow") {
        H = 260; const from = [...new Set(data.map((d) => d.from))], to = [...new Set(data.map((d) => d.to))], sum = data.reduce((s, d) => s + +d.value, 0), side = (names, key, x) => { const gap = 16, k = (H - gap * (Math.max(from.length, to.length) - 1)) / sum, used = names.length - 1; let y = (H - sum * k - used * gap) / 2; return Object.fromEntries(names.map((n) => { const v = data.filter((d) => d[key] === n).reduce((s, d) => s + +d.value, 0), o = { x, y, h: v * k, at: y, k, v }; y += v * k + gap; return [n, o]; })); };
        const L = side(from, "from", 0), R = side(to, "to", W - 9);
        data.forEach((d, i) => { const a = L[d.from], b = R[d.to], t = d.value * a.k, y0 = a.at + t / 2, y1 = b.at + t / 2; a.at += t; b.at += t; out += `<path ${on(i, `${d.from} to ${d.to}: ${this.n(d.value)}`)} d="M10 ${y0}C${W / 2} ${y0} ${W / 2} ${y1} ${W - 10} ${y1}" style="fill:none;stroke:color-mix(in oklab,${look.ac} 24%,${look.page});stroke-width:${t}"/>`; });
        for (const [names, end] of [[L, 0], [R, 1]]) for (const n in names) { const o = names[n]; out += `<rect x="${o.x}" y="${o.y}" width="9" height="${o.h}" rx="4.500" style="fill:${end ? look.ac : "var(--ui-ink)"}"/><text data-in x="${end ? W - 18 : 18}" y="${o.y + o.h / 2 + 5}" text-anchor="${end ? "end" : "start"}">${safe(n)}</text>`; }
        this._words = (d) => `${d.from} to ${d.to}: ${this.n(d.value)}`;
      }
      const next = art("plot", `0 0 ${W} ${H}`, out); next.removeAttribute("aria-hidden"); next.setAttribute("role", "group");
      if (this.svg) this.svg.replaceWith(next); else this.append(next);
      this.svg = next; this._on = -1; this.flag("data-some", false);
      this.heading.textContent = this.label; this.said.textContent = this._rest; this.setAttribute("aria-label", this.label || type); this.setAttribute("role", "group");
      if (!this._shown) { this._shown = true; [...next.querySelectorAll("[data-i]")].forEach((g, i) => move(g, [{ opacity: 0 }, { opacity: 1 }], 420, { delay: i * 35, fill: "backwards" })); }
    }
  }
  reflect(SharedSpecialChart, ["type", "label", "unit", "x", "y", "max"]);
  /* end special-chart */
  /* component */

  // One calm colour and its shades, never a rainbow.
  style("cove-special-chart", specialChartStyle);

  define("ui-special-chart", SharedSpecialChart);
})();
