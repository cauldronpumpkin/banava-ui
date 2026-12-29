/* Banava UI, Etch set. <ui-week> 1.0.1. How to use it: spec/notes/week.md */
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
  /* icons: left right */
  // Etch's icons: one fine, even line, open where a shape doesn't need closing. weight makes the line of
  // a chosen one heavier.
  const ICONS = {
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.8) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight) => name ? el.style.setProperty("--_icon", icon(name, weight)) : el.style.removeProperty("--_icon");
  /* end icons */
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
  const look = {
    ac: "var(--etch-ac)", pick: "var(--ui-accent)", onPick: "var(--ui-on-accent)", edge: "var(--ui-ink-3)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "color-mix(in srgb,var(--ui-ink) 7%,var(--ui-bg))", well: "var(--ui-raised)", page: "var(--ui-bg)", mid: "var(--ui-ink-3)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--etch-ease)", time: ".26s", round: "14px", small: "10px", strong: 650, plain: 400,
    title: (px) => `font:450 ${px}px/1.2 ${big};letter-spacing:-.01em`,
    figure: (px) => `font:400 ${px}px/1 ${big};letter-spacing:-.03em;font-variant-numeric:lining-nums`,
    focus: "outline:3px solid var(--etch-ac);outline-offset:2px",
    /** Something to tap that can be chosen: a fine outline that turns heavy. */
    key: (s, on) => `${s}{border-radius:14px;box-shadow:inset 0 0 0 1.5px var(--ui-ink-3);color:var(--ui-ink)}${s}:active{background:var(--ui-fill)}${s}${on}{box-shadow:inset 0 0 0 2.5px var(--etch-ac);color:var(--etch-ac);font-weight:650}${s}:focus-visible{outline:3px solid var(--etch-ac);outline-offset:2px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:26px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:600}${s}:active{box-shadow:inset 0 0 0 60px color-mix(in srgb,currentColor 16%,transparent)}${s}:focus-visible{outline:3px solid var(--etch-ac);outline-offset:3px}`,
    /** A small control beside other things: ringed. */
    knob: (s) => `${s}{border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ui-ink-3);color:var(--ui-ink)}${s}:active{box-shadow:inset 0 0 0 2.5px var(--etch-ac);color:var(--etch-ac)}${s}:focus-visible{outline:3px solid var(--etch-ac);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:50%;color:var(--ui-ink)}${s}:active{box-shadow:inset 0 0 0 2.5px var(--etch-ac);color:var(--etch-ac)}${s}:focus-visible{outline:3px solid var(--etch-ac);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:14px;box-shadow:inset 0 0 0 1.5px var(--ui-ink-3)}${busy}{box-shadow:inset 0 0 0 2.5px var(--etch-ac)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-top:1px solid var(--ui-ink-3)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:1.5px solid var(--ui-ink-3);border-radius:14px;background:var(--ui-raised);color:var(--ui-ink)}`,
    /** Something new comes in: it is uncovered from its top edge. */
    arrive: (el, time = 260, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ clipPath: "inset(-4px -4px 100% -4px)" }, { clipPath: "inset(-4px)" }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 9, thick: 20,
  };
  /* end look */
  /* week */
  // Seven days in a row, with the week before and after a swipe away.
  const weekStyle = `
ui-week{position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
ui-week>[data-ui="head"]{display:flex;align-items:center;gap:8px;margin-bottom:8px}
ui-week [data-ui="name"]{flex:1;min-width:0;${look.title(20)}}
ui-week [data-ui="turn"]{all:unset;position:relative;box-sizing:border-box;flex:none;display:grid;place-items:center;width:44px;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-week [data-ui="turn"]::before{content:"";width:21px;height:21px;${SIGN}}
${look.knob('ui-week [data-ui="turn"]')}
ui-week [data-ui="turn"]:disabled{opacity:.42;pointer-events:none}
ui-week>[data-ui="days"]{position:relative;z-index:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
ui-week [data-ui="days"]>button{all:unset;position:relative;z-index:1;box-sizing:border-box;display:grid;grid-template-rows:auto auto 7px;justify-items:center;align-content:center;gap:6px;min-width:0;height:72px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-week button>small{font-size:14px;font-weight:500}
ui-week button>b{font-size:19px;font-weight:600}
ui-week button[aria-current="date"]>b{text-decoration:underline 2.5px;text-underline-offset:5px}
ui-week button>i{width:7px;height:7px;border-radius:50%}
ui-week button[data-mark]>i{background:currentColor}
ui-week [data-ui="days"]>button:disabled{opacity:.4;pointer-events:none}
ui-week>[data-ui="days"]>[data-ui="patch"]{display:none}
@media (prefers-reduced-motion:reduce){ui-week *,ui-week *::after{transition:none!important}}`;

  class SharedWeek extends UI {
    static observedAttributes = ["value", "marks", "min", "max", "label"];
    get marks() { return (this.getAttribute("marks") || "").split(",").map((day) => day.trim()).filter(Boolean); }
    set marks(days) { this.setAttribute("marks", [].concat(days).join(",")); }
    build() {
      this.setAttribute("role", "group");
      const head = this.part("div", "head");
      this.name = this.part("span", "name", { "aria-live": "polite" });
      [this.before, this.after] = ["left", "right"].map((sign, i) => {
        const turn = this.part("button", "turn", { "aria-label": i ? "Week after" : "Week before" });
        setIcon(turn, sign);
        turn.addEventListener("click", () => this.turn(i ? 1 : -1));
        return turn;
      });
      head.append(this.name, this.before, this.after);
      this.days = this.part("div", "days");
      this.patch = this.part("span", "patch", { "aria-hidden": "true" });
      this.append(head, this.days);
      this.days.addEventListener("click", (e) => { const day = e.target.closest("button"); if (day) this.pick(day.dataset.day); });
      this.days.addEventListener("keydown", (e) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key], on = e.target.dataset?.day;
        if (!by || !on) return;
        e.preventDefault();
        const to = dayPlus(on, by);
        if (!this.allowed(to)) return;
        this.pick(to);
        this.days.querySelector(`[data-day="${to}"]`)?.focus();
      });
      let from = null;
      this.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; });
      this.addEventListener("pointerup", (e) => {
        if (!from) return;
        const x = e.clientX - from.x, y = e.clientY - from.y;
        from = null;
        if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y) * 1.5) return;
        const eat = (c) => c.stopImmediatePropagation();
        this.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => this.removeEventListener("click", eat, true), 60);
        if (!(x < 0 ? this.after : this.before).disabled) this.turn(x < 0 ? 1 : -1);
      });
    }
    allowed(day) { return !(this.min && day < this.min.slice(0, 10)) && !(this.max && day > this.max.slice(0, 10)); }
    pick(day) {
      if (day === this.value) return;
      this.value = day;
      this.tell("change", { value: day });
    }
    /** The first day of the week in view. */
    get week() { return this._week || this.start(this.value || dayText(new Date())); }
    set week(day) { this._week = this.start(day); if (this._ready) this.draw(); }
    start(day) { const d = dayFrom(day) || new Date(); d.setDate(d.getDate() - (d.getDay() - weekStart() + 7) % 7); return dayText(d); }
    turn(by) {
      this.week = dayPlus(this.week, by * 7);
      this.tell("week", { from: this.week, to: dayPlus(this.week, 6) });
    }
    draw(name) {
      if (name === "value" && dayFrom(this.value)) this._week = this.start(this.value);
      const first = this._week = this.week, today = dayText(new Date()), marks = this.marks, value = this.value.slice(0, 10);
      const all = Array.from({ length: 7 }, (_, i) => dayPlus(first, i)), at = all.indexOf(value), last = all[6];
      const months = first.slice(0, 7) === last.slice(0, 7);
      this.name.textContent = months ? dayName(first, { month: "long", year: "numeric" }) : `${dayName(first, { month: "short" })} to ${dayName(last, { month: "short", year: "numeric" })}`;
      this.setAttribute("aria-label", this.label || "Week");
      const focus = this.days.contains(doc.activeElement) ? doc.activeElement.dataset.day : "", moved = this._shown && this._shown !== first ? (first > this._shown ? 1 : -1) : 0;
      if (this.days.childElementCount !== 8) this.days.replaceChildren(this.patch, ...all.map(() => { const day = doc.createElement("button"); day.type = "button"; day.append(...["small", "b", "i"].map((tag) => doc.createElement(tag))); return day; }));
      [...this.days.children].slice(1).forEach((day, i) => {
        const iso = all[i], [letter, number] = day.children;
        day.dataset.day = iso;
        letter.textContent = dayName(iso, { weekday: "narrow" });
        number.textContent = dayFrom(iso).getDate();
        day.style.setProperty("--_i", i);
        day.setAttribute("aria-label", `${dayName(iso, { weekday: "long", day: "numeric", month: "long" })}${marks.includes(iso) ? ", marked" : ""}`);
        day.setAttribute("aria-pressed", i === at);
        day.toggleAttribute("data-mark", marks.includes(iso));
        if (iso === today) day.setAttribute("aria-current", "date"); else day.removeAttribute("aria-current");
        day.disabled = !this.allowed(iso);
        day.tabIndex = i === Math.max(0, at) ? 0 : -1;
      });
      if (focus) this.days.querySelector(`[data-day="${focus}"]`)?.focus();
      const was = this._at;
      this._at = at;
      this.patch.hidden = at < 0;
      if (at >= 0) {
        if (!(was >= 0) || moved) { this.patch.style.transition = "none"; this.patch.style.setProperty("--_at", at); this.patch.getBoundingClientRect(); this.patch.style.transition = ""; }
        else this.patch.style.setProperty("--_at", at);
      }
      this.before.disabled = !this.allowed(dayPlus(first, -1));
      this.after.disabled = !this.allowed(dayPlus(first, 7));
      this._shown = first;
      if (moved && !calm.matches && this.days.animate) this.days.animate([{ transform: `translateX(${moved * 36}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 280, easing: "cubic-bezier(.22,.8,.2,1)" });
    }
  }
  reflect(SharedWeek, ["label", "value", "min", "max"]);
  /* end week */
  /* component */

  style("etch-week", weekStyle + `
ui-week>[data-ui="days"]{gap:0;padding:4px 0;border:solid var(--ui-ink-3);border-width:1px 0}
ui-week button>b{font:450 22px/1 ${big};font-variant-numeric:lining-nums}
ui-week button>small{color:var(--ui-ink-2);font-weight:400}
ui-week [data-ui="days"]>button{border-radius:14px}
ui-week button[aria-pressed="true"]>*{color:var(--etch-ac);font-weight:700}
ui-week [data-ui="days"]>button:active{background:var(--ui-fill)}
ui-week>[data-ui="days"]>[data-ui="patch"]:not([hidden]){display:block;position:absolute;top:4px;bottom:4px;left:0;width:calc(100%/7);border-radius:14px;box-shadow:inset 0 0 0 2.5px var(--etch-ac);transform:translateX(calc(var(--_at)*100%));transition:transform .28s var(--etch-ease)}
ui-week button[data-mark]>i{background:var(--etch-ac)}
ui-week [data-ui="days"]>button:focus-visible{outline:3px solid var(--etch-ac);outline-offset:-1px}`);

  class Week extends SharedWeek {}
  define("ui-week", Week);
})();
