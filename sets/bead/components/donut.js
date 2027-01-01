/* Banava UI, Bead set. <ui-donut> 2.1.0. How to use it: spec/notes/donut.md */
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
  /* donut */
  // The parts of a whole around their figure, with a list of them below. A tap on either chooses a part.
  const donutStyle = `
ui-donut{display:block;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-donut>[data-ui="plot"]{position:relative;display:grid;place-items:center;width:min(100%,var(--ui-chart-height,232px));margin:0 auto 18px;container-type:inline-size;touch-action:manipulation}
ui-donut svg{display:block;width:100%;overflow:visible}
ui-donut path{fill:none;stroke:var(--_tone);stroke-width:var(--_band);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:stroke-width .24s ${look.ease},stroke .2s}
ui-donut path[data-on]{stroke:${look.ac};stroke-width:var(--_thick)}
ui-donut [data-ui="text"]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:1.6cqw;padding:0 22%;text-align:center;pointer-events:none}
ui-donut [data-ui="name"]{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${look.quiet};font-size:max(14px,6.4cqw);line-height:1.2}
ui-donut [data-ui="figure"]{white-space:nowrap;${look.figure(40)};font-size:calc(var(--_size,18)*1cqw)}
ui-donut>[data-ui="legend"]{display:grid}
ui-donut [data-ui="part"]{all:unset;position:relative;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto 3.2em;align-items:center;gap:12px;min-height:46px;padding:4px 10px;border-radius:${look.small};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-donut [data-ui="part"]+[data-ui="part"]{border-top:1px solid ${look.line}}
ui-donut [data-ui="part"]>i{width:18px;height:18px;border-radius:50%;background:var(--_tone);transition:scale .2s ${look.ease}}
ui-donut [data-ui="part"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-donut [data-ui="part"]>span~span{text-align:end}
ui-donut [data-ui="part"]>span:last-child{color:${look.quiet}}
ui-donut [data-ui="part"][aria-pressed="true"]{font-weight:${look.strong}}
ui-donut [data-ui="part"][aria-pressed="true"]>span:last-child{color:inherit}
ui-donut [data-ui="part"][aria-pressed="true"]>i{background:${look.ac};scale:1.2}
ui-donut [data-ui="part"]:active{background:var(--ui-fill)}
ui-donut [data-ui="part"]:focus-visible{${look.focus};outline-offset:-3px}
@media (prefers-reduced-motion:reduce){ui-donut *{transition:none!important}}`;

  class SharedDonut extends UI {
    static observedAttributes = ["label", "values", "names", "unit", "selected"];
    get values() { return this.hasAttribute("values") ? this.getAttribute("values").split(",").map((v) => Math.max(0, Number(v) || 0)) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    get selected() { const at = this.num("selected", -1); return at >= 0 && at < this.values.length ? at : this.values.indexOf(Math.max(...this.values)); }
    set selected(at) { this.setAttribute("selected", at); }
    build() {
      this.setAttribute("role", "group");
      this.plot = this.part("div", "plot");
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("aria-hidden", "true");
      const text = this.part("span", "text", { "aria-live": "polite" });
      this.figure = this.part("span", "figure");
      this.word = this.part("span", "name");
      text.append(this.figure, this.word);
      this.plot.append(this.svg, text);
      this.legend = this.part("div", "legend");
      this.append(this.plot, this.legend);
      this.svg.addEventListener("click", (e) => { const at = [...this.svg.children].indexOf(e.target.closest("[data-at]")); if (at >= 0) this.choose(+this.svg.children[at].dataset.at); });
      this.legend.addEventListener("click", (e) => { const part = e.target.closest("button"); if (part) this.choose(+part.dataset.at); });
    }
    choose(at) {
      if (at === this.selected) return;
      this.selected = at;
      this.tell("change", { selected: at, value: this.values[at] });
    }
    /** Shades of one colour, the largest part the strongest, so the parts stay calm together. */
    /** From dark to light, all of them clear of the page: the lightest keeps most of its strength. */
    tone(rank, count) { const t = count < 2 ? 0 : rank / (count - 1); return `color-mix(in oklab,color-mix(in oklab,var(--ui-ink) ${Math.round(34 - t * 34)}%,${look.mid}) ${Math.round(100 - t * 40)}%,${look.page})`; }
    /** The lines of the parts, on the shape the set draws rings on. */
    paint(shares, at) {
      const f = (p) => p.map((v) => v.toFixed(2)).join(" "), many = shares.filter(Boolean).length > 1, air = many ? (this.air || 1.1) / 200 : 0;
      this.svg.setAttribute("viewBox", "0 0 200 200");
      this.svg.style.setProperty("--_band", look.band);
      this.svg.style.setProperty("--_thick", look.thick);
      let from = 0;
      return shares.map((share) => {
        const a = from + Math.min(air, share / 3), b = from + share - Math.min(air, share / 3), steps = Math.max(2, Math.ceil(share * 180)), stops = Array.from({ length: steps + 1 }, (_, i) => a + (b - a) * i / steps);
        // A shape with corners needs a stop at each of them.
        if (look.corners) for (let i = Math.ceil(a * look.corners); i < b * look.corners; i++) stops.push(i / look.corners);
        from += share;
        return share ? `M${stops.sort((x, y) => x - y).map((t) => f(look.ring(t))).join("L")}` : "";
      });
    }
    draw() {
      const values = this.values, total = values.reduce((sum, v) => sum + v, 0), at = this.selected, names = (this.getAttribute("names") || "").split(",").map((name) => name.trim());
      const word = this.unit, before = /^[€$£¥₹]$/.test(word), tight = before || /^[°%]$/.test(word), say = (v) => `${before ? word : ""}${v.toLocaleString()}${before || !word ? "" : tight ? word : ` ${word}`}`;
      const share = (v) => total ? Math.round(v / total * 100) : 0, order = values.map((_, i) => i).sort((a, b) => values[b] - values[a]), rank = (i) => order.indexOf(i);
      if (this.legend.childElementCount !== values.length) {
        this._fresh = true;
        this.legend.replaceChildren(...values.map((_, i) => { const part = this.part("button", "part"); part.dataset.at = i; part.append(...["i", "span", "span", "span"].map((tag) => doc.createElement(tag))); return part; }));
        this.svg.replaceChildren(...values.map((_, i) => { const path = doc.createElementNS("http://www.w3.org/2000/svg", "path"); path.dataset.at = i; path.setAttribute("pathLength", 1); return path; }));
      }
      [...this.legend.children].forEach((part, i) => {
        const [, name, value, percent] = part.children;
        name.textContent = names[i] || i + 1;
        value.textContent = say(values[i]);
        percent.textContent = `${share(values[i])}%`;
        part.style.setProperty("--_tone", this.tone(rank(i), values.length));
        part.setAttribute("aria-pressed", i === at);
      });
      const lines = this.paint(values.map((v) => total ? v / total : 0), at);
      for (const path of this.svg.children) {
        const i = +path.dataset.at;
        if (lines[i] !== undefined) path.setAttribute("d", lines[i]);
        path.style.setProperty("--_tone", this.tone(rank(i), values.length));
        path.toggleAttribute("data-on", i === at);
      }
      // The chosen part lies over its neighbours.
      const on = this.svg.querySelector("[data-on]");
      if (on && on !== this.svg.lastElementChild) this.svg.append(on);
      const shown = `${share(values[at] || 0)}%`;
      this.figure.textContent = shown;
      this.word.textContent = names[at] || "";
      this.setAttribute("aria-label", `${this.label || "Parts"}: ${say(total)}`);
      if (this._fresh && !calm.matches && this.svg.animate) this.open();
      this._fresh = false;
    }
    /** At first the parts are drawn one after the other, all the way round. */
    open() {
      this.svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 107 });
      for (const path of this.svg.children) path.animate([{ strokeDasharray: "0 2" }, { strokeDasharray: "1 2" }], { duration: 427, easing: "cubic-bezier(.3,.8,.3,1)" });
    }
  }
  reflect(SharedDonut, ["label", "names", "unit"]);
  /* end donut */
  /* component */

  style("bead-donut", donutStyle + `
ui-donut path{stroke-linecap:round;stroke-width:9.6!important;transition:stroke-width .333s var(--bead-ease),stroke .16s}
ui-donut path[data-on]{stroke-width:12!important}
ui-donut [data-ui="part"]{border-top:0!important;border-radius:16px;padding-inline:14px;transition:background .16s,box-shadow .16s}
ui-donut [data-ui="part"]+[data-ui="part"]{margin-top:2px}
ui-donut [data-ui="part"]>i{width:15px;height:15px}
ui-donut [data-ui="part"][aria-pressed="true"]{background:var(--bead-top);color:var(--ui-ink);box-shadow:var(--bead-sh);font-weight:600}`);

  // Each part is its own string of whole beads on the ring.
  class Donut extends SharedDonut {
    /** From ink down to the grey of a resting bead, so that the smallest part can still be seen well. */
    tone(rank, count) { const t = count < 2 ? 0 : rank / (count - 1); return `color-mix(in srgb,var(--ui-ink) ${Math.round(94 - t * 42)}%,var(--bead-page))`; }
    draw() {
      super.draw();
      for (const path of this.svg.querySelectorAll("path")) {
        path.removeAttribute("pathLength");
        const long = path.getTotalLength(), n = Math.max(1, Math.round(long / 13)), step = long / n;
        path.style.strokeDasharray = `0 ${step.toFixed(3)}`;
        path.style.strokeDashoffset = (-step / 2).toFixed(3);
      }
    }
    /** At first the beads come from the middle, one part after the other. */
    open() { [...this.svg.children].forEach((path) => path.animate([{ transform: "scale(.4) rotate(-50deg)", transformOrigin: "100px 100px", opacity: 0 }, { transform: "none", transformOrigin: "100px 100px", opacity: 1 }], { duration: 373, delay: path.dataset.at * 33, easing: EASE, fill: "backwards" })); }
  }
    define("ui-donut", Donut);
})();
