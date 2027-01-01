/* Banava UI, Etch set. <ui-letters> 2.0.1. How to use it: spec/notes/letters.md */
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
  /* letters */
  // An A to Z edge beside a long list: slide a finger along it and the list jumps there.
  const lettersStyle = `
ui-letters{position:relative;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr) 34px;height:var(--ui-letters-height,440px);overflow:hidden;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font)}
${look.group("ui-letters")}
ui-letters>:not([data-ui]){grid-area:1/1;height:100%;box-sizing:border-box;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 4px 10px 18px}
ui-letters [data-ui="head"]{position:sticky;z-index:2;top:0;margin:0 -4px 0 -18px;padding:9px 18px 7px;background:var(--ui-surface);color:${look.ac};font-size:16px;font-weight:${look.strong}}
ui-letters>[data-ui="edge"]{${HIT};grid-area:1/2;z-index:3;display:flex;flex-direction:column;justify-content:center;align-items:center;touch-action:none;${STILL};padding:8px 0;font-size:14px;line-height:1}
ui-letters>[data-ui="edge"]:focus-visible{${look.focus};outline-offset:-4px;border-radius:12px}
ui-letters [data-ui="edge"]>span{display:grid;place-items:center;flex:0 1 26px;width:26px;min-height:0;border-radius:9px;transition:background .2s,color .2s}
ui-letters [data-ui="edge"]>[data-on]{background:${look.pick};color:${look.onPick}}
ui-letters>[data-ui="big"]{position:absolute;z-index:4;right:46px;top:0;display:grid;place-items:center;width:64px;height:64px;margin-top:-32px;border-radius:${look.round};background:${look.pick};color:${look.onPick};${look.figure(34)};letter-spacing:0;opacity:0;scale:.6;transition:opacity .15s,scale .3s ${look.ease};pointer-events:none}
ui-letters[data-hold]>[data-ui="big"]{opacity:1;scale:1}
@media (prefers-reduced-motion:reduce){ui-letters *{transition:none!important}}`;

  class SharedLetters extends UI {
    static observedAttributes = ["label"];
    get list() { return own(this)[0]; }
    build() {
      this.edge = h("div", "edge", { role: "slider", tabindex: 0, "aria-label": "Letter", "aria-orientation": "vertical" }); this.big = h("span", "big", { "aria-hidden": "true" });
      this.append(this.edge, this.big);
      const at = (e) => { const all = [...this.edge.children], i = all.findIndex((s) => e.clientY < s.getBoundingClientRect().bottom); if (!all.length) return; this.go(i < 0 ? all.length - 1 : i); this.big.style.top = `${clamp(e.clientY - this.getBoundingClientRect().top, 36, this.clientHeight - 36)}px`; };
      this.edge.addEventListener("pointerdown", (e) => { this.flag("data-hold", true); at(e); });
      drag(this.edge, { move: at, up: () => this.flag("data-hold", false), slack: 0 });
      this.edge.addEventListener("pointerup", () => this.flag("data-hold", false));
      this.edge.addEventListener("keydown", (e) => { const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); this.go(clamp((this._at || 0) + by, 0, this.edge.childElementCount - 1)); } });
      this.wire();
      // Nothing can be measured while the page is on another tab.
      new ResizeObserver(() => { if (this.clientHeight) { this._at = -1; this.see(); } }).observe(this);
      watch(this);
    }
    wire() { const list = this.list; if (!list || list === this._wired) return; this._wired = list; list.addEventListener("scroll", () => this.see(), { passive: true }); }
    word(el) { return (el.dataset.letter || el.getAttribute("label") || el.textContent).trim(); }
    get heads() { return [...this.list.querySelectorAll(':scope>[data-ui="head"]')]; }
    go(i) { const head = this.heads[i]; if (!head || i === this._at && this.hasAttribute("data-hold") && this._went === i) return; this._went = i; this.list.scrollTop = head.nextElementSibling.offsetTop - this.list.offsetTop - head.offsetHeight; this.see(i); }
    see(force) {
      if (!this.list?.clientHeight) return;
      const heads = this.heads, top = this.list.scrollTop + 2, i = force ?? Math.max(0, heads.findLastIndex((el) => el.nextElementSibling.offsetTop - this.list.offsetTop - el.offsetHeight <= top));
      if (i === this._at) return;
      this._at = i;
      [...this.edge.children].forEach((s, k) => s.toggleAttribute("data-on", k === i));
      this.big.textContent = heads[i]?.textContent || ""; this.edge.setAttribute("aria-valuetext", this.big.textContent); this.edge.setAttribute("aria-valuenow", i);
    }
    draw() {
      const list = this.list; if (!list) return;
      this.wire();
      list.setAttribute("aria-label", this.label || "List");
      list.querySelectorAll(':scope>[data-ui="head"]').forEach((el) => el.remove());
      const letter = (el) => { const c = this.word(el).normalize("NFD")[0]?.toUpperCase() || "#"; return /[A-Z\u0370-\uffff]/.test(c) ? c : "#"; };
      const all = [...list.children], sorted = [...all].sort((a, b) => { const x = letter(a), y = letter(b); return x === y ? this.word(a).localeCompare(this.word(b)) : x === "#" ? 1 : y === "#" ? -1 : x.localeCompare(y); });
      if (all.some((el, i) => el !== sorted[i])) list.append(...sorted);
      let was = ""; const names = [];
      sorted.forEach((el) => { const c = letter(el); if (c !== was) { was = c; names.push(c); el.before(h("div", "head", { role: "heading", "aria-level": 3 }, c)); } });
      this.edge.replaceChildren(...names.map((c) => h("span", "", {}, c)));
      this._at = -1; this.see();
    }
  }
  reflect(SharedLetters, ["label"]);
  /* end letters */
  /* component */

  // The list with its letters on the edge; the one you are at is solid.
  style("etch-letters", lettersStyle + `
ui-letters{border:solid var(--ui-ink-3);border-width:2px 0;border-radius:0;box-shadow:none}
ui-letters>:not([data-ui]){padding-left:0}
ui-letters [data-ui="head"]{margin-left:0;padding-left:0;background:var(--ui-bg);font:450 21px/1.2 ${big}}
ui-letters [data-ui="edge"]>[data-on]{border-radius:50%;flex:0 0 22px;width:22px}
ui-letters>[data-ui="big"]{border-radius:50%}`);

  define("ui-letters", SharedLetters);
})();
