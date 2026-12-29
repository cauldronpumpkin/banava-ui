/* Banava UI, Fold set. <ui-ring> 1.3.1. How to use it: spec/notes/ring.md */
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
  /* more-ring */
  // Two or three goals as rings, one inside the other: values="80,45,9", with what they are called beside them.
  const ringsStyle = `
ui-ring[values]{display:inline-flex;align-items:center;gap:20px;width:auto;max-width:100%;aspect-ratio:auto;container-type:normal;text-align:left}
ui-ring[values]>:not([data-ui="rings"],[data-ui="names"]){display:none}
ui-ring>svg[data-ui="rings"]{position:static;flex:0 1 auto;width:var(--_wide,156px);height:auto;min-width:0;rotate:none;overflow:visible}
ui-ring>svg[data-ui="rings"] path{fill:none;opacity:1;scale:none;stroke:${look.slot};stroke-width:${look.band > 12 ? 17 : 12};stroke-dasharray:none;stroke-dashoffset:0;stroke-linejoin:round;stroke-linecap:butt}
ui-ring>svg[data-ui="rings"] path[data-part="done"]{stroke:var(--_tone);stroke-dasharray:100 200;stroke-dashoffset:var(--_left,100);transition:stroke-dashoffset .8s ${look.ease}}
ui-ring>svg[data-ui="rings"] path[data-none]{opacity:0}
ui-ring>[data-ui="names"]{display:grid;gap:10px;min-width:0;font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.25}
ui-ring [data-ui="names"]>span{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:9px;align-items:center}
ui-ring [data-ui="names"]>span::before{content:"";width:13px;height:13px;border-radius:${look.small === "3px" ? "0" : "4px"};background:var(--_tone);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 45%,transparent)}
ui-ring [data-ui="names"] b{font-size:calc(var(--ui-text)*1.0625);font-weight:${look.strong}}
ui-ring [data-ui="names"] small{grid-column:2;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){ui-ring>svg[data-ui="rings"] path{transition:none!important}}`;
  const drawRings = (el, band) => {
    if (!el.hasAttribute("values")) { el._rings?.remove(); el._names?.remove(); return false; }
    const list = (name) => (el.getAttribute(name) || "").split(",").map((one) => one.trim()), values = list("values").map((one) => parseFloat(one) || 0).slice(0, 3), maxes = list("maxes").map(parseFloat), names = list("names"), key = values.length;
    if (el._rings?.childElementCount !== key * 2 || !el._rings.isConnected) {
      el._rings?.remove(); el._names?.remove();
      // A ring of the set, made smaller for each one inside.
      const path = (i) => { const small = 1 - i * .25, last = look.corners || 96; return `M${Array.from({ length: last }, (_, n) => look.ring(n / last).map((v) => (100 + (v - 100) * small).toFixed(2)).join(" ")).join("L")}Z`; };
      el.insertAdjacentHTML("afterbegin", `<svg data-ui="rings" viewBox="${band ? "0 0 200 104" : "0 0 200 200"}" aria-hidden="true">${values.map((_, i) => `<path ${band ? "" : `d="${path(i)}" `}data-part="way"/><path ${band ? "" : `d="${path(i)}" pathLength="100" `}data-part="done"/>`).join("")}</svg>`);
      el._rings = el.firstElementChild;
      el._names = el.part("span", "names");
      el._names.append(...values.map(() => { const one = doc.createElement("span"); one.append(doc.createElement("b"), doc.createElement("small")); return one; }));
      el.append(el._names);
      el._rings.getBoundingClientRect(); // They start empty, then fill.
    }
    const words = values.map((value, i) => {
      const max = maxes[i] || 100, share = !maxes[i], part = Math.min(1, Math.max(0, value / max)), tone = `color-mix(in oklab,${look.ac} ${[100, 64, 36][i]}%,${look.page})`, [way, done] = [el._rings.children[i * 2], el._rings.children[i * 2 + 1]], name = el._names.children[i];
      done.style.setProperty("--_tone", tone);
      name.style.setProperty("--_tone", tone);
      if (band) band(way, done, i, part);
      else { done.style.setProperty("--_left", 100 - part * 100); done.toggleAttribute("data-none", !part); }
      name.firstChild.textContent = names[i] || "";
      name.lastChild.textContent = share ? `${value.toLocaleString()}%` : `${value.toLocaleString()} of ${max.toLocaleString()}`;
      return `${names[i] || ""} ${name.lastChild.textContent}`.trim();
    });
    el.setAttribute("aria-label", `${el.label ? `${el.label}: ` : ""}${words.join(", ")}`);
    return true;
  };
  /* end more-ring */
  /* component */
  // A paper band folded into twelve sides, every other one in shade.
  style("fold-ring", `
ui-ring{position:relative;display:inline-grid;place-items:center;width:156px;aspect-ratio:1;color:var(--ui-ink);font:550 13px/1.2 var(--ui-font);text-align:center;container-type:inline-size}
ui-ring>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
ui-ring path{fill:none;stroke:var(--ui-primary);stroke-width:12;stroke-linejoin:miter}
ui-ring path:nth-child(1){opacity:.13}
ui-ring path:nth-child(2){stroke-dasharray:100 200;stroke-dashoffset:var(--_off,100);transition:stroke-dashoffset .9s var(--fold-out),stroke .3s}
ui-ring path:nth-child(3){stroke:var(--ui-bg);opacity:.2}
ui-ring[data-done] path:nth-child(2){stroke:var(--ui-accent)}
ui-ring>[data-ui="text"]{position:relative;display:grid;gap:1px;max-width:66%}
ui-ring [data-ui="value"]{font:750 var(--_big,36cqw)/.95 ${big};font-variant-numeric:tabular-nums;white-space:nowrap}
ui-ring [data-ui="note"]{color:var(--ui-ink-2);font-size:max(11px,8.6cqw);overflow:hidden;text-overflow:ellipsis}
ui-ring [data-ui="note"]:empty{display:none}
${ringsStyle}
ui-ring>svg[data-ui="rings"] path{stroke-linejoin:miter}
ui-ring>svg[data-ui="rings"] path[data-part="way"]{stroke:color-mix(in srgb,var(--ui-ink) 13%,transparent)}
@media (prefers-reduced-motion:reduce){ui-ring path{transition:none!important}}`);

  class Ring extends UI {
    static observedAttributes = ["label", "value", "max", "unit", "values", "maxes", "names"];
    build() {
      this.setAttribute("role", "img");
      const text = this.part("span", "text", { "aria-hidden": "true" });
      const at = Array.from({ length: 13 }, (_, i) => { const a = i * Math.PI / 6; return `${(50 + 43.5 * Math.sin(a)).toFixed(2)} ${(50 - 43.5 * Math.cos(a)).toFixed(2)}`; });
      const all = `M${at.slice(0, 12).join("L")}Z`, shade = [1, 3, 5, 7, 9, 11].map((i) => `M${at[i]}L${at[i + 1]}`).join("");
      this.insertAdjacentHTML("afterbegin", `<svg data-ui="art" viewBox="0 0 100 100" aria-hidden="true"><path d="${all}"/><path d="${all}" pathLength="100"/><path d="${shade}"/></svg>`);
      this.figure = this.part("span", "value");
      this.words = this.part("span", "note");
      text.append(this.figure, this.words);
      this.append(text);
      this.arc = this.querySelector("path:nth-child(2)");
      this.arc.getBoundingClientRect(); // It starts empty, then fills.
    }
    get value() { return this.num("value", 0); }
    set value(value) { this.setAttribute("value", value); }
    /** Two or three goals in one picture. */
    get values() { return (this.getAttribute("values") || "").split(",").map(parseFloat).filter((one) => one >= 0); }
    set values(list) { this.setAttribute("values", [].concat(list).join(",")); }
    draw() {
      if (drawRings(this)) return;
      const value = this.value, max = this.num("max", 100) || 100, unit = this.unit, share = unit === "%" || !unit && !this.hasAttribute("max");
      const part = Math.min(1, Math.max(0, value / max));
      this.style.setProperty("--_off", (1 - part) * 100);
      this.toggleAttribute("data-none", part === 0);
      if (part === 1 && this._was !== undefined && !this.hasAttribute("data-done")) flip(this.arc.parentNode, "Y", -180, 720);
      this.toggleAttribute("data-done", part === 1);
      const shown = value.toLocaleString() + (share ? "%" : "");
      this.style.setProperty("--_big", `${Math.min(36, 62 / [...shown].reduce((sum, c) => sum + (c === "%" ? .95 : /\d/.test(c) ? .62 : .3), 0)).toFixed(1)}cqw`); // Fits inside the ring in a wide font too.
      roll(this.figure, shown, value >= (this._was ?? value));
      this._was = value;
      this.words.textContent = share ? this.label : `of ${max.toLocaleString()}${unit ? ` ${unit}` : ""}`;
      this.setAttribute("aria-label", `${this.label ? `${this.label}: ` : ""}${shown}${share ? "" : ` of ${max.toLocaleString()} ${unit}`}`.trim());
    }
  }
  reflect(Ring, ["label", "max", "unit", "maxes", "names"]);
  define("ui-ring", Ring);
})();
