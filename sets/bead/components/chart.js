/* Banava UI, Bead set. <ui-chart> 1.0.2. How to use it: spec/notes/chart.md */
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
  // Bead's surfaces and motion. White cards with large corners and a soft shadow lie on a pale page. What is chosen
  // is a dark bead in one flat colour (light, at night), and it glides: it starts slowly, ends slowly and never
  // bounces. Live things and data take the accent.
  // Everything is solid: no gradient on a face and no bright line along an edge, because the owner found that too glassy.
  // --bead-page is what a component lies on, --bead-top a piece on it and --bead-sh its shadow: white and lifted on the
  // page (a card has the softer --bead-soft), a flat grey in a card. --bead-slot is a groove, --bead-rest data that isn't chosen, --bead-key the bead,
  // --bead-pill the white one that glides in a groove in a card.
  // --bead-live, -strong, -quiet, -edge, -good, -warn and -bad are the theme's own colours, kept dark (at night: light)
  // enough to be read on all of these. (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { live: ["--ui-accent", ".5", ".74"], strong: ["--ui-primary", ".46", ".82"], quiet: ["--ui-ink-2", ".48", ".76"], edge: ["--ui-ink-3", ".61", ".62"], good: ["--ui-good", ".44", ".81"], warn: ["--ui-warn", ".45", ".82"], bad: ["--ui-bad", ".48", ".78"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--bead-${name}:${how(...from)}`).join(";");
  const FLAT = "0 0 0 0 transparent,0 0 0 0 transparent";
  style("bead", `
@property --bead-x{syntax:"<number>";inherits:true;initial-value:0}
:where(:root){--bead-ease:cubic-bezier(.2,.7,.2,1);--bead-glide:cubic-bezier(.37,0,.63,1);--bead-soft:0 9px 18px -7px rgb(var(--ui-shade)/.17),0 1px 3px rgb(var(--ui-shade)/.09);--bead-high:0 14px 40px -14px rgb(var(--ui-shade)/.2),0 2px 8px rgb(var(--ui-shade)/.1);--bead-ksh:0 1px 2px rgb(var(--ui-shade)/.2);--bead-pill:var(--ui-surface);--bead-page:var(--ui-bg);--bead-top:var(--ui-surface);--bead-sh:0 2px 5px -2px rgb(var(--ui-shade)/.14),0 1px 2px rgb(var(--ui-shade)/.1);--bead-key:var(--ui-primary);--bead-fill:color-mix(in srgb,var(--ui-ink) 8%,var(--ui-surface));${read((from) => `var(${from})`)}}
${nights("--bead-soft:0 9px 18px -7px rgb(0 0 0/.6),0 1px 3px rgb(0 0 0/.4);--bead-high:0 0 0 1px var(--ui-line),0 22px 48px -10px #000;--bead-pill:color-mix(in srgb,var(--ui-ink) 27%,var(--ui-surface))")}
@supports (color:oklab(from red l a b)){:where(:root){${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`))}}
:where(ui-card){--bead-page:var(--ui-surface);--bead-top:var(--bead-fill);--bead-sh:${FLAT}}
:where(ui-sheet,ui-dialog,[data-bead-panel]){--bead-page:var(--ui-raised);--bead-top:var(--bead-fill);--bead-sh:${FLAT}}
:where(ui-card,ui-sheet,ui-dialog,[data-bead-panel]) :where(ui-card){--bead-page:var(--bead-fill);--bead-top:var(--ui-surface)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-bead-panel]){--bead-slot:color-mix(in srgb,var(--ui-ink) 8%,var(--bead-page));--bead-rest:color-mix(in srgb,var(--ui-ink) 28%,var(--bead-page))}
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
  const follow = (things, { by = 12, wait = 90, apart = 28, time = 420 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
  /* end motion */
  /* roll */
  /** Writes a figure. A number counts to its new value; the element has the new one at once, for whoever reads it, and shows the count over it. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    cancelAnimationFrame(el._count);
    delete el.dataset.beadCount;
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
      if (k >= 1) { delete el.dataset.beadCount; el.style.minWidth = ""; return; }
      const shown = el.dataset.beadCount = text.replace(b[0], (from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places }));
      el.style.minWidth = `${shown.length * .98}ch`; // what stands beside it keeps clear of a longer count
      el._count = requestAnimationFrame(step);
    };
    step(start);
  };
  /* end roll */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const GIVE = "transition:scale .32s var(--bead-ease),box-shadow .2s,color .16s", SHOWN = "outline:3px solid var(--bead-live);outline-offset:3px";
  const look = {
    ac: "var(--bead-live)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--bead-edge)", line: "var(--ui-line)", quiet: "var(--bead-quiet)",
    slot: "var(--bead-slot)", well: "var(--bead-top)", page: "var(--bead-page)", mid: "var(--bead-edge)", good: "var(--bead-good)", warn: "var(--bead-warn)", bad: "var(--bead-bad)",
    ease: "var(--bead-ease)", time: ".5s", round: "17px", small: "12px", strong: 600, plain: 400,
    title: (px) => `font:400 ${px}px/1.2 var(--ui-font);letter-spacing:-.01em`,
    figure: (px) => `font:400 ${px}px/1 var(--ui-font);letter-spacing:-.03em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a plain piece; chosen, it is the dark bead. */
    key: (s, on) => `${s}{border-radius:17px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}${on}{background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary)}${s}:active{scale:.95;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:17px;background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary);font-weight:400;${GIVE}}${s}:active{scale:.965;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** A small control beside other things: a round piece. */
    knob: (s) => `${s}{border-radius:22px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}:active{scale:.92;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:22px;color:inherit;${GIVE}}${s}:active{scale:.85;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--bead-live);outline-offset:-2px}`,
    /** The frame of something you write in: white on the page, grey in a card. While you write, a line of the accent goes round it. */
    box: (s, busy, wrong) => `${s}{border-radius:17px;background:var(--bead-top);box-shadow:inset 0 0 0 0 var(--bead-live),var(--bead-sh);transition:box-shadow .24s var(--bead-ease)}${busy}{box-shadow:inset 0 0 0 2px var(--bead-live),var(--bead-sh)}${wrong}{box-shadow:inset 0 0 0 2px var(--bead-bad),var(--bead-sh)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:24px;background:var(--bead-top);box-shadow:var(--bead-sh)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:22px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:var(--bead-high)}`,
    /** Something new comes in: it grows a little as it rises. */
    arrive: (el, time = 420, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(14px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 17, thick: 23,
  };
  /* end look */
  /* more-chart */
  // Several series in one chart, bars that stand on each other, and lines with their area filled.
  const manyChartStyle = `
ui-chart[data-several]>[data-ui="plot"],ui-chart[data-several]>[data-ui="labels"]{display:none}
ui-chart>[data-ui="many"]{position:relative;display:grid;gap:9px}
ui-chart [data-ui="many-plot"]{position:relative;display:grid;grid-template-columns:repeat(var(--_n),minmax(0,1fr));height:calc(var(--ui-chart-height,132px) + 20px);margin-bottom:var(--_bend,0px);border-bottom:var(--_floor,2px solid ${look.mid});isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="column"]{all:unset;position:relative;z-index:1;display:flex;align-items:flex-end;justify-content:center;gap:2px;box-sizing:border-box;min-width:0;padding:0 var(--_air,14%);translate:0 var(--_y,0px);cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="column"]::before{content:"";position:absolute;z-index:-1;inset:0 2px;border-radius:${look.small} ${look.small} 0 0}
ui-chart [data-ui="column"][aria-pressed="true"]::before{background:var(--_lit,${look.slot})}
ui-chart [data-ui="column"]:focus-visible{outline:3px solid ${look.ac};outline-offset:-2px;border-radius:${look.small}}
ui-chart [data-ui="column"]>i{flex:1 1 0;min-width:0;max-width:26px;height:calc(var(--_tall)*(100% - 20px));min-height:2px;border-radius:var(--_tip,3px) var(--_tip,3px) 0 0;background:var(--_paint,var(--_tone));transition:height .5s ${look.ease}}
ui-chart[type="stacked"] [data-ui="column"]{flex-direction:column-reverse;justify-content:flex-start;align-items:center}
ui-chart[type="stacked"] [data-ui="column"]>i{flex:none;width:100%;max-width:38px;border-radius:0}
ui-chart[type="stacked"] [data-ui="column"]>i[data-none]{display:none}
ui-chart[type="stacked"] [data-ui="column"]>i[data-top]{border-radius:var(--_tip,3px) var(--_tip,3px) 0 0}
ui-chart [data-ui="many-plot"]>svg{position:absolute;z-index:1;inset:20px 0 0;width:100%;height:calc(100% - 20px);overflow:visible;pointer-events:none}
ui-chart [data-ui="many-plot"]>svg>path{fill:none;opacity:1;stroke:var(--_tone);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
ui-chart [data-ui="many-plot"]>svg>path[data-part="under"]{fill:color-mix(in srgb,var(--_tone) var(--_fill,26%),transparent);stroke:none}
ui-chart [data-ui="many-plot"]>svg>path[data-at="1"]{stroke-dasharray:7 6}
ui-chart [data-ui="many-plot"]>svg>path[data-at="2"]{stroke-dasharray:1 7}
ui-chart [data-ui="many-dot"]{position:absolute;z-index:2;left:var(--_l);top:calc(20px + var(--_drop)*(100% - 20px));box-sizing:border-box;width:15px;height:15px;margin:-7.5px;border:3.5px solid var(--ui-bg);border-radius:${look.small === "3px" ? "0" : "50%"};background:var(--_tone);outline:2px solid var(--_tone);outline-offset:-1px;pointer-events:none;transition:left .26s ${look.ease},top .26s ${look.ease}}
ui-chart [data-ui="many-goal"]{position:absolute;z-index:0;left:0;right:0;bottom:calc(var(--_goal)*(100% - 20px));border-top:2px dashed ${look.mid};pointer-events:none}
ui-chart [data-ui="many-labels"]{display:grid;grid-template-columns:repeat(var(--_n),minmax(0,1fr));margin-top:-2px;color:${look.quiet};font-size:15px;line-height:20px;text-align:center}
ui-chart [data-ui="many-labels"]>span{translate:0 calc(var(--_y,0px) - var(--_bend,0px));white-space:nowrap}
ui-chart [data-ui="many-labels"]>[data-on]{color:var(--ui-ink);font-weight:${look.strong}}
ui-chart [data-ui="series"]{display:flex;flex-wrap:wrap;gap:7px 18px;margin-top:4px;font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.3}
ui-chart [data-ui="series"]>span{display:inline-flex;align-items:center;gap:8px}
ui-chart [data-ui="series"]>span::before{content:"";flex:none;width:13px;height:13px;border-radius:${look.small === "3px" ? "0" : "4px"};background:var(--_tone);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 45%,transparent)}
ui-chart [data-ui="series"] b{font-weight:${look.strong};font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="many"] *{transition:none!important}}`;
  /** values="1,2;3,4" as [[1, 2], [3, 4]] */
  const seriesIn = (el) => (el.getAttribute("values") || "").split(";").map((one) => one.split(",").map((v) => Number(v) || 0));
  /** Draws the chart if it is one of these; if not, takes its own drawing away and leaves it to the set. bend: how far the ends hang, in px. */
  const drawMany = (el, bend = 0) => {
    const rows = seriesIn(el), type = el.type, several = el.hasAttribute("values") && (rows.length > 1 || type === "area" || type === "stacked");
    el.toggleAttribute("data-several", several);
    if (!several) { el._many?.remove(); el._manyKey = ""; return false; }
    const n = Math.max(...rows.map((row) => row.length)), texts = (name) => (el.getAttribute(name) || "").split(",").map((one) => one.trim()), labels = texts("labels"), names = el.hasAttribute("names") ? texts("names") : labels, kinds = texts("series"), lines = type === "line" || type === "area", stacked = type === "stacked";
    const word = el.unit, tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word, goal = el.num("goal", 0), at = Math.min(Math.max(0, el.num("selected", n - 1)), n - 1);
    const sums = Array.from({ length: n }, (_, i) => rows.reduce((sum, row) => sum + Math.max(0, row[i] || 0), 0)), top = el.num("max", Math.max(goal, ...(stacked ? sums : rows.flat()), 0)) || 1;
    const tone = (i) => `color-mix(in oklab,${look.ac} ${Math.round(rows.length < 2 ? 100 : 100 - i * 46 / (rows.length - 1))}%,${look.page})`, x = (i) => (i + .5) / n * 100, hang = (i) => bend * (2 * x(i) / 100 - 1) ** 2;
    if (!el._many) {
      el._many = el.part("div", "many");
      el._many.addEventListener("click", (e) => { const column = e.target.closest('[data-ui="column"]'); if (column) el.choose(+column.dataset.at); });
      el._many.addEventListener("pointermove", (e) => {
        const plot = el._many.firstChild, box = plot.getBoundingClientRect();
        if (e.buttons && plot.contains(e.target)) el.choose(Math.min(el.count - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * el.count))));
      });
    }
    if (!el._many.isConnected) el.append(el._many);
    const many = el._many, key = `${n} ${rows.length} ${type}`, fresh = key !== el._manyKey;
    many.style.setProperty("--_n", n);
    many.style.setProperty("--_bend", `${bend}px`);
    if (fresh) {
      el._manyKey = key;
      const plot = el.part("div", "many-plot"), foot = el.part("div", "many-labels", { "aria-hidden": "true" }), legend = el.part("div", "series");
      plot.append(...Array.from({ length: n }, (_, i) => { const column = el.part("button", "column"); column.dataset.at = i; column.style.setProperty("--_y", `${hang(i)}px`); if (!lines) column.append(...rows.map((_, k) => { const bar = doc.createElement("i"); bar.style.setProperty("--_tone", tone(k)); bar.style.setProperty("--_tall", 0); return bar; })); return column; }), el.part("span", "many-goal", { "aria-hidden": "true" }));
      if (lines) {
        const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = rows.map((_, k) => `${type === "area" ? '<path data-part="under"/>' : ""}<path data-part="over" ${rows.length > 1 ? `data-at="${k}"` : ""}/>`).reverse().join("");
        plot.append(svg, ...rows.map((_, k) => { const dot = el.part("span", "many-dot", { "aria-hidden": "true" }); dot.style.setProperty("--_tone", tone(k)); return dot; }));
      }
      foot.append(...Array.from({ length: n }, (_, i) => { const label = doc.createElement("span"); label.style.setProperty("--_y", `${hang(i)}px`); return label; }));
      legend.append(...(rows.length > 1 ? rows.map((_, k) => { const one = doc.createElement("span"); one.style.setProperty("--_tone", tone(k)); one.append(doc.createElement("span"), doc.createElement("b")); return one; }) : []));
      many.replaceChildren(plot, ...(labels.some(Boolean) ? [foot] : []), ...(rows.length > 1 ? [legend] : []));
      if (!calm.matches) plot.getBoundingClientRect(); // Bars start flat, then grow.
    }
    const plot = many.firstChild, columns = [...plot.querySelectorAll('[data-ui="column"]')], goalLine = plot.querySelector('[data-ui="many-goal"]'), said = (v) => (v ?? 0).toLocaleString() + tight;
    columns.forEach((column, i) => {
      column.setAttribute("aria-pressed", i === at);
      column.setAttribute("aria-label", `${names[i] || i + 1}: ${rows.map((row, k) => `${kinds[k] || ""} ${said(row[i])}`.trim()).join(", ")} ${unit}`.trim());
      const last = rows.findLastIndex((row) => row[i] > 0);
      [...column.children].forEach((bar, k) => { const v = Math.max(0, rows[k][i] || 0); bar.style.setProperty("--_tall", v / top); bar.toggleAttribute("data-none", !v); bar.toggleAttribute("data-top", k === last); });
    });
    goalLine.style.display = goal ? "" : "none";
    goalLine.style.setProperty("--_goal", Math.min(1, goal / top));
    if (lines) {
      const f = (v) => v.toFixed(2), high = (plot.clientHeight || 152) - 20, paths = [...plot.querySelectorAll("path")].reverse(), dots = [...plot.querySelectorAll('[data-ui="many-dot"]')];
      rows.forEach((row, k) => {
        const m = row.length, y = (i) => 100 - Math.max(0, row[i]) / top * 100 + hang(i) / high * 100, all = row.map((_, i) => y(i)), slope = all.map((v, i) => { const a = v - all[i - 1], b = all[i + 1] - v; return i && i < m - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0; }), third = 100 / n / 3;
        let d = `M${f(x(0))} ${f(all[0])}`;
        for (let i = 1; i < m; i++) d += look.small === "3px" ? `L${f(x(i))} ${f(all[i])}` : `C${f(x(i - 1) + third)} ${f(all[i - 1] + slope[i - 1] / 3)} ${f(x(i) - third)} ${f(all[i] - slope[i] / 3)} ${f(x(i))} ${f(all[i])}`;
        const [over, under] = type === "area" ? paths.slice(k * 2, k * 2 + 2) : [paths[k]];
        for (const path of [over, under]) path?.style.setProperty("--_tone", tone(k));
        over.setAttribute("d", d);
        under?.setAttribute("d", `${d}L${f(x(m - 1))} ${f(100 + hang(m - 1) / high * 100)}${bend ? `Q50 ${f(100 - bend / high * 100 * (2 * x(0) / 100 - 1) ** 2)} ` : "L"}${f(x(0))} ${f(100 + hang(0) / high * 100)}Z`);
        dots[k].style.setProperty("--_l", `${x(at)}%`);
        dots[k].style.setProperty("--_drop", (all[at] ?? 100) / 100);
        dots[k].style.display = at < m ? "" : "none";
      });
      if (fresh && !calm.matches && plot.animate) plot.querySelector("svg").animate([{ clipPath: "inset(-20px 100% -20px 0)" }, { clipPath: "inset(-20px -10px -20px 0)" }], { duration: 620, easing: "ease-in-out" });
    }
    const foot = many.querySelector('[data-ui="many-labels"]'), legend = many.querySelector('[data-ui="series"]');
    if (foot) [...foot.children].forEach((label, i) => { label.textContent = labels[i] || ""; label.toggleAttribute("data-on", i === at); });
    if (legend) [...legend.children].forEach((one, k) => { one.firstChild.textContent = kinds[k] || `${k + 1}`; one.lastChild.textContent = said(rows[k][at]); });
    const value = stacked ? sums[at] : rows[0][at] ?? 0, day = doc.createElement("b"), label = doc.createElement("span");
    roll(el.number, value.toLocaleString() + tight, value >= (el._was ?? value));
    el._was = value;
    el.unitText.textContent = unit;
    day.textContent = names[at] || "";
    label.textContent = el.label;
    el.about.replaceChildren(day, label);
    el.setAttribute("aria-label", el.label || "Chart");
    return true;
  };
  /* end more-chart */
  /* component */

  // Up to twelve values are solid bars that grow one after the other. More of them are columns of dots, whose top dot is as
  // large as what is left over. When the values change, even to another number of columns, the dots regroup from left to right.
  style("bead-chart", `
ui-chart{--_foot:30px;display:block;color:var(--ui-ink);font:400 15px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-chart>[data-ui="head"]{display:grid;gap:3px;margin-bottom:14px}
ui-chart [data-ui="about"]{order:-1;display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:var(--bead-quiet);font-size:var(--ui-text);line-height:1.25}
ui-chart [data-ui="about"] b{color:var(--ui-ink);font-size:calc(var(--ui-text)*1.0625);font-weight:400}
ui-chart [data-ui="figure"]{display:flex;align-items:baseline;gap:8px;font:400 58px/1.06 var(--ui-font);letter-spacing:-.04em}
ui-chart [data-ui="unit"]{font:400 19px/1 var(--ui-font);letter-spacing:0;color:var(--bead-quiet)}
ui-chart>[data-ui="plot"]{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--_gap,7px);height:calc(var(--ui-chart-height,132px) + var(--_head,0px));isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="bar"]{all:unset;position:relative;overflow:clip;border-radius:0 0 var(--_round,11px) var(--_round,11px);cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="bar"]::before,ui-chart [data-ui="bar"]::after{position:absolute;inset:var(--_head,0px) 0 0;transform:translateY(calc((1 - max(var(--_tall),.02))*100%));transition:transform .7s calc(var(--_i)*28ms) var(--bead-ease),background .24s,color .24s}
ui-chart [data-ui="bar"]::before{content:"";border-radius:var(--_round,11px);background:var(--bead-rest)}
ui-chart [data-ui="bar"][aria-pressed="true"]::before{background:var(--bead-live)}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"]::after{content:attr(data-text);text-align:center;color:var(--bead-quiet);translate:0 -23px;inset:var(--_head,0px) -6px 0}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"][aria-pressed="true"]::after{color:var(--ui-ink);font-size:16px}
ui-chart[goal][data-few]:not([type="line"]) [data-ui="bar"]::after{z-index:2;background:linear-gradient(var(--bead-page) 0 0) 50% 0/min(var(--_len,2)*9px + 8px,100% - 6px) 17px no-repeat}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"][data-long]{overflow:visible clip}
ui-chart [data-ui="bar"]:focus-visible{outline:3px solid var(--bead-live);outline-offset:2px;border-radius:12px;z-index:3}
ui-chart[data-dots] [data-ui="bar"]::before{display:none}
ui-chart>[data-ui="plot"]>svg{position:absolute;left:0;width:100%;overflow:visible;pointer-events:none}
ui-chart>[data-ui="plot"]>[data-ui="dots"]{top:0;height:100%}
ui-chart:not([data-dots]) [data-ui="dots"]{display:none}
ui-chart [data-ui="dots"] path{fill:none;stroke:var(--bead-rest);stroke-linecap:round;transition:stroke .24s}
ui-chart [data-ui="dots"] [data-on] path{stroke:var(--bead-live)}
ui-chart [data-ui="goal"]{position:absolute;z-index:1;left:0;right:0;bottom:calc(var(--_goal)*(100% - var(--_head,0px)));height:0;border-top:1.75px dashed var(--ui-ink);pointer-events:none}
ui-chart>[data-ui="labels"]{position:relative;isolation:isolate;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--_gap,7px);height:var(--_foot);align-items:end;text-align:center;font-size:15px;line-height:22px;color:var(--bead-quiet);pointer-events:none}
ui-chart>[data-ui="labels"]>span:not([data-ui]){grid-row:1;overflow:hidden;white-space:nowrap;transition:color .24s}
ui-chart>[data-ui="labels"]>[data-on]{color:var(--ui-ink);overflow:visible!important}
ui-chart>[data-ui="labels"]>[data-ui="patch"]{display:none;position:absolute;left:0;top:7px;width:calc((100% + var(--_gap,7px))/var(--_count,1) - var(--_gap,7px));height:4px;translate:calc(var(--_at,0)*(100% + var(--_gap,7px))) 0;transition:translate .5s var(--bead-glide)}
ui-chart>[data-ui="labels"]>[data-ui="patch"]::before{content:"";position:absolute;inset:0 min(0px,50% - 6px);border-radius:2px;background:var(--bead-live)}
ui-chart[data-bare]{--_foot:12px}
ui-chart[data-bare]>[data-ui="labels"]>span:not([data-ui]){visibility:hidden}
ui-chart[data-bare]>[data-ui="labels"]>[data-ui="patch"]{display:block}
ui-chart[data-many]{--_gap:4px;--_round:8px}
ui-chart[data-dots],ui-chart[type="line"]{--_gap:0px}
ui-chart[type="line"] [data-ui="bar"]::before{display:none}
ui-chart>[data-ui="plot"]>[data-ui="line"]{top:14px;height:calc(100% - 14px)}
ui-chart[type="line"] [data-ui="goal"]{bottom:calc(var(--_goal)*(100% - 14px))}
ui-chart [data-ui="line"]>path{stroke:var(--ui-ink);stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round;fill:none;vector-effect:non-scaling-stroke;transition:d .7s var(--bead-ease)}
ui-chart [data-ui="line"]>path:first-child{stroke:none}
ui-chart [data-ui="line"] stop{stop-color:var(--bead-live);stop-opacity:.3}
ui-chart [data-ui="line"] stop:last-child{stop-opacity:.02}
ui-chart [data-ui="dot"]{position:absolute;z-index:2;inset:14px 0 0;translate:calc(var(--_x)*1%) calc(var(--_tall)*100%);transition:translate .5s var(--bead-glide);pointer-events:none}
ui-chart [data-ui="dot"]::after{content:"";position:absolute;left:-9px;top:-9px;width:18px;height:18px;box-sizing:border-box;border-radius:50%;background:var(--bead-live);box-shadow:0 0 0 3.5px var(--bead-page)}
ui-chart:not([type="line"]) [data-ui="dot"],ui-chart:not([type="line"])>[data-ui="plot"]>[data-ui="line"]{display:none}
${manyChartStyle}
ui-chart>[data-ui="many"]{--_tip:7px;--_floor:0}
ui-chart[type="stacked"] [data-ui="column"]>i:first-child{border-radius:0 0 7px 7px}
ui-chart [data-ui="many-labels"]>[data-on],ui-chart [data-ui="series"] b{font-weight:500}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="bar"]::before,ui-chart [data-ui="bar"]::after,ui-chart [data-ui="dot"],ui-chart [data-ui="patch"],ui-chart path{transition:none!important}}`);

  const list = (text) => (text || "").split(",").map((item) => item.trim());

  class Chart extends UI {
    static observedAttributes = ["type", "values", "labels", "names", "selected", "goal", "max", "unit", "label", "series"];
    get values() { const all = seriesIn(this); return !this.hasAttribute("values") ? [] : all.length > 1 ? all : all[0]; }
    set values(values) { this.setAttribute("values", Array.isArray(values[0]) ? values.map((row) => row.join(",")).join(";") : values.join(",")); }
    get count() { return this.hasAttribute("values") ? Math.max(...seriesIn(this).map((row) => row.length)) : 0; }
    get selected() { return Math.min(Math.max(0, this.num("selected", this.count - 1)), Math.max(0, this.count - 1)); }
    set selected(at) { this.setAttribute("selected", at); }
    build() {
      this.setAttribute("role", "group");
      const head = this.part("div", "head");
      const figure = this.part("span", "figure", { "aria-live": "polite" });
      this.number = this.part("span", "number");
      this.unitText = this.part("span", "unit");
      figure.append(this.number, this.unitText);
      this.about = this.part("span", "about");
      head.append(figure, this.about);
      this.plot = this.part("div", "plot");
      this.goalLine = this.part("span", "goal", { "aria-hidden": "true" });
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("viewBox", "0 0 100 100");
      this.svg.setAttribute("preserveAspectRatio", "none");
      this.svg.setAttribute("aria-hidden", "true");
      this.svg.dataset.ui = "line";
      const id = "bead-under-" + (Chart.made = (Chart.made || 0) + 1);
      this.svg.innerHTML = `<path fill="url(#${id})" style="fill:url(#${id})"/><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop/><stop offset="1"/></linearGradient></defs><path/>`;
      this.dotted = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.dotted.dataset.ui = "dots";
      this.dotted.setAttribute("aria-hidden", "true");
      this.dot = this.part("span", "dot", { "aria-hidden": "true" });
      this.foot = this.part("div", "labels", { "aria-hidden": "true" });
      this.patch = this.part("span", "patch");
      this.foot.append(this.patch);
      this.append(head, this.plot, this.foot);
      if (globalThis.ResizeObserver) new ResizeObserver(() => { if (this._cols && this._size !== `${this.plot.clientWidth} ${this.plot.clientHeight}`) this.dots(this._cols.to, this._cols.at, true); }).observe(this.plot);
      this.plot.addEventListener("click", (e) => this.choose(this.bars().findIndex((bar) => bar.contains(e.target))));
      this.plot.addEventListener("pointermove", (e) => {
        if (!e.buttons) return;
        const box = this.plot.getBoundingClientRect();
        this.choose(Math.min(this.values.length - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * this.values.length))));
      });
    }
    bars() { return [...this.plot.querySelectorAll('[data-ui="bar"]')]; }
    choose(at) {
      if (at < 0 || at === this.selected) return;
      this.selected = at;
      const all = seriesIn(this);
      this.tell("change", { selected: at, value: all.length > 1 ? all.map((row) => row[at]) : all[0][at] });
    }
    /** Columns of dots. parts: how high each is, 0 to 1. They set off from what is shown now, seen at the same places. */
    dots(parts, at, still) {
      const wide = this.plot.clientWidth, tall = this.plot.clientHeight, n = parts.length, shown = this._cols?.now;
      cancelAnimationFrame(this._frame);
      this._size = `${wide} ${tall}`;
      const now = parts.map((to, i) => { if (!shown?.length) return 0; const x = Math.max(0, (i + .5) / n * shown.length - .5), a = Math.floor(x), b = Math.min(shown.length - 1, a + 1); return shown[a] + (shown[b] - shown[a]) * (x - a); });
      const from = [...now], same = shown?.length === n && parts.every((to, i) => Math.abs(to - shown[i]) < 1e-4);
      this._cols = { to: parts, now, at };
      if (!wide || !tall) return;
      const room = wide / n, across = Math.max(1, Math.round(room / 10 - .5)), step = room / (across + (across > 1 ? .7 : 0)), size = step * .8, floor = tall - size / 2, f = (v) => v.toFixed(2);
      const make = (tag) => doc.createElementNS("http://www.w3.org/2000/svg", tag);
      if (this.dotted.childElementCount !== n) this.dotted.replaceChildren(...parts.map(() => { const one = make("g"), column = make("path"), tip = make("path"); one.append(column, tip); return one; }));
      const xs = Array.from({ length: across }, (_, k) => (k - (across - 1) / 2) * step), all = [...this.dotted.children];
      all.forEach((one, i) => { one.toggleAttribute("data-on", i === at); one.firstChild.style.cssText = `stroke-width:${f(size)};stroke-dasharray:0 ${step.toFixed(3)}`; });
      const show = (i) => {
        const dots = now[i] * tall / step, full = Math.floor(dots + 1e-3), left = Math.max(0, dots - full), mid = (i + .5) * room, [column, tip] = all[i].children;
        column.setAttribute("d", full ? xs.map((x) => `M${f(mid + x)} ${f(floor)}v${f(-(full - 1) * step - .02)}`).join("") : "");
        // Less than a whole dot is a smaller one, with as much area as is left.
        tip.setAttribute("d", left > .04 ? xs.map((x) => `M${f(mid + x)} ${f(floor - full * step)}h.01`).join("") : "");
        tip.style.strokeWidth = f(size * Math.sqrt(left));
      };
      if (still || same || calm.matches) { parts.forEach((to, i) => { now[i] = to; show(i); }); return; }
      const start = performance.now(), sweep = 420, time = 620;
      const run = () => {
        const t = performance.now() - start;
        parts.forEach((to, i) => { const p = Math.min(1, Math.max(0, (t - i / n * sweep) / time)); now[i] = from[i] + (to - from[i]) * (1 - (1 - p) ** 3); show(i); });
        if (t < sweep + time && this.isConnected) this._frame = requestAnimationFrame(run);
        else parts.forEach((to, i) => { now[i] = to; show(i); });
      };
      run();
    }
    /** A smooth line through the middle of each step, that never swings past a value. */
    line(values, top, at, fresh) {
      const n = values.length, x = (i) => (i + .5) / n * 100, y = (v) => 100 - Math.max(0, v) / top * 100;
      const slope = values.map((v, i) => {
        const a = v - values[i - 1], b = values[i + 1] - v;
        return i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0;
      });
      const third = 100 / n / 3, f = (v) => v.toFixed(2);
      let d = `M${f(x(0))} ${f(y(values[0]))}`;
      for (let i = 1; i < n; i++) d += `C${f(x(i - 1) + third)} ${f(y(values[i - 1] + slope[i - 1] / 3))} ${f(x(i) - third)} ${f(y(values[i] - slope[i] / 3))} ${f(x(i))} ${f(y(values[i]))}`;
      this.svg.lastChild.setAttribute("d", d);
      this.svg.firstChild.setAttribute("d", `${d}V100H${f(x(0))}Z`);
      if (fresh) { this.dot.style.transition = "none"; requestAnimationFrame(() => { this.dot.style.transition = ""; }); }
      this.dot.style.setProperty("--_x", x(at));
      this.dot.style.setProperty("--_tall", y(values[at]) / 100);
      if (fresh && !calm.matches && this.svg.animate) {
        this.svg.animate([{ clipPath: "inset(-10px 100% -10px 0)" }, { clipPath: "inset(-10px -10px -10px 0)" }], { duration: 760, easing: "cubic-bezier(.4,0,.2,1)" });
        this.dot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 420, fill: "backwards" });
      }
    }
    draw(name) {
      if (drawMany(this)) return;
      const values = this.values;
      const labels = list(this.getAttribute("labels"));
      const names = this.hasAttribute("names") ? list(this.getAttribute("names")) : labels;
      const goal = this.num("goal", 0);
      const word = this.getAttribute("unit") || "", tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word;
      const top = this.num("max", Math.max(goal, ...values, 0)) || 1;
      const at = this.selected;
      let bars = this.bars();
      const fresh = bars.length !== values.length;
      if (fresh) {
        bars = values.map((_, i) => { const bar = this.part("button", "bar"); bar.style.setProperty("--_i", i); return bar; });
        this.plot.replaceChildren(...bars, this.goalLine, this.dotted, this.svg, this.dot);
        if (!calm.matches) bars.forEach((bar) => getComputedStyle(bar, "::before").height); // Bars start flat, then grow.
      }
      // Up to eight bars carry their own figures, if those are short.
      const words = values.map((value) => value.toLocaleString() + tight), few = values.length <= 8 && words.every((text) => text.length <= 5);
      this.toggleAttribute("data-few", few);
      this.plot.style.setProperty("--_head", few && this.type !== "line" ? "26px" : "0px");
      this.toggleAttribute("data-many", values.length > 8);
      const dots = values.length > 12 && this.type !== "line";
      this.toggleAttribute("data-dots", dots);
      this.toggleAttribute("data-bare", !labels.some(Boolean));
      bars.forEach((bar, i) => {
        bar.style.setProperty("--_tall", Math.max(0, values[i] / top));
        bar.dataset.text = words[i];
        bar.style.setProperty("--_len", words[i].length); // The goal line leaves a gap as wide as the figure.
        bar.toggleAttribute("data-long", words[i].length > 3); // A long figure may reach into the space beside its bar.
        bar.toggleAttribute("data-met", goal > 0 && values[i] >= goal);
        bar.setAttribute("aria-pressed", i === at);
        bar.setAttribute("aria-label", `${names[i] || i + 1}, ${values[i].toLocaleString()}${tight} ${unit}`.trim());
      });
      if (this.type === "line" && values.length) this.line(values, top, at, fresh || name === "type");
      this.goalLine.hidden = !goal;
      this.goalLine.style.setProperty("--_goal", this.type === "line" ? goal / top : Math.min(1, goal / top));
      if (dots) this.dots(values.map((value) => Math.max(0, Math.min(1, value / top))), at); else this._cols = null;
      this.foot.style.setProperty("--_count", values.length || 1);
      this.foot.style.setProperty("--_at", at);
      while (this.patch.nextSibling) this.patch.nextSibling.remove();
      this.foot.append(...values.map((_, i) => { const el = doc.createElement("span"); el.textContent = labels[i] || ""; el.toggleAttribute("data-on", i === at); return el; }));
      const value = values[at] ?? 0;
      roll(this.number, value.toLocaleString() + tight, value >= (this._was ?? value));
      this._was = value;
      this.unitText.textContent = unit;
      const day = doc.createElement("b");
      day.textContent = names[at] || "";
      const label = doc.createElement("span");
      label.textContent = this.getAttribute("label") || "";
      this.about.replaceChildren(day, label);
      this.setAttribute("aria-label", this.getAttribute("label") || "Chart");
    }
  }
  reflect(Chart, ["label", "unit", "type", "labels", "names", "goal", "max", "series"]);
  define("ui-chart", Chart);
})();
