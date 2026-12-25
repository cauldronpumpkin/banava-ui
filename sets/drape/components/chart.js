/* Banava UI, Drape set. <ui-chart> 1.0.1. How to use it: spec/notes/chart.md */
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
    addEventListener("click", (e) => {
      const top = stack.open.at(-1);
      if (top?.host && e.timeStamp > top.since && !e.composedPath().includes(top.host) && !e.target.closest?.("[data-ui-live],[inert]")) top.dismiss("outside");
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
  /** Opens a layer over the page: a step for Back, and nothing behind it can be reached until it ends. */
  const layer = (host, dismiss) => {
    const before = doc.activeElement;
    const covered = [];
    // Something live inside, such as a toast, keeps its box reachable; only what is around it is shut off.
    const cover = (el) => {
      if (el.inert || el.matches("script,style,link,[data-ui-live]")) return;
      if (el.querySelector("[data-ui-live]")) return [...el.children].forEach(cover);
      el.inert = true;
      covered.push(el);
    };
    for (let node = host; node && node !== doc.body && node.parentNode; node = node.parentNode) {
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
      covered.forEach((el) => { el.inert = false; });
      if (before?.isConnected) before.focus?.({ preventScroll: true });
    };
  };
  /* end core */
  /* motion */
  // Drape's tones and motion. Layers lie over each other, one calm tone deeper each time. --drape-page is the
  // layer a component lies on, --drape-slot a tone below it, --drape-mark a mid tone that is
  // easy to see on it, --drape-well the inside of a box to write in, --drape-top the light piece that marks what is chosen.
  // --drape-soft is the main colour as a mid tone, --drape-on the dark text on it, --drape-rim its outline.
  // --drape-quiet, -edge, -deep, -good, -warn and -bad are the theme's own colours, kept dark (at night: light)
  // enough to be read on every layer.
  // (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const lab = (from, l, by = "1") => `oklab(from var(${from}) ${l} calc(a*${by}) calc(b*${by}))`;
  const calmed = "min(.7,.06/max(hypot(a,b),.0001))"; // A strong colour gets quieter; a quiet one stays.
  const reads = { quiet: ["--ui-ink-2", ".42", ".83"], edge: ["--ui-ink-3", ".5", ".76"], deep: ["--ui-primary", ".46", ".8"], good: ["--ui-good", ".405", ".84"], warn: ["--ui-warn", ".43", ".84"], bad: ["--ui-bad", ".42", ".85"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--drape-${name}:${how(...from)}`).join(";");
  const LAYERS = ":root,ui-card,ui-sheet,ui-dialog,[data-drape-panel],[data-drape-on]";
  style("drape", `
:where(:root){--drape-ease:cubic-bezier(.22,.8,.2,1);--drape-step:-.032;--drape-dip:-.08;--drape-mid:.63;--drape-lay:0;--drape-over:0;--drape-lift:0;--drape-page:var(--ui-bg);--drape-shade:rgb(var(--ui-shade)/.2);--drape-knob:#fcfcfd;--drape-soft:color-mix(in srgb,var(--ui-primary) 45%,#fff);--drape-on:#17202b;--drape-rim:var(--ui-primary);--drape-bar:color-mix(in srgb,var(--ui-ink) 14%,var(--ui-surface));--drape-top:var(--ui-raised);--drape-well:var(--ui-bg);${read((from) => `var(${from})`)}}
${nights("--drape-step:.043;--drape-dip:.09;--drape-mid:.61;--drape-over:1.4;--drape-lift:.13;--drape-shade:rgb(var(--ui-shade)/.5);--drape-soft:var(--ui-primary);--drape-on:var(--ui-on-primary);--drape-rim:transparent;--drape-top:color-mix(in srgb,var(--ui-ink) 17%,var(--ui-raised))")}
:where(ui-card){--drape-page:var(--ui-surface);--drape-lay:0}
:where(ui-sheet,ui-dialog,[data-drape-panel]){--drape-page:var(--ui-raised);--drape-lay:var(--drape-over)}
:where([data-drape-on="1"]){--drape-page:var(--ui-surface);--drape-lay:0}
:where(ui-card[data-deep="2"],[data-drape-on="2"]){--drape-page:color-mix(in srgb,var(--ui-ink) 5%,var(--ui-surface));--drape-lay:1}
:where(ui-card[data-deep="3"],[data-drape-on="3"]){--drape-page:color-mix(in srgb,var(--ui-ink) 10%,var(--ui-surface));--drape-lay:2}
:where(${LAYERS}){--drape-slot:color-mix(in srgb,var(--ui-ink) 12%,var(--drape-page));--drape-mark:var(--drape-edge)}
@supports (color:oklab(from red l calc(a*${calmed}) b)){:where(:root){--drape-soft:${lab("--ui-primary", ".79", calmed)};--drape-on:${lab("--ui-primary", ".235", "min(1,.03/max(hypot(a,b),.0001))")};--drape-rim:${lab("--ui-primary", ".52", "min(1,.07/max(hypot(a,b),.0001))")};--drape-bar:${lab("--ui-surface", "calc(l + 3*var(--drape-step))", "2")};--drape-top:${lab("--ui-raised", "calc(l + var(--drape-lift))", "1.3")};${read((from, day) => lab(from, `min(l,${day})`))}}${nights(`--drape-rim:transparent;${read((from, day, night) => lab(from, `max(l,${night})`))}`)}
:where(ui-card[data-deep="2"],[data-drape-on="2"]){--drape-page:${lab("--ui-surface", "calc(l + var(--drape-step))", "1.4")}}
:where(ui-card[data-deep="3"],[data-drape-on="3"]){--drape-page:${lab("--ui-surface", "calc(l + 2*var(--drape-step))", "1.7")}}
:where(${LAYERS}){--drape-slot:${lab("--ui-surface", "calc(l + var(--drape-dip) + var(--drape-lay)*var(--drape-step))", "2.2")};--drape-mark:${lab("--ui-ink-3", "calc(var(--drape-mid) + var(--drape-lay)*var(--drape-step))")}}}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes drape-breathe{50%{opacity:.45}}
@keyframes drape-rise{0%{transform:translateY(7px);opacity:0}}
@keyframes drape-grow{0%{transform:scale(.4);opacity:0}}`);
  const EASE = "cubic-bezier(.22,.8,.2,1)";
  /** Puts a piece in its place. The first time it is simply there; after that it glides over from where it is. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a layer carries arrives just after it, one thing after the other. It can be tapped meanwhile. */
  const follow = (things, { by = 14, wait = 50, apart = 26, time = 340 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
  /* end motion */
  /* roll */
  /** Writes a figure. The new one glides into place: from below when it grows, from above when it shrinks. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    el.style.display = "inline-block";
    el.animate([{ transform: `translateY(${up ? 38 : -38}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: EASE });
  };
  /* end roll */
  /* component */

  // Bars rise from their base one after the other. The chosen one is wider and darker, and a light piece lies under
  // its label; that piece glides along when you choose another.
  style("drape-chart", `
ui-chart{--_foot:34px;display:block;color:var(--ui-ink);font:430 15px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-chart>[data-ui="head"]{display:grid;gap:3px;margin-bottom:14px}
ui-chart [data-ui="about"]{order:-1;display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:var(--drape-quiet);font-size:var(--ui-text);font-weight:400;line-height:1.25}
ui-chart [data-ui="about"] b{color:var(--ui-ink);font-size:calc(var(--ui-text)*1.0625);font-weight:600}
ui-chart [data-ui="figure"]{display:flex;align-items:baseline;gap:8px;font:400 60px/1.06 var(--ui-font);letter-spacing:-.04em}
ui-chart [data-ui="unit"]{font:400 calc(var(--ui-text)*1.125)/1 var(--ui-font);letter-spacing:0;color:var(--drape-quiet)}
ui-chart>[data-ui="plot"]{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--_gap,7px);height:calc(var(--ui-chart-height,132px) + var(--_head,0px));isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="bar"]{all:unset;position:relative;overflow:clip;border-radius:0 0 7px 7px;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="bar"]::before,ui-chart [data-ui="bar"]::after{position:absolute;inset:var(--_head,0px) 0 0;transform:translateY(calc((1 - max(var(--_tall),.02))*100%));transition:transform .6s calc(var(--_i)*26ms) var(--drape-ease),background .24s,scale .36s var(--drape-ease)}
ui-chart [data-ui="bar"]::before{content:"";border-radius:var(--_round,18px) var(--_round,18px) 0 0;background:var(--drape-mark);scale:.86 1}
ui-chart [data-ui="bar"][aria-pressed="true"]::before{background:var(--drape-deep);scale:1 1}
ui-chart [data-ui="bar"]:active::before{scale:.94 1;transition-duration:.08s;transition-delay:0s}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"]::after{content:attr(data-text);text-align:center;color:var(--drape-quiet);translate:0 -23px;inset:var(--_head,0px) -6px 0}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"][aria-pressed="true"]::after{color:var(--ui-ink);font-weight:700;font-size:16px}
ui-chart[goal][data-few]:not([type="line"]) [data-ui="bar"]::after{z-index:2;background:linear-gradient(var(--drape-page) 0 0) 50% 0/min(var(--_len,2)*9px + 10px,100% - 6px) 17px no-repeat}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"][data-long]{overflow:visible clip}
ui-chart [data-ui="bar"]:focus-visible{outline:3px solid var(--drape-deep);outline-offset:2px;border-radius:12px;z-index:3}
ui-chart [data-ui="goal"]{position:absolute;z-index:1;left:0;right:0;bottom:calc(var(--_goal)*(100% - var(--_head,0px)));height:0;border-top:1.75px dashed var(--ui-ink);opacity:.8;pointer-events:none}
ui-chart>[data-ui="labels"]{position:relative;isolation:isolate;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--_gap,7px);height:var(--_foot);align-items:end;text-align:center;font-size:15px;line-height:28px;pointer-events:none}
ui-chart>[data-ui="labels"]>span:not([data-ui]){grid-row:1;overflow:hidden;white-space:nowrap}
ui-chart>[data-ui="labels"]>[data-on]{font-weight:700}
ui-chart>[data-ui="labels"]>[data-ui="patch"]{position:absolute;z-index:-1;left:0;bottom:0;width:calc((100% + var(--_gap,7px))/var(--_count,1) - var(--_gap,7px));height:28px;translate:calc(var(--_at,0)*(100% + var(--_gap,7px))) 0;transition:translate .46s var(--drape-ease)}
ui-chart>[data-ui="labels"]>[data-ui="patch"]::before{content:"";position:absolute;inset:0 min(0px,50% - 14px);border-radius:14px;background:var(--drape-top);box-shadow:inset 0 0 0 1.75px var(--drape-edge),0 2px 6px var(--drape-shade)}
ui-chart[data-bare]{--_foot:12px}
ui-chart[data-bare]>[data-ui="labels"]>span:not([data-ui]){visibility:hidden}
ui-chart[data-bare]>[data-ui="labels"]>[data-ui="patch"]{height:7px}
ui-chart[data-bare]>[data-ui="labels"]>[data-ui="patch"]::before{inset:0 min(0px,50% - 5px);border-radius:4px;background:var(--drape-deep);box-shadow:none}
ui-chart[data-many]{--_gap:3px;--_round:9px}
ui-chart[data-packed]{--_gap:1px;--_round:4px}
ui-chart[type="line"]{--_gap:0px}
ui-chart[type="line"] [data-ui="bar"]::before{display:none}
ui-chart>[data-ui="plot"]>svg{position:absolute;left:0;top:14px;width:100%;height:calc(100% - 14px);overflow:visible;pointer-events:none}
ui-chart[type="line"] [data-ui="goal"]{bottom:calc(var(--_goal)*(100% - 14px))}
ui-chart path{stroke:var(--drape-deep);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;fill:none;vector-effect:non-scaling-stroke}
ui-chart path:first-child{fill:var(--drape-slot);stroke:none}
ui-chart [data-ui="dot"]{position:absolute;z-index:2;inset:14px 0 0;translate:calc(var(--_x)*1%) calc(var(--_tall)*100%);transition:translate .46s var(--drape-ease);pointer-events:none}
ui-chart [data-ui="dot"]::after{content:"";position:absolute;left:-12px;top:-12px;width:24px;height:24px;box-sizing:border-box;border-radius:12px;background:radial-gradient(circle,var(--drape-deep) 5px,transparent 5.6px) var(--drape-top);box-shadow:inset 0 0 0 1.75px var(--drape-edge),0 2px 6px var(--drape-shade)}
ui-chart:not([type="line"]) [data-ui="dot"],ui-chart:not([type="line"])>[data-ui="plot"]>svg{display:none}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="bar"]::before,ui-chart [data-ui="bar"]::after,ui-chart [data-ui="dot"],ui-chart [data-ui="patch"]{transition:none!important}}`);

  const list = (text) => (text || "").split(",").map((item) => item.trim());

  class Chart extends UI {
    static observedAttributes = ["type", "values", "labels", "names", "selected", "goal", "max", "unit", "label"];
    get values() { return this.hasAttribute("values") ? list(this.getAttribute("values")).map((v) => Number(v) || 0) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    get selected() { return Math.min(Math.max(0, this.num("selected", this.values.length - 1)), Math.max(0, this.values.length - 1)); }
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
      this.svg.innerHTML = "<path/><path/>";
      this.dot = this.part("span", "dot", { "aria-hidden": "true" });
      this.foot = this.part("div", "labels", { "aria-hidden": "true" });
      this.patch = this.part("span", "patch");
      this.foot.append(this.patch);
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
      this.tell("change", { selected: at, value: this.values[at] });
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
        if (!calm.matches) bars.forEach((bar) => getComputedStyle(bar, "::before").height); // Bars start flat, then grow.
      }
      // Up to eight bars carry their own figures, if those are short.
      const words = values.map((value) => value.toLocaleString() + tight), few = values.length <= 8 && words.every((text) => text.length <= 5);
      this.toggleAttribute("data-few", few);
      this.plot.style.setProperty("--_head", few && this.type !== "line" ? "26px" : "0px");
      this.toggleAttribute("data-many", values.length > 8);
      this.toggleAttribute("data-packed", values.length > 18);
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
  reflect(Chart, ["label", "unit", "type", "labels", "names", "goal", "max"]);
  define("ui-chart", Chart);
})();
