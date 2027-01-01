/* Banava UI, Bead set. <ui-ticket> 2.1.0. How to use it: spec/notes/ticket.md */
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
  // Bead's surfaces and motion. White cards with large corners, a thin edge and hardly a shadow lie on a pale page. Amounts
  // are strings and columns of beads that can be counted (parts/beads.js). What is chosen is a dark bead in one flat
  // colour (light, at night), and it glides: it starts slowly, ends slowly and never
  // bounces. Live things and data take the accent.
  // Everything is solid: no gradient on a face and no bright line along an edge, because the owner found that too glassy.
  // --bead-page is what a component lies on, --bead-top a piece on it and --bead-sh its shadow: white and lifted on the
  // page (a card has the softer --bead-soft), a flat grey in a card. --bead-slot is a groove, --bead-rest beads that aren't chosen (3 to 1 on what they lie on, for weak eyes), --bead-key the bead,
  // --bead-pill the white one that glides in a groove in a card.
  // --bead-live, -strong, -quiet, -edge, -good, -warn and -bad are the theme's own colours, kept dark (at night: light)
  // enough to be read on all of these. (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { live: ["--ui-accent", ".5", ".74"], strong: ["--ui-primary", ".46", ".82"], quiet: ["--ui-ink-2", ".48", ".76"], edge: ["--ui-ink-3", ".61", ".62"], good: ["--ui-good", ".44", ".81"], warn: ["--ui-warn", ".45", ".82"], bad: ["--ui-bad", ".48", ".78"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--bead-${name}:${how(...from)}`).join(";");
  const FLAT = "0 0 0 0 transparent,0 0 0 0 transparent";
  style("bead", `
@property --bead-x{syntax:"<number>";inherits:true;initial-value:0}
:where(:root){--bead-dim:50%;--bead-ease:cubic-bezier(.2,.7,.2,1);--bead-glide:cubic-bezier(.37,0,.63,1);--bead-soft:0 0 0 1px rgb(var(--ui-shade)/.05),0 1px 2px rgb(var(--ui-shade)/.06),0 14px 26px -18px rgb(var(--ui-shade)/.28);--bead-high:0 14px 40px -14px rgb(var(--ui-shade)/.2),0 2px 8px rgb(var(--ui-shade)/.1);--bead-ksh:0 0 0 0 transparent;--bead-pill:var(--ui-surface);--bead-page:var(--ui-bg);--bead-top:var(--ui-surface);--bead-sh:0 0 0 1px rgb(var(--ui-shade)/.05),0 1px 3px rgb(var(--ui-shade)/.08);--bead-key:var(--ui-primary);--bead-fill:color-mix(in srgb,var(--ui-ink) 8%,var(--ui-surface));${read((from) => `var(${from})`)}}
${nights("--bead-dim:44%;--bead-soft:0 0 0 1px rgb(255 255 255/.045);--bead-sh:0 0 0 1px rgb(255 255 255/.045);--bead-high:0 0 0 1px var(--ui-line),0 22px 48px -10px #000;--bead-pill:color-mix(in srgb,var(--ui-ink) 27%,var(--ui-surface))")}
@supports (color:oklab(from red l a b)){:where(:root){${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`))}}
:where(ui-card){--bead-page:var(--ui-surface);--bead-top:var(--bead-fill);--bead-sh:${FLAT}}
:where(ui-sheet,ui-dialog,[data-bead-panel]){--bead-page:var(--ui-raised);--bead-top:var(--bead-fill);--bead-sh:${FLAT}}
:where(ui-card,ui-sheet,ui-dialog,[data-bead-panel]) :where(ui-card){--bead-page:var(--bead-fill);--bead-top:var(--ui-surface)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-bead-panel]){--bead-slot:color-mix(in srgb,var(--ui-ink) 8%,var(--bead-page));--bead-rest:color-mix(in srgb,var(--ui-ink) var(--bead-dim),var(--bead-page))}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes bead-breathe{50%{opacity:.4}}
@keyframes bead-grow{0%{scale:.3;opacity:0}}
[data-bead-count]{display:inline-block;position:relative;-webkit-text-fill-color:transparent}
[data-bead-count]::after{content:attr(data-bead-count);position:absolute;inset:0;white-space:nowrap;-webkit-text-fill-color:currentColor}`);
  const EASE = "cubic-bezier(.2,.7,.2,1)", GLIDE = "cubic-bezier(.37,0,.63,1)";
  /** Where a finger last came down and on what, so that what it calls up can grow out of that. */
  const finger = { x: 0, y: 0, time: -1e4, box: null };
  addEventListener("pointerdown", (e) => Object.assign(finger, { x: e.clientX, y: e.clientY, time: performance.now(), box: e.target.closest?.('button,[role="button"],ui-select,ui-date,ui-row,ui-chip')?.getBoundingClientRect() }), { capture: true, passive: true });
  const fresh = () => performance.now() - finger.time < 900;
  /** Sends the bead to one of several equal places. The words there read --bead-x too, so each letter turns as the bead's edge passes it. */
  const glide = (el, all, at, jump = el._bead === undefined) => {
    el._bead = at;
    all.forEach((one, i) => one.style.setProperty("--_i", i));
    if (jump) el.style.transition = "none";
    el.style.setProperty("--_wide", 1 / all.length);
    el.style.setProperty("--bead-x", at);
    if (jump) { getComputedStyle(el).getPropertyValue("--bead-x"); requestAnimationFrame(() => { el.style.transition = ""; }); }
  };
  /** Puts a piece in its place. The first time it is simply there; after that it glides over from where it is. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a surface holds comes just after it, one thing after the other. It can be tapped meanwhile. */
  const follow = (things, { by = 12, wait = 60, apart = 19, time = 280 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
  /* end motion */
  /* icons: check */
  // Bead's icons: one fine line with round ends and round corners. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    check: '<path d="M5.5 12.7l4.3 4.3L18.5 7.5"/>',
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
  const GIVE = "transition:scale .213s var(--bead-ease),box-shadow .133s,color .107s", SHOWN = "outline:3px solid var(--bead-live);outline-offset:3px";
  const look = {
    ac: "var(--bead-live)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--bead-edge)", line: "var(--ui-line)", quiet: "var(--bead-quiet)",
    slot: "var(--bead-slot)", well: "var(--bead-top)", page: "var(--bead-page)", mid: "var(--bead-edge)", good: "var(--bead-good)", warn: "var(--bead-warn)", bad: "var(--bead-bad)",
    ease: "var(--bead-ease)", time: ".5s", round: "20px", small: "14px", strong: 650, plain: 500,
    title: (px) => `font:560 ${px}px/1.14 var(--ui-display,var(--ui-font));letter-spacing:-.016em`,
    figure: (px) => `font:600 ${px}px/1 var(--ui-font);letter-spacing:-.022em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a plain piece; chosen, it is the dark bead. */
    key: (s, on) => `${s}{border-radius:20px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}${on}{background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary)}${s}:active{scale:.95;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:28px;background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary);font-weight:600;${GIVE}}${s}:active{scale:.965;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** A small control beside other things: a round piece. */
    knob: (s) => `${s}{border-radius:22px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}:active{scale:.92;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:22px;color:inherit;${GIVE}}${s}:active{scale:.85;transition-duration:.053s}${s}:focus-visible{outline:3px solid var(--bead-live);outline-offset:-2px}`,
    /** The frame of something you write in: white on the page, grey in a card. While you write, a line of the accent goes round it. */
    box: (s, busy, wrong) => `${s}{border-radius:20px;background:var(--bead-top);box-shadow:inset 0 0 0 0 var(--bead-live),var(--bead-sh);transition:box-shadow .16s var(--bead-ease)}${busy}{box-shadow:inset 0 0 0 2px var(--bead-live),var(--bead-sh)}${wrong}{box-shadow:inset 0 0 0 2px var(--bead-bad),var(--bead-sh)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:26px;background:var(--bead-top);box-shadow:var(--bead-sh)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:22px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:var(--bead-high)}`,
    /** Something new comes in: it grows a little as it rises. */
    arrive: (el, time = 280, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(14px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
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
  const move = (el, frames, time = 280, more = {}) => calm.matches ? null : el.animate?.(frames, { duration: time, easing: look.ease.startsWith("var") ? getComputedStyle(el).getPropertyValue(look.ease.slice(4, -1)).trim() || "ease-out" : look.ease, ...more });
  /** Things that changed places travel there. Call it before the change; call what it gives after it. */
  const travel = (things) => {
    const from = new Map(things.map((el) => [el, el.getBoundingClientRect()]));
    return () => from.forEach((was, el) => { const now = el.getBoundingClientRect(), x = was.left - now.left, y = was.top - now.top; if (x || y) move(el, [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], 347); });
  };
  /** Colours of data that belong together: shades of one colour, never a rainbow. */
  const shade = (i, n) => n < 2 ? look.ac : `color-mix(in oklab,${look.ac} ${Math.round(100 - i * 72 / Math.max(1, n - 1))}%,${look.page})`;
  /* end tools */
  /* qr-code */
  // Draws a QR code as a picture. Bytes, error level M, up to version 20.
  /** Text to rows of true and false. Null when it is too long. */
  const qrSquares = (text) => {
    const data = [...new TextEncoder().encode(text)], EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
    const raw = (v) => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return Math.floor(n / 8); };
    let v = 1;
    while (v <= 20 && (raw(v) - EC[v] * BLOCKS[v]) * 8 < 4 + (v < 10 ? 8 : 16) + data.length * 8) v++;
    if (v > 20) return null;
    const room = raw(v) - EC[v] * BLOCKS[v], bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
    put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach((b) => put(b, 8)); put(0, Math.min(4, room * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const words = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((s, b) => s << 1 | b, 0));
    for (let i = 0; words.length < room; i++) words.push(i % 2 ? 17 : 236);
    const mul = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >> 7) * 285; z ^= (b >> i & 1) * a; } return z; };
    const gen = Array(EC[v]).fill(0); gen[EC[v] - 1] = 1;
    for (let i = 0, r = 1; i < EC[v]; i++) { for (let j = 0; j < EC[v]; j++) { gen[j] = mul(gen[j], r); if (j + 1 < EC[v]) gen[j] ^= gen[j + 1]; } r = mul(r, 2); }
    const n = BLOCKS[v], short = Math.floor(room / n), longs = room % n, parts = [], checks = [];
    for (let i = 0, k = 0; i < n; i++) { const part = words.slice(k, k += short + (i >= n - longs ? 1 : 0)), rest = Array(EC[v]).fill(0); for (const b of part) { const f = b ^ rest.shift(); rest.push(0); gen.forEach((g, j) => { rest[j] ^= mul(g, f); }); } parts.push(part); checks.push(rest); }
    const all = [];
    for (let i = 0; i <= short; i++) parts.forEach((p) => i < p.length && all.push(p[i]));
    for (let i = 0; i < EC[v]; i++) checks.forEach((c) => all.push(c[i]));
    const size = v * 4 + 17, grid = Array.from({ length: size }, () => Array(size)), fixed = Array.from({ length: size }, () => Array(size).fill(false));
    const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { grid[y][x] = !!on; fixed[y][x] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [a, b] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); set(a + i, b + j, d !== 2 && d !== 4); }
    if (v > 1) { const many = Math.floor(v / 7) + 2, gap = Math.ceil((v * 4 + 4) / (many * 2 - 2)) * 2, at = [6]; for (let p = size - 7; at.length < many; p -= gap) at.splice(1, 0, p); at.forEach((a, i) => at.forEach((b, j) => { if (i + j === 0 || i === 0 && j === many - 1 || j === 0 && i === many - 1) return; for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); })); }
    const format = (mask) => {
      let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 1335;
      const f = (mask << 10 | r) ^ 21522, bit = (i) => f >> i & 1;
      for (let i = 0; i < 6; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, 1);
    };
    format(0);
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 7973; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = size - 11 + i % 3, y = Math.floor(i / 3); set(x, y, b >> i & 1); set(y, x, b >> i & 1); } }
    let k = 0;
    for (let right = size - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let i = 0; i < size; i++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - i : i; if (!fixed[y][x] && k < all.length * 8) { grid[y][x] = !!(all[k >> 3] >> 7 - (k & 7) & 1); k++; } } }
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const flip = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASK[m](x, y) === 0) grid[y][x] = !grid[y][x]; };
    const cost = () => {
      let sum = 0, dark = 0;
      for (const turned of [0, 1]) for (let y = 0; y < size; y++) { let run = 0, was = null, line = ""; for (let x = 0; x < size; x++) { const c = turned ? grid[x][y] : grid[y][x]; line += c ? 1 : 0; if (c === was) { run++; if (run === 5) sum += 3; else if (run > 5) sum++; } else { run = 1; was = c; } if (!turned && c) dark++; } for (const p of ["10111010000", "00001011101"]) for (let i = line.indexOf(p); i >= 0; i = line.indexOf(p, i + 1)) sum += 40; }
      for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) sum += 3;
      return sum + Math.floor(Math.abs(dark / size / size * 20 - 10)) * 10;
    };
    let best = 0, low = Infinity;
    for (let m = 0; m < 8; m++) { flip(m); format(m); const c = cost(); if (c < low) { low = c; best = m; } flip(m); }
    flip(best); format(best);
    return grid;
  };
  const qrPicture = (text) => { const grid = qrSquares(text); return grid && art("", `0 0 ${grid.length} ${grid.length}`, `<path fill="currentColor" shape-rendering="crispEdges" d="${grid.map((row, y) => row.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : "").join("")).join("")}"/>`); };
  /* end qr-code */
  /* ticket */
  // A ticket or pass: what it is for, its facts, and under the tear line its code.
  const ticketStyle = `
