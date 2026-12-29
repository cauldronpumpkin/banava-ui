/* Banava UI, Cove set. <ui-recorder> 1.0.1. How to use it: spec/notes/recorder.md */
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
  /* icons: trash check mic stop play pause */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    play: '<path fill="#000" d="M8.2 5.6v12.8a.6.6 0 0 0 .9.5l10.3-6.4a.6.6 0 0 0 0-1L9.1 5.1a.6.6 0 0 0-.9.5z"/>',
    check: '<path d="M5.5 12.7l4.3 4.3L18.5 7.5"/>',
    trash: '<path d="M4.5 6.8h15M9.5 6.5V5a1.2 1.2 0 0 1 1.2-1.2h2.6A1.2 1.2 0 0 1 14.5 5v1.5M6.3 7l.8 11.7a1.8 1.8 0 0 0 1.8 1.7h6.2a1.8 1.8 0 0 0 1.8-1.7L17.7 7M10.2 11v5.3M13.8 11v5.3"/>',
    mic: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>',
    pause: '<path stroke-width="3" d="M8.8 7v10M15.2 7v10"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="#000"/>',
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
  /* recorder */
  // Records the microphone, shows how loud it is, and plays the take before it is kept.
  const recorderStyle = `
ui-recorder{position:relative;display:grid;gap:16px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-recorder [data-ui="top"]{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
ui-recorder [data-ui="time"]{${look.figure(44)}}
ui-recorder [data-ui="say"]{color:${look.quiet}}
ui-recorder[data-now="rec"] [data-ui="say"]::before{content:"";display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%;background:${look.bad}}
ui-recorder [data-ui="wave"]{display:block;width:100%;height:72px}
ui-recorder [data-ui="keys"]{display:grid;grid-template-columns:minmax(0,1fr) 72px minmax(0,1fr);align-items:center;gap:14px}
ui-recorder button{${HIT};display:flex;align-items:center;justify-content:center;gap:9px;height:50px;padding:0 8px}
ui-recorder button::before{content:"";flex:none;width:22px;height:22px;${SIGN}}
${look.knob('ui-recorder [data-ui="keys"]>button')}
${look.solid('ui-recorder [data-ui="keys"]>[data-ui="go"]')}
ui-recorder [data-ui="keys"]>[data-ui="go"]{grid-column:2;grid-row:1;width:72px;height:72px;padding:0}
ui-recorder [data-ui="go"]::before{width:31px;height:31px}
ui-recorder [data-ui="keep"]{grid-column:3;grid-row:1}
ui-recorder button[hidden]{display:none}
@media (prefers-reduced-motion:reduce){ui-recorder *{transition:none!important}}`;

  class SharedRecorder extends UI {
    static observedAttributes = ["label", "max"];
    build() {
      this.setAttribute("role", "group");
      this.time = h("span", "time", { role: "timer" }, "0:00");
      this.say = h("span", "say", { "aria-live": "polite" });
      this.wave = h("canvas", "wave", { "aria-hidden": "true" });
      this.drop = h("button", "drop", { icon: "trash", hidden: true }, "Discard");
      this.main = h("button", "go", {});
      this.keep = h("button", "keep", { icon: "check", hidden: true }, "Keep");
      this.append(h("div", "top", {}, this.time, this.say), this.wave, h("div", "keys", {}, this.drop, this.main, this.keep));
      this.main.addEventListener("click", () => ({ rec: () => this.stop(), done: () => this.play(), play: () => this.sound.pause() }[this._now] || (() => this.start()))());
      this.drop.addEventListener("click", () => this.clear());
      this.keep.addEventListener("click", () => { this.tell("change", { blob: this._blob, seconds: this._long, peaks: this.peaks() }); this.clear(); });
      this.sound = new Audio();
      this.sound.addEventListener("ended", () => this.state("done"));
      this.sound.addEventListener("pause", () => this._now === "play" && this.state("done"));
      this._all = [];
      this.state("idle");
      new ResizeObserver(() => this.paint()).observe(this.wave);
    }
    state(now, words) {
      this._now = now;
      this.dataset.now = now;
      setIcon(this.main, { rec: "stop", done: "play", play: "pause" }[now] || "mic", 2, now !== "idle");
      this.main.setAttribute("aria-label", { rec: "Stop", done: "Play", play: "Pause" }[now] || "Record");
      this.drop.hidden = this.keep.hidden = !(now === "done" || now === "play");
      this.say.textContent = words || { rec: "Recording", done: "Your take", play: "Playing", ask: "Waiting for the microphone" }[now] || this.label || "Tap to record";
      this.beat();
    }
    async start() {
      this.state("ask");
      try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { this.state("idle", e.name === "NotAllowedError" ? "The microphone is not allowed" : "No microphone found"); this.tell("error", { why: e.name }); return; }
      const kind = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)), parts = [];
      this.tape = new MediaRecorder(this.stream, kind ? { mimeType: kind } : {});
      this.tape.ondataavailable = (e) => parts.push(e.data);
      this.tape.onstop = () => { this._blob = new Blob(parts, { type: this.tape.mimeType }); this.sound.src = this._url = URL.createObjectURL(this._blob); this.state("done"); };
      this.ears = new AudioContext();
      this.ear = this.ears.createAnalyser();
      this.ear.fftSize = 1024;
      this.ears.createMediaStreamSource(this.stream).connect(this.ear);
      this._all = []; this._from = performance.now(); this._long = 0; this._last = 0;
      this.tape.start();
      this.state("rec");
    }
    stop() {
      if (this._now !== "rec") return;
      this._long = (performance.now() - this._from) / 1000;
      this.tape.stop();
      this.stream.getTracks().forEach((t) => t.stop());
      this.ears.close();
    }
    play() { this.sound.play()?.catch?.(() => {}); this.state("play"); }
    clear() { this.sound.pause(); if (this._url) URL.revokeObjectURL(this._url); this._url = this._blob = null; this._all = []; this._long = 0; this.state("idle"); }
    /** Loudness from 0 to 100, for ui-audio's `peaks`. */
    peaks(n = 48) { const all = this._all; return Array.from({ length: n }, (_, i) => Math.round(100 * Math.max(.02, ...all.slice(Math.floor(i * all.length / n), Math.max(Math.floor((i + 1) * all.length / n), Math.floor(i * all.length / n) + 1))))).join(","); }
    beat() {
      cancelAnimationFrame(this._next);
      const now = this._now, t = now === "rec" ? (performance.now() - this._from) / 1000 : now === "play" ? this.sound.currentTime : this._long || 0;
      if (now === "rec" && t - this._last > .06) {
        this._last = t;
        const d = new Uint8Array(this.ear.fftSize);
        this.ear.getByteTimeDomainData(d);
        this._all.push(Math.min(1, Math.sqrt(d.reduce((s, v) => s + (v - 128) ** 2, 0) / d.length) / 40));
        if (this.num("max", 0) && t >= this.num("max", 0)) { this.stop(); return; }
      }
      if (this.time.textContent !== clock(t)) this.time.textContent = clock(t);
      this.paint();
      if ((now === "rec" || now === "play") && this.isConnected) this._next = requestAnimationFrame(() => this.beat());
    }
    paint() {
      const c = this.wave, r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, H = c.clientHeight;
      if (!w) return;
      if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(H * r); }
      const g = c.getContext("2d"), n = Math.floor(w / 7), live = this._now === "rec", all = live ? this._all.slice(-n) : this._all.length ? this.peaks(n).split(",").map((v) => v / 100) : [], css = (v) => { this.say.style.setProperty("outline-color", v); const x = getComputedStyle(this.say).outlineColor; this.say.style.removeProperty("outline-color"); return x; };
      if (!this._ink || this._mode !== getComputedStyle(this).color) { this._mode = getComputedStyle(this).color; this._ink = { on: css(look.ac), off: css(look.mid) }; }
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, H); g.lineWidth = 3; g.lineCap = "round";
      const part = this._now === "play" && this._long ? this.sound.currentTime / this._long : 1;
      for (let i = 0; i < n; i++) {
        const k = live ? i - (n - all.length) : i, v = all[k], tall = v === undefined ? 0 : Math.max(1, v * (H / 2 - 3));
        g.strokeStyle = v !== undefined && i / n < part ? this._ink.on : this._ink.off;
        g.beginPath(); g.moveTo(i * 7 + 3, H / 2 - tall); g.lineTo(i * 7 + 3, H / 2 + tall + .01); g.stroke();
      }
    }
    draw() { this.setAttribute("aria-label", this.label || "Voice recorder"); if (this._now === "idle") this.say.textContent = this.label || "Tap to record"; }
    disconnectedCallback() { cancelAnimationFrame(this._next); if (this._now === "rec") this.stop(); this.sound?.pause(); }
  }
  reflect(SharedRecorder, ["label", "max"]);
  /* end recorder */
  /* component */

  // The circle of the main action records; the lines of your voice come in beside it.
  style("cove-recorder", recorderStyle + `
ui-recorder [data-ui="keys"]>[data-ui="go"]{border-radius:50%}
ui-recorder [data-ui="keys"]>button{border-radius:25px}
ui-recorder [data-ui="keys"]>[data-ui="go"]{background:var(--ui-accent);color:var(--ui-on-accent);width:84px;height:84px}
ui-recorder [data-ui="keys"]{grid-template-columns:minmax(0,1fr) 84px minmax(0,1fr)}
ui-recorder [data-ui="keys"]>button:not([data-ui="go"]){font-weight:650}
ui-recorder[data-now="rec"] [data-ui="say"]::before{background:var(--ui-accent)}`);

  define("ui-recorder", SharedRecorder);
})();
