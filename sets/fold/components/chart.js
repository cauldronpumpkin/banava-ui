/* Banava UI, Fold set. <ui-chart> 1.3.1. How to use it: spec/notes/chart.md */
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
  // Fold's own motion, and its paper: a sheet with one corner folded over, showing its other side.
  style("fold", `
:where(:root){--fold-spring:cubic-bezier(.3,1.5,.5,1);--fold-land:cubic-bezier(.3,.6,.3,1);--fold-out:cubic-bezier(.2,.85,.25,1)}
@supports (transition-timing-function:linear(0,1)){:where(:root){--fold-spring:linear(0,.21 7%,.53 16%,.83 26%,1.01 36%,1.07 45%,1.065 53%,1.02 65%,.99 76%,.988 84%,1);--fold-land:linear(0,.17 6%,.31 13%,.42 21%,.5 29%,.58 37%,.7 46%,.85 55%,1 64%,.968 71%,.958 77%,.97 84%,1 93%,1)}}
@property --_f{syntax:"<length>";inherits:true;initial-value:0px}
@property --_q{syntax:"<number>";inherits:true;initial-value:0}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_h{syntax:"<length-percentage>";inherits:true;initial-value:0px}
@keyframes fold-over{0%{transform:perspective(6em) rotateX(0deg) rotateY(0deg)}50%{transform:perspective(6em) rotateX(-180deg) rotateY(0deg)}100%{transform:perspective(6em) rotateX(-180deg) rotateY(-180deg)}}
@keyframes fold-breathe{50%{opacity:.3}}`);
  const curve = (name) => getComputedStyle(root).getPropertyValue(`--fold-${name}`).trim() || "ease-out";
  /** Backgrounds for a sheet in one colour whose top right corner, --_f big, is folded over to show the other. */
  const paper = (front, back) => `linear-gradient(to top right,${back},color-mix(in srgb,${back} 78%,#000) calc(50% - .5px),transparent calc(50% + .5px)) 100% 0/var(--_f) var(--_f) no-repeat,linear-gradient(225deg,transparent calc(var(--_f)*.7071 - .5px),${front} calc(var(--_f)*.7071 + .5px))`;
  /** Large type and figures: the theme's display font if it has one. */
  const big = "var(--ui-display,var(--ui-font))";
  /** Remembers where a press lands, from -1 to 1 each way, so the sheet can dip there. */
  const dips = (el) => el.addEventListener("pointerdown", (e) => {
    const box = el.getBoundingClientRect();
    el.style.setProperty("--_px", ((e.clientX - box.left) / box.width * 2 - 1).toFixed(2));
    el.style.setProperty("--_py", ((e.clientY - box.top) / box.height * 2 - 1).toFixed(2));
  });
  /** Turns something over in place, onto the look it has now. */
  const flip = (el, axis = "X", from = -100, time = 440) => {
    if (calm.matches || !el.animate) return;
    el.animate([{ transform: `perspective(520px) rotate${axis}(${from}deg)` }, { transform: `perspective(520px) rotate${axis}(0deg)` }], { duration: time, easing: curve("spring") });
  };
  /** How far, in degrees, a leaf of this size has to lean back to look that much shorter. */
  const lean = (size, less, far = 1200) => {
    let low = 0, high = 90;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2, a = mid * Math.PI / 180;
      if (size * Math.cos(a) * far / (far + size * Math.sin(a)) > size - less) low = mid; else high = mid;
    }
    return low;
  };
  /* end motion */
  /* roll */
  // Figures change like the boards in old stations: the old one tips away, the new one falls into place.
  style("fold-roll", `[data-fold-was]:not(#_){position:relative;display:inline-block}[data-fold-was]:not(#_)>span{display:inline-block}[data-fold-was]:not(#_)::before{content:attr(data-fold-was);position:absolute;inset:0;text-align:center;opacity:0}`);
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.replaceChildren(...[...text].map((char, i) => {
      const old = was[was.length - text.length + i];
      const cell = doc.createElement("span");
      cell.textContent = char;
      if (!was || old === char || calm.matches || !cell.animate) return cell;
      const leaf = doc.createElement("span");
      leaf.textContent = char;
      cell.replaceChildren(leaf);
      cell.dataset.foldWas = old ?? "";
      const at = (deg) => `perspective(4em) rotateX(${up ? deg : -deg}deg)`;
      cell.animate([{ transform: at(0), opacity: 1 }, { transform: at(92), opacity: 1 }], { duration: 110, delay: i * 28, fill: "backwards", easing: "ease-in", pseudoElement: "::before" });
      leaf.animate([{ transform: at(-92), opacity: 0 }, { opacity: 1, offset: .02 }, { transform: at(0), opacity: 1 }], { duration: 400, delay: 105 + i * 28, fill: "backwards", easing: curve("spring") });
      return cell;
    }));
  };
  /* end roll */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--ui-ink)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "color-mix(in srgb,var(--ui-ink) 42%,transparent)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "color-mix(in srgb,var(--ui-ink) 9%,var(--ui-bg))", well: "var(--ui-surface)", page: "var(--ui-surface)", mid: "color-mix(in srgb,var(--ui-ink) 46%,var(--ui-surface))", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--fold-out)", time: ".4s", round: "3px", small: "3px", strong: 700, plain: 500,
    title: (px) => `font:700 ${px}px/1.2 ${big};letter-spacing:-.01em`,
    figure: (px) => `font:750 ${px}px/1 ${big};letter-spacing:-.02em`,
    focus: "outline:3px solid var(--ui-ink);outline-offset:3px",
    /** Something to tap that can be chosen: a flap of paper; chosen, it is dark and its corner turns up. */
    key: (s, on) => `${s}{--_f:0px;--_face:var(--ui-surface);border-radius:3px;background:${paper("var(--_face)", "var(--ui-accent)")};box-shadow:inset 0 0 0 1.5px var(--ui-line);color:var(--ui-ink);transition:--_f .45s var(--fold-spring),transform .5s var(--fold-spring)}${s}${on}{--_f:13px;--_face:var(--ui-primary);box-shadow:none;color:var(--ui-on-primary);font-weight:700}${s}:active{transform:perspective(420px) rotateX(-9deg) scale(.985);transition-duration:.1s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{--_f:12px;border-radius:3px;background:${paper("var(--ui-primary)", "var(--ui-accent)")};color:var(--ui-on-primary);font-weight:650;transition:--_f .45s var(--fold-spring),transform .5s var(--fold-spring)}${s}:active{--_f:22px;transform:perspective(420px) rotateX(-9deg) scale(.985);transition-duration:.12s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:3px}`,
    /** A small control beside other things: a piece of paper in shade. */
    knob: (s) => `${s}{border-radius:3px;background:linear-gradient(90deg,color-mix(in srgb,var(--ui-ink) 16%,var(--ui-surface)),color-mix(in srgb,var(--ui-ink) 6%,var(--ui-surface)));color:var(--ui-ink);transition:transform .42s var(--fold-spring)}${s}:active{transform:perspective(220px) rotateY(26deg);transition-duration:.09s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:3px;color:inherit;transition:transform .42s var(--fold-spring)}${s}:active{transform:perspective(220px) rotateY(34deg);transition-duration:.09s}${s}:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:3px;background:var(--ui-surface);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 42%,transparent)}${busy}{box-shadow:inset 0 0 0 2.5px var(--ui-ink)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}`,
    /** A surface of its own on the page: a sheet on a pile. */
    group: (s) => `${s}{border-radius:3px;background:var(--ui-surface);box-shadow:0 1px 1.5px rgb(var(--ui-shade)/.2),0 6px 0 -3.5px color-mix(in srgb,var(--ui-surface) 80%,rgb(var(--ui-shade))),0 7px 2px -3.5px rgb(var(--ui-shade)/.3)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:3px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:0 0 0 1px var(--ui-line),0 10px 22px -8px rgb(var(--ui-shade)/.45)}`,
    /** Something new comes in: it folds down from its top edge. */
    arrive: (el, time = 460, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "perspective(700px) rotateX(-86deg)", transformOrigin: "50% 0" }, { transform: "perspective(700px) rotateX(0deg)", transformOrigin: "50% 0" }], { duration: time, delay, easing: curve("spring"), fill: "backwards" }); },
    /** Rings have twelve straight sides: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200. */
    ring: (t) => {
      const side = Math.min(11, Math.floor(t * 12 + 1e-9)), rest = t * 12 - side, at = (i) => [100 + 85 * Math.sin(i * Math.PI / 6), 100 - 85 * Math.cos(i * Math.PI / 6)], [a, b] = [at(side), at(side + 1)];
      return [a[0] + (b[0] - a[0]) * rest, a[1] + (b[1] - a[1]) * rest];
    }, band: 22, thick: 30, corners: 12,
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
  // Bars are strips folded down the middle; a line is the ridge of a folded sheet.
  style("fold-chart", `
ui-chart{display:block;color:var(--ui-ink);font:600 13px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-chart>[data-ui="head"]{display:flex;flex-direction:column-reverse;align-items:flex-start;gap:3px;margin-bottom:18px}
ui-chart [data-ui="figure"]{display:flex;align-items:baseline;gap:7px;font:750 66px/.95 ${big}}
ui-chart [data-ui="unit"]{font:600 19px/1 var(--ui-font);color:var(--ui-ink-2)}
ui-chart [data-ui="about"]{display:flex;flex-wrap:wrap;gap:2px 7px;color:var(--ui-ink-2);font-size:15px;font-weight:450;line-height:1.25}
ui-chart [data-ui="about"] b{color:var(--ui-ink);font-weight:700}
ui-chart>[data-ui="plot"]{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--_gap,6px);height:var(--ui-chart-height,132px);border-bottom:2px solid var(--ui-ink);isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="bar"]{all:unset;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="bar"]::before{content:"";--_tone:color-mix(in srgb,var(--ui-ink) 34%,var(--ui-surface));position:absolute;inset:0;background:linear-gradient(90deg,var(--_tone) 50%,color-mix(in srgb,var(--_tone) 76%,var(--ui-surface)) 50%);clip-path:polygon(0 calc(100% - var(--_h) + var(--_peak,7px)),50% calc(100% - var(--_h)),100% calc(100% - var(--_h) + var(--_peak,7px)),100% 101%,0 101%);transition:--_h .66s var(--fold-spring);transition-delay:calc(var(--_i)*32ms)}
ui-chart [data-ui="bar"][data-met]::before{--_tone:var(--ui-primary)}
ui-chart [data-ui="bar"][aria-pressed="true"]::before{--_tone:var(--ui-accent);background:linear-gradient(90deg,var(--_tone) 50%,color-mix(in srgb,var(--_tone) 82%,#000) 50%)}
ui-chart [data-ui="bar"]:focus-visible{outline:3px solid var(--ui-ink);outline-offset:1px}
ui-chart [data-ui="goal"]{position:absolute;z-index:1;left:0;right:0;bottom:var(--_goal);height:2px;background:repeating-linear-gradient(90deg,var(--ui-ink) 0 5px,transparent 5px 11px);opacity:.55;pointer-events:none}
ui-chart>[data-ui="labels"]{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--_gap,6px);margin-top:9px;text-align:center;color:var(--ui-ink-2)}
ui-chart>[data-ui="labels"]>[data-on]{color:var(--ui-ink);font-weight:800}
ui-chart[type="line"] [data-ui="bar"]::before{background:none;transition:none}
ui-chart>[data-ui="plot"]>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;transform-origin:50% 100%;pointer-events:none}
ui-chart path{fill:var(--ui-primary);opacity:.34}
ui-chart path:nth-child(2){opacity:.13}
ui-chart path:last-child{fill:none;opacity:1;stroke:var(--ui-primary);stroke-width:2.5;stroke-linejoin:bevel;vector-effect:non-scaling-stroke}
ui-chart [data-ui="dot"]{position:absolute;z-index:1;left:var(--_x);top:0;bottom:0;width:0;pointer-events:none}
ui-chart [data-ui="dot"]::before{content:"";position:absolute;left:-1.5px;top:var(--_y);bottom:0;width:3px;background:var(--ui-accent)}
ui-chart [data-ui="dot"]::after{content:"";position:absolute;left:-9px;top:calc(var(--_y) - 9px);width:18px;height:18px;box-sizing:border-box;rotate:45deg;background:var(--ui-accent);border:2.5px solid var(--ui-ink)}
ui-chart:not([type="line"]) [data-ui="dot"],ui-chart:not([type="line"])>[data-ui="plot"]>svg{display:none}
${manyChartStyle}
ui-chart>[data-ui="many"]{--_tip:0px;--_paint:linear-gradient(90deg,var(--_tone) 50%,color-mix(in srgb,var(--_tone) 78%,var(--ui-surface)) 50%);--_floor:2px solid var(--ui-ink)}
ui-chart [data-ui="many-plot"]>svg>path{stroke-linejoin:bevel;stroke-linecap:butt}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="bar"]::before{transition:none}}`);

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
      this.svg.innerHTML = "<path/><path/><path/>";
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
    /** Straight from value to value. Under it the sheet is folded at every step, one side lit and one in shade. */
    line(values, top, at, fresh) {
      const n = values.length, x = (i) => (i + .5) / n * 100, y = (v) => 100 - Math.max(0, v) / top * 100;
      const f = (v) => v.toFixed(2), sides = ["", ""];
      for (let i = 1; i < n; i++) sides[i % 2] += `M${f(x(i - 1))} 100L${f(x(i - 1))} ${f(y(values[i - 1]))}L${f(x(i))} ${f(y(values[i]))}L${f(x(i))} 100Z`;
      [sides[1], sides[0], `M${values.map((v, i) => `${f(x(i))} ${f(y(v))}`).join("L")}`].forEach((d, i) => this.svg.children[i].setAttribute("d", d));
      const old = this._dot;
      this._dot = [x(at), y(values[at])];
      this.dot.style.setProperty("--_x", `${x(at)}%`);
      this.dot.style.setProperty("--_y", `${y(values[at])}%`);
      if (calm.matches || !this.svg.animate) return;
      // It stands up like a page in a pop-up book.
      if (fresh) this.svg.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 640, easing: curve("spring") });
      else if (old && old[0] !== x(at)) this.dot.animate([{ transform: `translateX(${(old[0] - x(at)) / 100 * this.plot.offsetWidth}px)` }, { transform: "none" }], { duration: 320, easing: curve("out") });
    }
    draw(name) {
      if (drawMany(this)) return;
      const values = this.values;
      const labels = list(this.getAttribute("labels"));
      const names = this.hasAttribute("names") ? list(this.getAttribute("names")) : labels;
      const goal = this.num("goal", 0);
      const word = this.getAttribute("unit") || "", tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word;
      const top = this.num("max", Math.max(goal, ...values, 0) * 1.04) || 1;
      const at = this.selected;
      let bars = this.bars();
      const fresh = bars.length !== values.length;
      if (fresh) {
        bars = values.map((_, i) => { const bar = this.part("button", "bar"); bar.style.setProperty("--_i", i); return bar; });
        this.plot.replaceChildren(...bars, this.goalLine, this.svg, this.dot);
        this.style.setProperty("--_gap", values.length > 20 ? "1px" : values.length > 10 ? "3px" : "6px");
        this.style.setProperty("--_peak", values.length > 20 ? "2px" : values.length > 10 ? "4px" : "7px");
        if (!calm.matches) this.plot.getBoundingClientRect(); // Bars start flat, then grow.
      }
      bars.forEach((bar, i) => {
        bar.style.setProperty("--_h", values[i] > 0 ? `${Math.max(3, values[i] / top * 100)}%` : "3px");
        if (values[i] > 0) bar.style.removeProperty("--_peak"); else bar.style.setProperty("--_peak", "0px"); // Nothing is a flat line.
        bar.toggleAttribute("data-met", goal > 0 && values[i] >= goal);
        if (!fresh && name === "selected" && i === at && this.type !== "line" && !calm.matches && bar.animate) bar.animate([{ transform: "perspective(400px) rotateY(-180deg)" }, { transform: "perspective(400px) rotateY(0deg)" }], { duration: 460, easing: curve("land"), pseudoElement: "::before" });
        bar.setAttribute("aria-pressed", i === at);
        bar.setAttribute("aria-label", `${names[i] || i + 1}, ${values[i].toLocaleString()}${tight} ${unit}`.trim());
      });
      if (this.type === "line" && values.length) this.line(values, top, at, fresh || name === "type");
      this.goalLine.hidden = !goal;
      this.goalLine.style.setProperty("--_goal", `${goal / top * 100}%`);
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