ui-ticket{position:relative;display:grid;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);filter:drop-shadow(0 8px 10px rgb(var(--ui-shade)/.13))}
ui-ticket>[data-ui="back"]{position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) var(--_low,0px);pointer-events:none}
ui-ticket [data-ui="back"]>i{background:var(--ui-surface);--_n:11px}
ui-ticket [data-ui="back"]>i:first-child{border-radius:${look.round} ${look.round} 0 0;-webkit-mask:radial-gradient(circle at 0 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle at 0 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat}
ui-ticket [data-ui="back"]>i:last-child{border-radius:0 0 ${look.round} ${look.round};-webkit-mask:radial-gradient(circle at 0 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle at 0 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat}
ui-ticket>*{position:relative}
ui-ticket>[data-ui="head"]{padding:20px 22px 4px}
ui-ticket [data-ui="head"]>b{display:block;${look.title(26)}}
ui-ticket [data-ui="head"]>span{color:${look.quiet}}
ui-ticket>[data-ui="facts"]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px;padding:14px 22px 20px}
ui-ticket [data-ui="facts"]>div>small{display:block;color:${look.quiet};font-size:15px}
ui-ticket [data-ui="facts"]>div>b{font-weight:${look.plain};font-size:19px}
ui-ticket>:not([data-ui]){display:none}
ui-ticket>[data-ui="low"]{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:18px;margin:0 16px;padding:18px 6px 20px;border-top:2px dashed ${look.mid}}
ui-ticket>[data-ui="low"][hidden]{display:none}
ui-ticket [data-ui="code"]{width:112px;height:112px;padding:9px;box-sizing:border-box;border-radius:${look.small};background:#fff;color:#101211}
ui-ticket [data-ui="code"] svg{display:block;width:100%;height:100%}
ui-ticket [data-ui="low"] b{display:block;font-weight:${look.plain};font-size:19px;letter-spacing:.04em;overflow-wrap:anywhere}
ui-ticket [data-ui="low"] span{color:${look.quiet}}
ui-ticket[used]>:not([data-ui="back"]){opacity:.5}
ui-ticket[used] [data-ui="low"] span{color:var(--ui-ink)}`;

  class SharedTicket extends UI {
    static observedAttributes = ["label", "note", "code", "used", "hint"];
    build() {
      this.setAttribute("role", "group");
      this.back = h("div", "back", { "aria-hidden": "true" }, h("i"), h("i")); this.head = h("div", "head", {}, h("b"), h("span")); this.facts = h("div", "facts");
      this.square = h("div", "code", { role: "img" }); this.low = h("div", "low", {}, this.square, h("div", "", {}, h("b"), h("span")));
      this.append(this.back, this.head, this.facts, this.low);
      new ResizeObserver(() => this.style.setProperty("--_low", `${this.low.offsetHeight}px`)).observe(this.low);
      watch(this);
    }
    draw() {
      this.head.firstChild.textContent = this.label; this.head.lastChild.textContent = this.note; this.setAttribute("aria-label", this.label || "Ticket");
      this.facts.replaceChildren(...own(this).map((el) => h("div", "", {}, h("small", "", {}, el.dataset.name || ""), h("b", "", {}, el.textContent.trim()))));
      this.low.hidden = !this.code;
      if (this.code && this._code !== this.code) { this._code = this.code; const p = qrPicture(this.code); this.square.replaceChildren(...(p ? [p] : [])); this.square.setAttribute("aria-label", `Code ${this.code}`); }
      const words = this.low.lastChild; words.firstChild.textContent = this.code.length < 26 ? this.code : ""; words.lastChild.textContent = this.used ? "Used" : this.hint || "Show this at the door";
    }
  }
  reflect(SharedTicket, ["label", "note", "code", "hint"], ["used"]);
  /* end ticket */
  /* component */

  // A white card with a tear line; the code stays dark on white.
  style("bead-ticket", ticketStyle);

  define("ui-ticket", SharedTicket);
})();
