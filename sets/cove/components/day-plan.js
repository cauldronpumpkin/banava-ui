/* Banava UI, Cove set. <ui-day-plan> 1.0.1. How to use it: spec/notes/day-plan.md */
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
  /* days */
  // Days as text, 2027-05-03, in the phone's own time, and the names people give them.
  const dayText = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dayFrom = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const dayPlus = (text, by) => { const d = dayFrom(text); d.setDate(d.getDate() + by); return dayText(d); };
  /** The first day of the week where this phone is, 0 for Sunday. */
  const weekStart = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };
  const dayName = (text, how) => new Intl.DateTimeFormat(undefined, how).format(dayFrom(text));
  /* end days */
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
  /* day-plan */
  // One day from morning to evening, with the app's own buttons at their times.
  const dayPlanStyle = `
ui-day-plan{position:relative;display:block;height:calc(var(--_hours)*var(--_hour) + 24px);--_hour:72px;--_side:62px;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}
ui-day-plan>[data-ui="hours"]{position:absolute;inset:0;pointer-events:none}
ui-day-plan [data-ui="hours"]>span{position:absolute;left:0;right:0;top:calc(var(--_i)*var(--_hour) + 12px);height:0}
ui-day-plan [data-ui="hours"]>span::before{content:"";position:absolute;left:var(--_side);right:0;top:0;border-top:1px solid ${look.line}}
ui-day-plan [data-ui="hours"]>span>b{position:absolute;left:0;top:-10px;width:calc(var(--_side) - 10px);color:${look.quiet};font-size:14px;font-weight:500;line-height:20px;text-align:right;white-space:nowrap}
ui-day-plan>button{all:unset;display:flex;flex-direction:column;justify-content:flex-start;position:absolute;z-index:1;box-sizing:border-box;left:calc(var(--_side) + (100% - var(--_side))*var(--_col)/var(--_of) + 1px);width:calc((100% - var(--_side))/var(--_of) - 3px);top:calc(var(--_at)*var(--_hour) + 13px);height:calc(var(--_long)*var(--_hour) - 3px);min-height:26px;padding:7px 10px 4px 16px;overflow:hidden;background:var(--_face,${look.slot});color:var(--_on,var(--ui-ink));font-weight:650;line-height:1.22;overflow-wrap:anywhere;cursor:pointer;touch-action:manipulation}
ui-day-plan>button::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--_bar,${look.ac})}
ui-day-plan>button::after{content:attr(data-when);display:block;margin-top:2px;font-size:14px;font-weight:400;opacity:.9}
ui-day-plan>button[data-note]::after{content:attr(data-when) "\\a" attr(data-note);white-space:pre-line}
ui-day-plan>button[data-brief]::after{content:attr(data-when)}
ui-day-plan>button[data-short]{flex-direction:row;align-items:center;gap:10px;padding-block:0;white-space:nowrap}
ui-day-plan>button[data-short]::after{content:attr(data-when);margin:0}
ui-day-plan>button[data-thin]::after{display:none}
ui-day-plan>button[data-tone="good"]{--_bar:${look.good}}
ui-day-plan>button[data-tone="warn"]{--_bar:${look.warn}}
ui-day-plan>button[data-tone="bad"]{--_bar:${look.bad}}
ui-day-plan>button[data-tone="strong"]{--_face:${look.pick};--_on:${look.onPick};--_bar:transparent}
ui-day-plan>button:active{opacity:.82}
ui-day-plan>button:focus-visible{${look.focus};outline-offset:-3px}
ui-day-plan>[data-ui="now"]{position:absolute;z-index:2;left:calc(var(--_side) - 6px);right:0;top:calc(var(--_at)*var(--_hour) + 12px);height:0;border-top:2.5px solid var(--ui-ink);pointer-events:none}
ui-day-plan>[data-ui="now"]::before{content:"";position:absolute;left:-1px;top:-7px;width:12px;height:12px;border-radius:50%;background:var(--ui-ink)}
ui-day-plan>[data-ui="now"][hidden]{display:none}`;

  class SharedDayPlan extends UI {
    static observedAttributes = ["label", "date", "from", "to"];
    static at(text) { const m = /(?:^|T)(\d{1,2}):(\d\d)/.exec(text || ""); return m ? +m[1] + m[2] / 60 : NaN; }
    static clock(from, to) {
      const [a, b] = [from, to].map((at) => new Date(2027, 0, 1, 0, Math.round(at * 60))), text = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
      return text.formatRange && to < 24 ? text.formatRange(a, b) : `${text.format(a)} to ${text.format(b)}`;
    }
    get events() { return [...this.children].filter((el) => el.localName === "button" && !el.dataset.ui); }
    build() {
      this.setAttribute("role", "group");
      this.hours = this.part("div", "hours", { "aria-hidden": "true" });
      this.line = this.part("div", "now", { "aria-hidden": "true" });
      this.prepend(this.hours);
      this.append(this.line);
      new MutationObserver((list) => { if (list.some((one) => one.type === "childList" && one.target === this || /^data-(start|end)$/.test(one.attributeName))) this.draw(); }).observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-start", "data-end"] });
      this.addEventListener("click", (e) => {
        if (e.target !== this) return;
        const at = this._from + (e.clientY - this.getBoundingClientRect().top - 12) / this.high, half = Math.floor(at * 2) / 2;
        if (half < this._from || half >= this._to) return;
        this.tell("slot", { time: `${String(Math.floor(half)).padStart(2, "0")}:${half % 1 ? "30" : "00"}`, date: this.day });
      });
      const tick = () => { if (this.isConnected && !doc.hidden) this.now(); setTimeout(tick, 30000); };
      setTimeout(tick, 30000);
      doc.addEventListener("visibilitychange", () => { if (!doc.hidden) this.now(); });
    }
    get day() { return this.date.slice(0, 10) || dayText(new Date()); }
    get high() { return parseFloat(getComputedStyle(this).getPropertyValue("--_hour")) || 72; }
    now() {
      const d = new Date(), at = d.getHours() + d.getMinutes() / 60;
      this.line.hidden = this.day !== dayText(d) || at < this._from || at > this._to;
      this.line.style.setProperty("--_at", at - this._from);
    }
    /** Brings a time to the upper part of the screen: "14:30", or the present. */
    show(time) {
      const d = new Date(), at = time ? SharedDayPlan.at(time) : d.getHours() + d.getMinutes() / 60, y = this.getBoundingClientRect().top + (Math.max(this._from, at) - this._from) * this.high;
      let box = this.parentElement;
      while (box && box !== doc.body && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
      if (!box || box === doc.body) box = doc.scrollingElement;
      box.scrollBy({ top: y - innerHeight * .3, behavior: calm.matches ? "instant" : "smooth" });
    }
    draw() {
      const all = this.events.map((el) => { const start = SharedDayPlan.at(el.dataset.start), end = SharedDayPlan.at(el.dataset.end); return { el, start, end: end > start ? end : end === 0 || end < start ? 24 : start + 1 }; });
      for (const { el, start } of all) el.style.display = Number.isNaN(start) ? "none" : "";
      const good = all.filter(({ start }) => !Number.isNaN(start)).sort((a, b) => a.start - b.start || b.end - a.end);
      const hour = (name, or) => { const text = this.getAttribute(name), at = SharedDayPlan.at(text); return Number.isNaN(at) ? parseFloat(text) >= 0 ? parseFloat(text) : or : at; };
      this._from = Math.max(0, Math.floor(Math.min(hour("from", 8), ...good.map((one) => one.start))));
      this._to = Math.min(24, Math.ceil(Math.max(hour("to", 18), this._from + 1, ...good.map((one) => one.end))));
      const n = this._to - this._from;
      this.style.setProperty("--_hours", n);
      this.setAttribute("aria-label", this.label || dayName(this.day, { weekday: "long", day: "numeric", month: "long" }));
      const name = new Intl.DateTimeFormat(undefined, { hour: "numeric" });
      this.hours.replaceChildren(...Array.from({ length: n + 1 }, (_, i) => { const row = doc.createElement("span"), text = doc.createElement("b"); row.style.setProperty("--_i", i); text.textContent = name.format(new Date(2027, 0, 1, this._from + i)).replace(/^\d\d$/, "$&:00"); row.append(text); return row; }));
      // Those that overlap stand side by side.
      let group = [], until = -1;
      const close = () => { const of = Math.max(1, ...group.map((one) => one.col + 1)); group.forEach(({ el }) => el.style.setProperty("--_of", of)); group = []; };
      for (const one of good) {
        if (one.start >= until) { close(); until = -1; }
        const taken = new Set(group.filter((other) => other.end > one.start).map((other) => other.col));
        one.col = 0;
        while (taken.has(one.col)) one.col++;
        group.push(one);
        until = Math.max(until, one.end);
        const { el, start, end } = one, long = end - start;
        el.type ||= "button";
        el.style.setProperty("--_col", one.col);
        el.style.setProperty("--_at", start - this._from);
        el.style.setProperty("--_long", long);
        el.dataset.when = SharedDayPlan.clock(start, end);
        el.toggleAttribute("data-short", long < .75);
        el.toggleAttribute("data-brief", long < 1);
        el.toggleAttribute("data-thin", long < .4 || long < .75 && taken.size > 0);
      }
      close();
      this.now();
    }
  }
  reflect(SharedDayPlan, ["label", "date", "from", "to"]);
  /* end day-plan */
  /* component */

  // Flat cards lying on the hours, the main one black, with a line in the accent for now.
  style("cove-day-plan", dayPlanStyle + `
ui-day-plan>button{--_face:var(--cove-top);border-radius:24px;padding-left:21px;height:calc(var(--_long)*var(--_hour) - 5px);width:calc((100% - var(--_side))/var(--_of) - 5px);font-weight:600;transition:scale .32s var(--cove-ease),box-shadow .2s,color .16s}
ui-day-plan>button::before{left:9px;top:10px;bottom:10px;width:4px;border-radius:2px}
ui-day-plan>button[data-short]::before{top:8px;bottom:8px}
ui-day-plan>button[data-tone="strong"]{background:var(--ui-primary);color:var(--ui-on-primary);padding-left:15px}
ui-day-plan>button:active{opacity:1;scale:.97;transition-duration:.08s}
ui-day-plan>[data-ui="now"]{border-top:2px solid var(--cove-live)}
ui-day-plan>[data-ui="now"]::before{background:var(--cove-live)}
@media (prefers-reduced-motion:reduce){ui-day-plan>button{transition:none}}
ui-day-plan>button{border-radius:22px;padding-left:25px;font-weight:600}
ui-day-plan>button[data-short]{border-radius:16px}
ui-day-plan>button::before{left:11px;top:12px;bottom:12px;width:5px;border-radius:3px}
ui-day-plan>button[data-tone="strong"]{padding-left:18px}
ui-day-plan>[data-ui="now"]{border-top-color:var(--ui-accent)}
ui-day-plan>[data-ui="now"]::before{background:var(--ui-accent)}`);

  class DayPlan extends SharedDayPlan {}
  define("ui-day-plan", DayPlan);
})();
