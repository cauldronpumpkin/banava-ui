/* Banava UI, Etch set. <ui-chart> 2.0.1. How to use it: spec/notes/chart.md */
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
  /* roll */
  /** Writes a figure. A new one is uncovered from its foot upwards; the old one is gone at once, so the two never overlap. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    el.style.display = "inline-block";
    el.animate([{ clipPath: up ? "inset(100% -10% -10% -10%)" : "inset(-10% -10% 100% -10%)" }, { clipPath: "inset(-10%)" }], { duration: 260, easing: EASE });
  };
  /* end roll */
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

  // The line is the chart: it goes up to each value, across and down again. Over the chosen one it is heavy, and the heavy
  // piece slides along the line to the next. type="line" lets it run as a curve instead.
  style("etch-chart", `
ui-chart{position:relative;display:block;color:var(--ui-ink);font:500 15px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-chart>[data-ui="head"]{display:grid;gap:3px;margin-bottom:12px;padding-inline:var(--etch-al,0px) var(--etch-ar,0px)}
ui-chart [data-ui="about"]{order:-1;display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:var(--ui-ink-2);font-size:var(--ui-text);line-height:1.25}
ui-chart [data-ui="about"] b{color:var(--ui-ink);font-weight:700}
ui-chart [data-ui="figure"]{display:flex;align-items:baseline;gap:7px;font:450 52px/1.15 ${big};letter-spacing:-.035em}
ui-chart [data-ui="unit"]{font:500 calc(var(--ui-text)*1.0625)/1 var(--ui-font);letter-spacing:0;color:var(--ui-ink-2)}
ui-chart>[data-ui="plot"]{position:relative;z-index:1;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:var(--ui-chart-height,148px);isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="bar"]{all:unset;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"]::after{content:attr(data-text);position:absolute;bottom:calc(var(--_tall)*(100% - var(--_head)) + 9px);left:-6px;right:-6px;text-align:center;color:var(--ui-ink);font:450 16px/1 ${big};letter-spacing:-.02em;transition:--_tall .42s cubic-bezier(.33,1,.68,1)}
ui-chart[data-few] [data-ui="bar"][aria-pressed="true"]::after{color:var(--etch-ac)}
ui-chart [data-ui="bar"]:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-2px;border-radius:12px}
ui-chart [data-ui="goal"]{position:absolute;left:0;right:0;bottom:calc(1px + var(--_goal)*(100% - var(--_head) - 1px));height:0;border-top:2px dashed var(--ui-ink-3);pointer-events:none;z-index:-1}
ui-chart>[data-ui="labels"]{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);margin-top:7px;text-align:center;font-size:15px;line-height:18px;color:var(--ui-ink-2)}
ui-chart>[data-ui="labels"]>[data-on]{color:var(--etch-ac);font-weight:700}
ui-chart>[data-ui="plot"]>svg[data-ui="art"]{position:absolute;z-index:1;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
ui-chart svg[data-ui="art"] path{fill:none;stroke:var(--ui-ink);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
ui-chart svg[data-ui="art"] path[data-part="heavy"]{fill:var(--etch-ac);stroke:none}
ui-chart svg[data-ui="art"] path[data-part="air"]{stroke:var(--etch-page,var(--ui-bg));stroke-width:20;stroke-linecap:butt}
ui-chart:not([goal]) svg[data-ui="art"] path[data-part="air"]{display:none}
ui-chart[goal][data-few]:not([type="line"]) [data-ui="bar"]::after{z-index:1;text-shadow:${Array(6).fill("0 0 3px var(--etch-page,var(--ui-bg))").join(",")}}
ui-chart [data-ui="dot"]{position:absolute;z-index:2;left:var(--_l);top:var(--_t);bottom:0;width:0;pointer-events:none;transition:--_l .3s var(--etch-ease),--_t .3s var(--etch-ease)}
ui-chart [data-ui="dot"]::before{content:"";position:absolute;left:-1px;top:12px;bottom:0;width:2px;border-radius:1px;background:var(--etch-ac)}
ui-chart [data-ui="dot"]::after{content:"";position:absolute;left:-13px;top:-13px;width:26px;height:26px;box-sizing:border-box;border-radius:50%;background:var(--etch-page,var(--ui-bg));border:6px solid var(--etch-ac)}
ui-chart:not([type="line"]) [data-ui="dot"]{display:none}
${manyChartStyle}
ui-chart>[data-ui="many"]{--_tip:5px;--_floor:0 solid transparent;--_air:20%;--_lit:var(--ui-fill)}
ui-chart [data-ui="many-plot"]{margin-bottom:6px;padding-inline:2px}
ui-chart [data-ui="column"]::before{inset-inline:max(2px,calc(50% - 32px))}
ui-chart [data-ui="many-plot"]>svg>path:not([data-part="under"]){stroke-width:4}
ui-chart [data-ui="many"] [data-on]{color:var(--etch-ac)}
ui-chart [data-ui="series"]{padding-inline:var(--etch-bl,0px) var(--etch-br,0px)}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="bar"]::after,ui-chart [data-ui="dot"]{transition:none!important}}`);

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
      this.art = stroke(null, "art", 3);
      this.art.children[0].dataset.part = "air";
      this.art.children[2].dataset.part = "heavy";
      this.dot = this.part("span", "dot", { "aria-hidden": "true" });
      this.foot = this.part("div", "labels", { "aria-hidden": "true" });
      this.append(head, this.plot, this.foot);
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
    /** Where the line runs, in the plot's own pixels: up to each value and across, or a curve through the middle of each step. */
    way() {
      const w = this.plot.offsetWidth, h = this.plot.offsetHeight, n = this._now.length, floor = h - EDGE, curve = this.type === "line", high = floor - (curve ? 13 : 24);
      const y = (i) => floor - high * this._now[i], x = (i) => Math.min(w - EDGE, Math.max(EDGE, i * w / n));
      if (!curve) return [[EDGE, floor], ...this._now.flatMap((_, i) => [[x(i), y(i)], [x(i + 1), y(i)]]), [w - EDGE, floor]];
      const all = this._now.map((_, i) => [(i + .5) * w / n, y(i)]), slope = all.map(([, v], i) => { const a = v - all[i - 1]?.[1], b = all[i + 1]?.[1] - v; return i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0; }), points = [[EDGE, all[0][1]]];
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12, u = 1 - t; points.push([all[i][0] + w / n * t, u * u * (1 + 2 * t) * all[i][1] + t * u * u * slope[i] + t * t * (3 - 2 * t) * all[i + 1][1] - t * t * u * slope[i + 1]]); }
      return [...points, all[n - 1], [w - EDGE, all[n - 1][1]]];
    }
    /** As the last one the line just comes down to its floor. */
    get _ends() { return true; }
    _rail() {
      if (this.hasAttribute("data-several")) { const plot = this._many.querySelector('[data-ui="many-plot"]') || this._many, y = plot.getBoundingClientRect().bottom - this.getBoundingClientRect().top + 3; return [[EDGE, y], [this.offsetWidth - EDGE, y]]; }
      if (!this._now?.length) return [[EDGE, EDGE], [this.offsetWidth - EDGE, EDGE]];
      const points = this.way(), top = this.plot.offsetTop, [air, dark, heavy] = this.art.children, curve = this.type === "line";
      const thin = this.plot.offsetWidth / this._now.length;
      put(dark, "d", bend(points));
      const half = thin / 2;
      // Room round the line, so that a goal stops short of it and the two never run into each other; not at the ends, where it goes on.
      put(air, "d", curve ? bend(points.slice(1, -1)) : bend([[half, points[1][1]], ...points.slice(2, -2), [this.plot.offsetWidth - half, points.at(-2)[1]]]));
      dark.style.strokeWidth = thin < 22 ? 3 : "";
      const wide = Math.min(9, Math.max(5, thin * .32));
      heavy.style.display = curve ? "none" : "";
      if (!curve) {
        const line = along(points), low = Math.floor(this._x || 0), far = (this._x || 0) - low, a = heft(line, 1 + 2 * low), b = far ? heft(line, 3 + 2 * low) : a;
        put(heavy, "d", swell(line, ...a.map((v, i) => v + (b[i] - v) * far), wide, thin < 22 ? 3 : 4));
      }
      return points.map(([x, y]) => [x, y + top]);
    }
    draw(name) {
      if (drawMany(this)) return lineUp(this);
      const values = this.values;
      const labels = list(this.getAttribute("labels"));
      const names = this.hasAttribute("names") ? list(this.getAttribute("names")) : labels;
      const goal = this.num("goal", 0);
      const word = this.getAttribute("unit") || "", tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word;
      const top = this.num("max", Math.max(goal, ...values, 0) * 1.04) || 1;
      const at = this.selected;
      // A curve of values that are all far from zero, such as a weight, starts a little under the lowest of them.
      const low = Math.min(...values, goal || Infinity), foot = this.type === "line" && low > top * .6 ? low - (top - low) * .5 : 0, part = (value) => Math.min(1, Math.max(0, (value - foot) / (top - foot)));
      let bars = this.bars();
      const fresh = bars.length !== values.length;
      if (fresh) {
        bars = values.map((_, i) => { const bar = this.part("button", "bar"); bar.style.setProperty("--_i", i); return bar; });
        this.plot.replaceChildren(...bars, this.goalLine, this.art, this.dot);
        if (!calm.matches) bars.forEach((bar) => getComputedStyle(bar, "::after").bottom); // The line starts flat, then rises.
      }
      // Up to eight bars carry their own figures, if those are short.
      const words = values.map((value) => value.toLocaleString() + tight), few = values.length <= 8 && words.every((text) => text.length <= 5);
      this.toggleAttribute("data-few", few);
      this.plot.style.setProperty("--_head", few && this.type !== "line" ? "24px" : "0px");
      bars.forEach((bar, i) => {
        bar.style.setProperty("--_tall", Math.max(0, values[i] / top));
        bar.dataset.text = words[i];
        bar.toggleAttribute("data-met", goal > 0 && values[i] >= goal);
        bar.setAttribute("aria-pressed", i === at);
        bar.setAttribute("aria-label", `${names[i] || i + 1}, ${values[i].toLocaleString()}${tight} ${unit}`.trim());
      });
      if (values.length) {
        const to = values.map(part), from = fresh || !this._now ? to.map(() => 0) : this._now, n = values.length, h = this.plot.offsetHeight || 148;
        this.dot.style.setProperty("--_l", `${(at + .5) / n * 100}%`);
        this.dot.style.setProperty("--_t", `${h - EDGE - (h - EDGE - 13) * to[at]}px`);
        this._now = calm.matches ? to : from;
        if (fresh) this._x = undefined;
        if (from.some((v, i) => v !== to[i])) { this._grown = 0; glide(this, 1, (now) => { this._now = to.map((v, i) => from[i] + (v - from[i]) * this._grown); lineUp(this, now); }, 420, "_grown"); }
        glide(this, at, (now) => lineUp(this, now), 340);
      }
      this.goalLine.hidden = !goal;
      this.goalLine.style.setProperty("--_goal", part(goal));
      this.foot.replaceChildren(...values.map((_, i) => { const el = doc.createElement("span"); el.textContent = labels[i] || ""; el.toggleAttribute("data-on", i === at); return el; }));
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
