/* Banava UI, Inlay set. <ui-reorder> 1.0.1. How to use it: spec/notes/reorder.md */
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
  // Inlay's own colours and motion. --inlay-frame is the frame: the primary colour, never lighter than white
  // text can stand on, and a deeper shade of it on a dark page. --inlay-on is what is written on the frame.
  // --inlay-out is the page around the frame, also inside the header, which turns the other colours round.
  // --inlay-page is what lies behind a component, so an opening can join it; --inlay-slot is a groove in that.
  // --inlay-ac is the accent as a tick on the page, dark or light enough to be seen there.
  // (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const lab = (from, l, by = "1") => `oklab(from var(${from}) ${l} calc(a*${by}) calc(b*${by}))`;
  const strong = "min(3.4,.052/max(hypot(a,b),.0001))"; // The pale primary colour of a dark page, back at full strength.
  style("inlay", `
:where(:root){--inlay-ease:cubic-bezier(.25,.8,.25,1);--inlay-out:var(--ui-bg);--inlay-dip:-.062;--inlay-frame:var(--ui-primary);--inlay-on:var(--ui-on-primary);--inlay-ac:var(--ui-accent);--inlay-page:var(--ui-bg)}
${nights("--inlay-dip:.075")}
:where(ui-card){--inlay-page:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-page:var(--ui-raised)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--inlay-page))}
@supports (color:oklab(from red l calc(a*${strong}) b)){:where(:root){--inlay-on:#fff;--inlay-frame:${lab("--ui-primary", "min(l,.45)")};--inlay-ac:${lab("--ui-accent", "min(l,.48)")}}${nights(`--inlay-frame:${lab("--ui-primary", ".38", strong)};--inlay-ac:${lab("--ui-accent", "max(l,.78)")}`)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:${lab("--inlay-page", "calc(l + var(--inlay-dip))", "1.35")}}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes inlay-turn{to{rotate:1turn}}
@keyframes inlay-breathe{50%{opacity:.4}}`);
  const EASE = "cubic-bezier(.25,.8,.25,1)";
  /* end motion */
  /* icons: menu */
  // Inlay's icons: an even two-pixel line with small round corners. The icon of what is chosen is solid. In a
  // drawing, what stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  };
  const sign = (text, weight, solid) => {
    const [shape, rest] = text.split("~"), [cut = "", line = ""] = (rest || "").split("|");
    const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
    if (!solid || rest === undefined) return svg(shape + cut + line);
    return svg(`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path fill="#fff" stroke="none" d="M0 0h24v24H0z"/>${cut}</mask><g mask="url(#m)" fill="#000">${shape}</g>${line}`);
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(sign(ICONS[name], weight, solid))}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--inlay-ac)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--ui-ink-3)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "var(--inlay-slot)", well: "var(--inlay-page)", page: "var(--inlay-page)", mid: "var(--ui-ink-3)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--inlay-ease)", time: ".28s", round: "14px", small: "9px", strong: 700, plain: 450,
    title: (px) => `font:700 ${px}px/1.2 var(--ui-font);letter-spacing:-.015em`,
    figure: (px) => `font:700 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: "outline:3px solid var(--inlay-ac);outline-offset:2px",
    /** Something to tap that can be chosen: a tile in the page that turns solid. */
    key: (s, on) => `${s}{border-radius:12px;background:var(--inlay-slot);color:var(--ui-ink)}${s}${on}{background:var(--ui-primary);color:var(--ui-on-primary);font-weight:700}${s}:active{box-shadow:inset 0 0 0 3px color-mix(in srgb,currentColor 45%,transparent)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:12px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650}${s}:active{box-shadow:inset 0 0 0 4px color-mix(in srgb,currentColor 45%,transparent)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** A small control beside other things: a tile. */
    knob: (s) => `${s}{border-radius:10px;background:var(--inlay-slot);color:var(--ui-ink)}${s}:active{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:10px;color:inherit}${s}:active{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:12px;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}${busy}{box-shadow:inset 0 0 0 2.5px var(--ui-primary)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:14px;background:var(--ui-surface)}`,
    /** A list that lies over the page for a moment: a piece of the frame. */
    float: (s) => `${s}{border:0;border-radius:14px;background:var(--inlay-frame);color:var(--inlay-on)}`,
    /** Something new comes in: it slides out of its groove. */
    arrive: (el, time = 260, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(18px)", clipPath: "inset(0 -4px 18px -4px)" }, { transform: "none", clipPath: "inset(-4px)" }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings are squares with round corners: the point at t, 0 to 1 clockwise from the middle of the top, in a picture of 200 by 200. */
    ring: (t) => {
      const R = 56, flat = 176 - 2 * R, turn = R * Math.PI / 2, side = flat + turn;
      let d = t * 4 * side + flat / 2, i = Math.floor(d / side + 1e-9);
      d -= i * side;
      const a = Math.max(0, d - flat) / R, x = -flat / 2 + Math.min(d, flat) + R * Math.sin(a), y = -flat / 2 - R * Math.cos(a), k = (i % 4) * Math.PI / 2;
      return [100 + x * Math.cos(k) - y * Math.sin(k), 100 + x * Math.sin(k) + y * Math.cos(k)];
    }, band: 20, thick: 28,
  };
  /* end look */
  /* reorder */
  // A list whose things are dragged into a new order by a handle beside each. The things are the app's own.
  const reorderStyle = `
ui-reorder{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;color:var(--ui-ink)}
ui-reorder>:not([data-ui]){grid-column:1;box-sizing:border-box;min-width:0}
ui-reorder:not([disabled])>ui-row{grid-column:1/-1;padding-right:50px}
ui-reorder>[data-ui="grip"]{all:unset;grid-column:2;position:relative;z-index:1;box-sizing:border-box;display:grid;place-items:center;width:48px;height:48px;color:${look.quiet};cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}
ui-reorder>[data-ui="grip"][data-away]{visibility:hidden}
ui-reorder>[data-ui="grip"]::before{content:"";width:24px;height:24px;${SIGN}}
ui-reorder>[data-ui="grip"]:focus-visible{${look.focus};outline-offset:-3px;border-radius:${look.small}}
ui-reorder>[data-ui="held"]{position:absolute;z-index:2;left:0;right:0;top:0;pointer-events:none}
ui-reorder[data-drag]{-webkit-user-select:none;user-select:none}
ui-reorder[data-drag]>:not([data-ui="held"]){transition:transform .24s ${look.ease}}
ui-reorder>[data-lifted]{z-index:3;transition:none!important}
ui-reorder>[data-ui="grip"][data-lifted]{z-index:4;color:var(--ui-ink);cursor:grabbing}
ui-reorder[data-drag]>ui-row::before{opacity:var(--_calm,0)}
ui-reorder[disabled]{grid-template-columns:minmax(0,1fr)}
ui-reorder[disabled]>[data-ui="grip"]{display:none}
ui-reorder>[data-ui="said"]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){ui-reorder>*{transition:none!important}}`;

  class SharedReorder extends UI {
    static observedAttributes = ["label", "disabled"];
    get items() { return [...this.children].filter((el) => !el.dataset.ui && !el.matches("script,style,template")); }
    build() {
      this.setAttribute("role", "group");
      this.held = this.part("span", "held", { "aria-hidden": "true" });
      this.held.style.display = "none";
      this.said = this.part("span", "said", { "aria-live": "assertive" });
      this.append(this.held, this.said);
      this._grips = [];
      new MutationObserver((list) => {
        if (list.some((one) => one.target === this) && !this._drag) this.draw();
        this.items.forEach((item, i) => this._grips[i]?.toggleAttribute("data-away", item.hasAttribute("data-pulled"))); // A row's own actions need the place.
      }).observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-pulled"] });
      this.addEventListener("pointerdown", (e) => { const at = this._grips.indexOf(e.target.closest?.('[data-ui="grip"]')); if (at >= 0 && !e.button) this.lift(at, e); });
      this.addEventListener("keydown", (e) => {
        const at = this._grips.indexOf(e.target), by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
        if (at < 0 || !by) return;
        e.preventDefault();
        const to = at + by;
        if (to < 0 || to >= this.items.length) return;
        this.put(at, to);
        this._grips[to].focus();
        this.said.textContent = `${to + 1} of ${this.items.length}`;
      });
    }
    /** Follows a finger: the others make room, and the page scrolls at its edges. */
    lift(at, e) {
      e.preventDefault();
      const items = this.items, item = items[at], grip = this._grips[at], tops = items.map((el) => el.offsetTop), highs = items.map((el, i) => (tops[i + 1] ?? el.offsetTop + el.offsetHeight) - tops[i]);
      const high = highs[at], start = e.clientY, scroller = this.scroller, from = scroller.scrollTop;
      let y = e.clientY, to = at, frame = 0;
      this._drag = true;
      this.flag("data-drag", true);
      for (const el of [item, grip]) el.toggleAttribute("data-lifted", true);
      Object.assign(this.held.style, { display: "", top: `${tops[at]}px`, height: `${item.offsetHeight}px` });
      grip.setPointerCapture?.(e.pointerId);
      const place = () => {
        const by = Math.min(tops.at(-1) + highs.at(-1) - high - tops[at] + 14, Math.max(-tops[at] + tops[0] - 14, y - start + scroller.scrollTop - from)), middle = tops[at] + by + high / 2;
        for (const el of [item, grip, this.held]) el.style.transform = `translateY(${by}px)`;
        to = items.findIndex((_, i) => middle < tops[i] + highs[i]);
        if (to < 0) to = items.length - 1;
        items.forEach((el, i) => {
          if (i === at) return;
          const off = i > at && i <= to ? -high : i < at && i >= to ? high : 0;
          for (const one of [el, this._grips[i]]) one.style.transform = off ? `translateY(${off}px)` : "";
        });
      };
      const edge = () => {
        const low = innerHeight - bar("bottom") - 90, top = bar("top") + 90, by = y > low ? (y - low) / 6 : y < top ? (y - top) / 6 : 0;
        if (by) { scroller.scrollTop += Math.max(-16, Math.min(16, by)); place(); }
        frame = requestAnimationFrame(edge);
      };
      frame = requestAnimationFrame(edge);
      const move = (m) => { if (m.pointerId === e.pointerId) { y = m.clientY; place(); } };
      const drop = (m) => {
        if (m.pointerId !== e.pointerId) return;
        cancelAnimationFrame(frame);
        for (const [type, what] of [["pointermove", move], ["pointerup", drop], ["pointercancel", drop]]) grip.removeEventListener(type, what);
        const box = item.getBoundingClientRect().top;
        this.flag("data-drag", false);
        this._grips.concat(items).forEach((el) => { el.style.transform = ""; el.toggleAttribute("data-lifted", false); });
        this.held.style.transform = "";
        this.held.style.display = "none";
        if (m.type === "pointerup" && to !== at) this.put(at, to);
        this._drag = false;
        this.draw();
        const by = box - item.getBoundingClientRect().top;
        if (by && !calm.matches && item.animate) { item.style.zIndex = 3; item.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(.22,.8,.2,1)" }).onfinish = () => { item.style.zIndex = ""; }; }
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", drop);
      grip.addEventListener("pointercancel", drop);
    }
    get scroller() {
      for (let el = this.parentElement; el && el !== doc.body; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) return el;
      return doc.scrollingElement || root;
    }
    put(from, to) {
      const items = this.items, item = items[from], next = to > from ? items[to].nextElementSibling : items[to];
      this.insertBefore(item, next);
      this.draw();
      this.tell("order", { from, to, item, items: this.items });
    }
    draw() {
      const items = this.items, grips = this._grips;
      while (grips.length > items.length) grips.pop().remove();
      while (grips.length < items.length) { const grip = this.part("button", "grip"); setIcon(grip, "menu"); grips.push(grip); }
      // Handles stand behind the things in the page and beside them on the screen.
      const last = items.at(-1);
      let after = last;
      for (const grip of grips) { if (after?.nextElementSibling !== grip) after ? after.after(grip) : this.append(grip); after = grip; }
      items.forEach((item, i) => { item.style.gridRow = grips[i].style.gridRow = i + 1; grips[i].setAttribute("aria-label", `Move ${item.label || item.textContent.trim().slice(0, 40) || i + 1}`); });
      this.setAttribute("aria-label", this.label || "List to put in order");
    }
  }
  reflect(SharedReorder, ["label"], ["disabled"]);
  /* end reorder */
  /* component */

  style("inlay-reorder", reorderStyle + `
ui-reorder>[data-ui="held"]{border-radius:12px;background:var(--ui-raised);box-shadow:inset 0 0 0 2.5px var(--ui-primary)}`);

  class Reorder extends SharedReorder {}
  define("ui-reorder", Reorder);
})();
