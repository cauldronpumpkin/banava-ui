/* Banava UI, Etch set. <ui-suggest> 2.0.1. How to use it: spec/notes/suggest.md */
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
  // Etch's own motion and lines. --etch-ac is the app's accent as a line, a tick or a word on the page:
  // the same colour, made darker on a light page or lighter on a dark one when it would be hard to read.
  const clear = (limit) => `--etch-ac:oklch(from var(--ui-accent) ${limit} c h)`;
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  style("etch", `
:where(:root){--etch-ease:cubic-bezier(.2,.75,.2,1);--etch-ac:var(--ui-accent)}
@supports (color:oklch(from red l c h)){:where(:root){${clear("min(l,.46)")}}${nights(clear("max(l,.78)"))}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@property --_dot{syntax:"<length>";inherits:false;initial-value:0px}
@keyframes etch-turn{to{rotate:1turn}}
@keyframes etch-breathe{50%{opacity:.35}}`);
  const EASE = "cubic-bezier(.2,.75,.2,1)";
  /** Titles and large figures: the theme's display font if it has one. */
  const big = "var(--ui-display,var(--ui-font))";
  /* end motion */
  /* icons: close warn */
  // Etch's icons: one fine, even line, open where a shape doesn't need closing. weight makes the line of
  // a chosen one heavier.
  const ICONS = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.9) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight) => name ? el.style.setProperty("--_icon", icon(name, weight)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--etch-ac)", pick: "var(--ui-accent)", onPick: "var(--ui-on-accent)", edge: "var(--ui-ink-3)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "color-mix(in srgb,var(--ui-ink) 7%,var(--ui-bg))", well: "var(--ui-raised)", page: "var(--ui-bg)", mid: "var(--ui-ink-3)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--etch-ease)", time: ".3s", round: "22px", small: "13px", strong: 700, plain: 500,
    title: (px) => `font:450 ${px}px/1.25 ${big};letter-spacing:-.015em`,
    figure: (px) => `font:450 ${px}px/1 ${big};letter-spacing:-.035em`,
    focus: "outline:3px solid var(--ui-ink);outline-offset:3px",
    /** Something to tap that can be chosen: the thin line goes round it, and turns heavy. */
    key: (s, on) => `${s}{border-radius:20px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);color:var(--ui-ink);transition:box-shadow .2s var(--etch-ease)}${s}:active{box-shadow:inset 0 0 0 4px var(--etch-ac)}${s}${on}{box-shadow:inset 0 0 0 5px var(--etch-ac);color:var(--etch-ac);font-weight:700}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:32px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:700}${s}:active{box-shadow:inset 0 0 0 60px color-mix(in srgb,currentColor 16%,transparent)}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** A small control beside other things: ringed. */
    knob: (s) => `${s}{border-radius:24px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);color:var(--ui-ink)}${s}:active{box-shadow:inset 0 0 0 5px var(--etch-ac);color:var(--etch-ac)}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:24px;color:var(--ui-ink)}${s}:active{box-shadow:inset 0 0 0 5px var(--etch-ac);color:var(--etch-ac)}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-2px}`,
    /** The frame of something you write in. */
    box: (s, busy, wrong) => `${s}{border-radius:22px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);transition:box-shadow .2s var(--etch-ease)}${busy}{box-shadow:inset 0 0 0 4px var(--etch-ac)}${wrong}{box-shadow:inset 0 0 0 4px var(--ui-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:22px;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:2px solid var(--ui-ink-3);border-radius:22px;background:var(--ui-raised);color:var(--ui-ink)}`,
    /** Something new comes in: it is uncovered from its left, as a line is drawn. */
    arrive: (el, time = 320, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ clipPath: "inset(-6px 100% -6px -6px)" }, { clipPath: "inset(-6px)" }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 12, thick: 20,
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
  /* line */
  // The one line. Components that stand under each other share it: it crosses one, goes down the side, comes back across the
  // next, and ends in the main button or in a small ring. Each component says in _rail() where the line crosses it; the column
  // they stand in draws it as one path, in the first of them. Alone, a component keeps its own piece, with both ends finished.
  const EDGE = 1, TURN = 18, SIDE = 20;
  style("etch-line", `
svg[data-ui="line"]:not(#_){position:absolute;top:0;left:0;width:1px;height:1px;margin:0;overflow:visible;pointer-events:none;rotate:none}
svg[data-ui="line"]:not(#_) path{fill:none;stroke:var(--ui-ink-3);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:none;opacity:1}
svg[data-ui="line"]:not(#_) circle{fill:var(--etch-page,var(--ui-bg));stroke:var(--ui-ink-3);stroke-width:2.25}`);
  const n1 = (v) => Math.round(v * 10) / 10;
  /** A path through [x, y] points with round turns; a third number is the radius of that turn. */
  const bend = (all, r = TURN) => {
    const p = all.filter((a, i) => !i || Math.hypot(a[0] - all[i - 1][0], a[1] - all[i - 1][1]) > .4);
    return p.map((a, i) => {
      const b = p[i - 1], c = p[i + 1];
      if (!b) return `M${n1(a[0])} ${n1(a[1])}`;
      const before = Math.hypot(b[0] - a[0], b[1] - a[1]), after = c && Math.hypot(c[0] - a[0], c[1] - a[1]);
      const turn = c && Math.min(a[2] ?? r, before / 2, after / 2), flat = c && Math.abs((a[0] - b[0]) * (c[1] - a[1]) - (a[1] - b[1]) * (c[0] - a[0])) < .5;
      if (!c || flat || turn < .5) return `L${n1(a[0])} ${n1(a[1])}`;
      const at = (q, long) => `${n1(a[0] + (q[0] - a[0]) / long * turn)} ${n1(a[1] + (q[1] - a[1]) / long * turn)}`;
      return `L${at(b, before)}Q${n1(a[0])} ${n1(a[1])} ${at(c, after)}`;
    }).join("");
  };
  /** The same way as points close to each other. `turns` has, for each of the given points, how far along its bend starts, is halfway and ends. */
  const along = (all, r = TURN) => {
    const seat = [], p = [];
    for (const a of all) { const b = p.at(-1); if (!b || Math.hypot(a[0] - b[0], a[1] - b[1]) > .4) p.push(a); seat.push(p.length - 1); }
    const way = [[p[0][0], p[0][1]]], far = [0], turns = [[0, 0, 0]];
    const to = (x, y) => { const [a, b] = way.at(-1), long = Math.hypot(x - a, y - b); if (long > .05) { way.push([x, y]); far.push(far.at(-1) + long); } };
    p.slice(1).forEach((a, i) => {
      const b = p[i], c = p[i + 2];
      if (!c) { to(a[0], a[1]); turns.push([far.at(-1), far.at(-1), far.at(-1)]); return; }
      const before = Math.hypot(b[0] - a[0], b[1] - a[1]), after = Math.hypot(c[0] - a[0], c[1] - a[1]), turn = Math.min(a[2] ?? r, before / 2, after / 2), mark = [];
      const s = [a[0] + (b[0] - a[0]) / before * turn, a[1] + (b[1] - a[1]) / before * turn], e = [a[0] + (c[0] - a[0]) / after * turn, a[1] + (c[1] - a[1]) / after * turn], n = 2 * Math.ceil(turn / 2);
      to(s[0], s[1]); mark.push(far.at(-1));
      for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; to(u * u * s[0] + 2 * t * u * a[0] + t * t * e[0], u * u * s[1] + 2 * t * u * a[1] + t * t * e[1]); if (k === n / 2) mark.push(far.at(-1)); }
      turns.push([mark[0], mark[1] ?? mark[0], far.at(-1)]);
    });
    return { way, far, turns: seat.map((k) => turns[k]) };
  };
  /**
   * The line getting heavy on its way, from `from` to `to`, and thin again in the same easy curve on both sides and both edges, over
   * `ease`: one filled shape, so that it is the line itself that swells and nothing lies on top of it with an end of its own.
   */
  const swell = ({ way, far }, from, to, ease, wide, thin = 2) => {
    const all = far.at(-1), start = Math.max(0, from - ease), end = Math.min(all, to + ease), n = Math.max(2, Math.ceil((end - start) / 1.5)), left = [], right = [];
    let i = 1;
    const at = (d) => { while (i > 1 && far[i - 1] > d) i--; while (i < far.length - 1 && far[i] < d) i++; const a = way[i - 1], b = way[i], k = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const f = (v) => +v.toFixed(2);
    for (let s = 0; s <= n; s++) {
      const d = start + (end - start) * s / n, [x, y] = at(d), [a, b] = at(Math.max(0, d - 2)), [c, e] = at(Math.min(all, d + 2)), size = Math.hypot(c - a, e - b) || 1;
      const k = Math.max(0, Math.min(1, (d - from) / ease + 1, (to - d) / ease + 1)), half = (thin + (wide - thin) * (1 - Math.cos(Math.PI * k)) / 2) / 2, nx = -(e - b) / size * half, ny = (c - a) / size * half;
      left.push(`${f(x + nx)} ${f(y + ny)}`); right.push(`${f(x - nx)} ${f(y - ny)}`);
    }
    return `M${left.join("L")}L${right.reverse().join("L")}Z`;
  };
  /** From where to where the line is heavy as it runs over points i and i + 1, and how much room it has to get there: the same on both sides. */
  const heft = ({ far, turns }, i, reach = 64) => {
    const from = turns[i][1], to = turns[i + 1][1];
    return [from, to, Math.max(20, Math.min(reach, from - (turns[i - 1]?.[0] ?? 0), (turns[i + 2]?.[2] ?? far.at(-1)) - to))];
  };
  /** Heavy where the line leaves its course and goes round something, along points i and i + 1; `deep` keeps it heavy down the sides too. */
  const pocket = (path, points, i, wide = 6, r = TURN, deep = false) => {
    const way = along(points, r);
    let [from, to, ease] = heft(way, i, deep ? 1e3 : undefined);
    if (deep && ease > 48) { from -= ease - 48; to += ease - 48; ease = 48; }
    put(path, "d", swell(way, from, to, ease, wide));
    return points;
  };
  /** A piece of line a component draws itself, heavy or dark, over the thin one. */
  const stroke = (host, name = "art", count = 1) => {
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.dataset.ui = name;
    svg.setAttribute("aria-hidden", "true");
    svg.append(...Array.from({ length: count }, () => doc.createElementNS("http://www.w3.org/2000/svg", "path")));
    host?.append(svg);
    return svg;
  };
  const put = (el, name, value) => { if (el.getAttribute(name) !== String(value)) el.setAttribute(name, value); };

  const theirs = (el) => [...el.children].filter((one) => !one.dataset.ui && !one.matches("script,style,template,link,[data-end],[data-start]") && one.getClientRects().length && !/fixed|absolute/.test(getComputedStyle(one).position));
  const isCard = (el) => el.localName === "ui-card";
  /** Says where the line crosses it. One that could not be built says nothing, and the line goes round it. */
  const joins = (el) => el._ready && !!el._rail;
  /** A card that holds nothing but pieces of the line lets it through. One of another set is a room of its own. */
  const through = (el) => { if (!isCard(el) || !joins(el) || el.hasAttribute("pressable")) return false; const all = theirs(el); return all.length > 0 && all.every(joins); };
  /** A wrapper of the app's own whose pieces stand side by side: their box for each row, if all rows are as wide. */
  const beside = (el) => {
    if (joins(el) || el.localName.includes("-") || !/^(div|section|form|li|ul|main|article)$/.test(el.localName)) return null;
    const all = theirs(el);
    if (all.length < 2 || all.length > 12 || !all.every(joins)) return null;
    const rows = [];
    for (const one of all) { const box = one.getBoundingClientRect(), row = rows.at(-1); if (row && Math.abs(row.top - box.top) < 2 && box.left > row.right - 2) { row.parts.push(one); row.right = box.right; row.bottom = Math.max(row.bottom, box.bottom); } else rows.push({ parts: [one], top: box.top, bottom: box.bottom, left: box.left, right: box.right }); }
    return rows[0].parts.length > 1 && rows.every((row) => Math.abs(row.left - rows[0].left) < 2 && Math.abs(row.right - rows[0].right) < 2) ? rows : null;
  };
  /** What stands in a column, from top to bottom; null where something else stands between. */
  const standing = (col) => theirs(col).flatMap((el) => {
    if (through(el)) { el.toggleAttribute("data-through", true); return standing(el); }
    if (isCard(el)) el.toggleAttribute("data-through", false);
    if (joins(el)) { const { top, bottom, left, right } = el.getBoundingClientRect(); return [{ parts: [el], top, bottom, left, right }]; }
    return beside(el) || [{ none: el }];
  });

  class Column {
    constructor(el) {
      this.el = el;
      if (globalThis.ResizeObserver) this.size = new ResizeObserver(() => this.soon());
      this.size?.observe(el);
      this.kids = new MutationObserver((list) => { if (list.some((one) => [...one.addedNodes, ...one.removedNodes].some((node) => node.nodeType === 1 && node.dataset?.ui !== "line"))) this.soon(); });
      this.kids.observe(el, { childList: true });
      this.seen = new WeakSet([el]);
      doc.fonts?.ready.then(() => this.soon());
    }
    soon() { this._next ||= requestAnimationFrame(() => { this._next = 0; this.draw(); }); }
    draw() {
      if (!this.el.isConnected || !this.el.getClientRects().length || through(this.el) || beside(this.el)) return; // Seen through: the column round it draws.
      if (this.el.closest("ui-letters,ui-long-list,ui-swipe-deck,ui-board,ui-leaderboard")) return this.clear(standing(this.el).filter((one) => !one.none)); // These have lines of their own.
      if (joins(this.el) && !isCard(this.el)) { const all = standing(this.el).filter((one) => !one.none); for (const one of all) this.sides(one, "", "", "", true); return this.clear(all); } // A piece of the line with rows in it, such as a list to sort.
      const room = isCard(this.el); // Lines round things in a card would be frames in a frame; what the line itself says stays.
      const runs = [[]];
      for (const one of standing(this.el)) {
        if (one.none) { runs.at(-1).after = one.none; runs.push([]); continue; }
        for (const part of one.parts) for (const el of [part, part.parentElement]) if (!this.seen.has(el)) { this.seen.add(el); this.size?.observe(el); if (el !== part) this.kids.observe(el, { childList: true }); }
        one.row = one.parts.every((el) => el.localName === "ui-row");
        const run = runs.at(-1), last = run.at(-1), near = last && one.top - last.bottom > -2 && one.top - last.bottom < 44 && Math.abs(last.left - one.left) < 3 && Math.abs(last.right - one.right) < 3;
        if (near && last.row && one.row && one.top - last.bottom < 21 && one.parts[0].parentElement === last.parts.at(-1).parentElement) { last.parts.push(...one.parts); last.bottom = one.bottom; continue; }
        if (!last || near && !room) run.push(one); else { run.after = one.parts[0]; runs.push([one]); }
      }
      for (const run of runs) if (run.length) this.run(run, room);
    }
    /** Draws one stretch. Inside a card the pieces stay apart. */
    run(all, inside) {
      const host = all[0].parts[0], o = host.getBoundingClientRect();
      // What only goes along with the line draws none by itself, and neither does a frame in a card.
      for (const one of all) one.room = one.parts[0]._room;
      if (all.every((one) => one.room === "soft") || inside && all[0].room) { for (const one of all) this.sides(one, "", "", "", true); this.clear(all); return; }
      const points = [], lone = all.length < 2;
      let side = lone && all[0].room ? "r" : "l", ring = null;
      const from = side;
      all.forEach((one, i) => {
        const x = [one.left - o.left, one.top - o.top], under = one.room && i && all[i - 1].parts.length === 1 && all[i - 1].parts[0]._lid, above = i && !under ? side : ""; // Under a lid a room needs no line of its own over it.
        let rail;
        if (under) rail = [];
        else if (one.row || one.room) rail = [[one.left - o.left + EDGE, x[1] + EDGE], [one.right - o.left - EDGE, x[1] + EDGE]];
        else rail = one.parts.flatMap((el, k) => {
          // Of several side by side only the outer ones have an end.
          const box = el.getBoundingClientRect(), many = one.parts.length - 1, way = many && lone && k === many ? "r" : side, end = !many || (lone ? k === 0 || k === many : i === 0 && k === (side === "r" ? many : 0));
          return el._rail(way, lone && !many, i === 0 && end, i === all.length - 1).map(([a, b, r]) => r === undefined ? [a + box.left - o.left, b + box.top - o.top] : [a + box.left - o.left, b + box.top - o.top, r]); });
        if (side === "r" && !under && rail[0][0] < rail.at(-1)[0]) rail.reverse();
        points.push(...rail);
        const was = side;
        if (!under) side = rail.at(-1)[0] > (one.left + one.right) / 2 - o.left ? "r" : "l";
        const last = i === all.length - 1;
        this.sides(one, above, one.room || !last ? side : "", one.room ? "" : was);
        if (!last) return;
        const end = this.button(all.after, one, side, o), low = one.bottom - o.top - EDGE, edge = (at) => (at === "r" ? one.right - o.left - EDGE : one.left - o.left + EDGE);
        if (one.room) {
          if (end && end.side === side) points.push([edge(side), end.y]);
          else {
            const over = side === "r" ? "l" : "r";
            points.push([edge(side), low], [edge(over), low]);
            if (end) points.push([edge(over), end.y]); else ring = [edge(over), low];
          }
        } else if (end && end.side === side) points.push([edge(side), end.y]);
        else if (!lone && !one.parts.at(-1)._ends) ring = rail.at(-1);
      });
      if (ring) { const over = points.at(-1), before = points.at(-2), long = Math.hypot(over[0] - before[0], over[1] - before[1]) || 1; points[points.length - 1] = [over[0] - (over[0] - before[0]) / long * 5, over[1] - (over[1] - before[1]) / long * 5]; }
      const svg = host._line ||= (() => { const art = stroke(null, "line"); art.append(doc.createElementNS("http://www.w3.org/2000/svg", "circle")); return art; })();
      if (svg.parentNode !== host) host.append(svg); // Last, so that the app finds its own children first; what is heavy lies over it by z-index.
      svg.style.display = "";
      const fresh = !svg._once;
      svg._once = true;
      put(svg.firstChild, "d", bend(points));
      const dot = svg.lastChild;
      dot.style.display = ring ? "" : "none";
      if (ring) { put(dot, "cx", n1(ring[0] + (ring[0] > o.width / 2 ? -1 : 1))); put(dot, "cy", n1(ring[1])); put(dot, "r", 5); }
      if (fresh && !calm.matches && svg.animate) { svg.firstChild.setAttribute("pathLength", 1); svg.firstChild.animate([{ strokeDasharray: "0 2" }, { strokeDasharray: "1 2" }], { duration: 700, easing: "cubic-bezier(.3,.1,.2,1)" }).onfinish = () => svg.firstChild.removeAttribute("pathLength"); }
      this.clear(all, host);
    }
    clear(all, host) { for (const one of all) for (const el of one.parts) if (el !== host && el._line) el._line.style.display = "none"; }
    /** Room for the line where it goes down beside what a piece holds: above its crossing and below it. */
    sides(one, above, below, was, apart) {
      one.parts.forEach((el, i) => {
        const first = i === 0 || one.row, last = i === one.parts.length - 1 || one.row, room = (way, at, end) => (way === at && end ? SIDE : 0);
        const set = (name, px) => { px += "px"; if (el.style.getPropertyValue(name) !== px) el.style.setProperty(name, px); };
        set("--etch-al", room(above, "l", first)); set("--etch-ar", room(above, "r", last)); set("--etch-bl", room(below, "l", first)); set("--etch-br", room(below, "r", last));
        if (!one.room) return;
        set("--etch-pad", one.room === "soft" && !apart ? 18 : 0);
        put(el, "data-down", below);
      });
    }
    /** The main button right under a stretch, if the line can run down into it. */
    button(el, one, side, o) {
      const all = !el ? [] : el.localName === "ui-button" || el.localName === "ui-action-bar" ? [el] : el.localName.includes("-") ? [] : [...el.querySelectorAll("ui-button,ui-action-bar")];
      for (const button of all) {
        const box = button.getBoundingClientRect();
        if (/quiet|plain|danger/.test(button.getAttribute("kind")) || box.top - one.bottom > 44 || box.top < one.bottom - 2) continue;
        for (const way of [side, side === "r" ? "l" : "r"]) if (way === "l" ? Math.abs(box.left - one.left) < 4 : Math.abs(box.right - one.right) < 4) return { side: way, y: box.top - o.top + 15 };
      }
      return null;
    }
  }
  /** Draws the line again around el: where it stands may have changed, or what it shows. now: in this frame, while it moves. */
  const lineUp = (el, now) => {
    let col = el.parentElement;
    while (col && (through(col) || beside(col))) col = col.parentElement;
    if (!col) return;
    col._etchLine ||= new Column(col);
    if (now) col._etchLine.draw(); else col._etchLine.soon();
  };
  /** Moves el._x (or another number) to a new place and draws on the way, so that the heavy piece and the thin line it leaves move as one. */
  /** Words the line has to cross on its way keep a little of the page round their letters, so that it goes behind them. */
  const behind = ["2px 0", "-2px 0", "0 2px", "0 -2px"].map((at, i) => `${i ? "" : "filter:"}drop-shadow(${at} 0 var(--etch-page,var(--ui-bg)))`).join(" ");
  const glide = (el, to, draw, time = 300, key = "_x") => {
    const from = el[key], runs = el._runs ||= {};
    cancelAnimationFrame(runs[key]);
    if (from === undefined || from === to || calm.matches || !el.isConnected) { el[key] = to; el.removeAttribute("data-moving"); return draw(false); }
    el.setAttribute("data-moving", "");
    const start = performance.now(), go = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / time));
      el[key] = from + (to - from) * (1 - (1 - k) ** 3);
      draw(true);
      if (k < 1) runs[key] = requestAnimationFrame(go); else el.removeAttribute("data-moving");
    };
    runs[key] = requestAnimationFrame(go);
  };
  /** Where you write, the line lies like a tray: an end that leads nowhere is turned up. */
  const tray = (el, y, side, lone, first) => {
    const w = el.offsetWidth, l = lone || first && side === "l", r = lone || first && side === "r";
    return [...(l ? [[EDGE, y - 13]] : []), [EDGE, y], [w - EDGE, y], ...(r ? [[w - EDGE, y - 13]] : [])];
  };
  /** The heavy line of a tray: it runs out while you write, and stays red while something is wrong. */
  const trayStyle = (box, busy, wrong) => `${box}{border-radius:0;box-shadow:none;background:none}${box}::after{content:"";position:absolute;z-index:1;left:10px;right:10px;bottom:-1.5px;height:5px;border-radius:26px/2.5px;background:var(--etch-ac);transform:scaleX(0);transform-origin:0 50%;transition:transform .3s var(--etch-ease)}${busy}::after{transform:none}${wrong}::after{transform:none;background:var(--ui-bad)}@media (prefers-reduced-motion:reduce){${box}::after{transition:none}}`;
  /* end line */
  /* component */

  // As a field: you write on the line, and what you have picked stands on it.
  style("etch-suggest", suggestStyle + `
ui-suggest [data-ui="tag"]{border-radius:22px;box-shadow:inset 0 0 0 4px var(--etch-ac);color:var(--etch-ac)}
ui-suggest>[data-ui="room"]{padding:7px max(18px,var(--etch-ar,0px)) 11px max(18px,var(--etch-al,0px))}
ui-suggest>[data-ui="label"]{position:relative;z-index:1;height:18px;margin:0 max(18px,var(--etch-ar,0px)) -23px max(18px,var(--etch-al,0px));padding-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:max(14px,calc(var(--ui-text)*.875));font-weight:500;line-height:18px}
ui-suggest>[data-ui="label"]:not(:empty)+[data-ui="room"]{padding-top:27px}
ui-suggest:not([multiple])>[data-ui="label"]:not(:empty)+[data-ui="room"]{padding:25px calc(max(18px,var(--etch-ar,0px)) - 8px) 7px calc(max(18px,var(--etch-al,0px)) - 8px)}
ui-suggest:not([multiple])>[data-ui="label"]:not(:empty)+[data-ui="room"]>[data-ui="hold"]{height:30px}
ui-suggest:not([multiple])>[data-ui="label"]:not(:empty)~input{height:56px;margin-top:-26px;padding-top:26px}
${trayStyle('ui-suggest [data-ui="box"]', 'ui-suggest:focus-within [data-ui="box"]', 'ui-suggest[error]:not([error=""]) [data-ui="box"]')}
ui-suggest>[data-ui="help"]{margin-inline:max(18px,var(--etch-bl,0px)) max(18px,var(--etch-br,0px))}
ui-suggest>[data-ui="list"]{padding:6px 0}
ui-suggest [data-ui="list"]>button{border-radius:0;padding-inline:20px}
ui-suggest [data-ui="list"]>button+button{box-shadow:0 -1.5px 0 var(--ui-line)}
ui-suggest [data-ui="list"]>button b{color:var(--etch-ac)}`);

  class Suggest extends SharedSuggest {
    _rail(side, lone, first) { return tray(this, this.room.offsetTop + this.room.offsetHeight - EDGE, side, lone, first); }
    draw(name) { super.draw(name); lineUp(this); }
  }
  define("ui-suggest", Suggest);
})();
