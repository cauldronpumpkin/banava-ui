/* Banava UI, Drape set. <ui-photos> 1.0.0. How to use it: spec/notes/photos.md */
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
  /* icons: close */
  // Drape's icons: an even line and full round corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  };
  const sign = (text, weight, solid) => {
    const [shape, rest] = text.split("~"), [cut = "", line = ""] = (rest || "").split("|");
    const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
    if (!solid || rest === undefined) return svg(shape + cut + line);
    return svg(`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path fill="#fff" stroke="none" d="M0 0h24v24H0z"/>${cut}</mask><g mask="url(#m)" fill="#000">${shape}</g>${line}`);
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.9, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(sign(ICONS[name], weight, solid))}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--drape-deep)", pick: "var(--drape-soft)", onPick: "var(--drape-on)", edge: "var(--drape-edge)", line: "var(--ui-line)", quiet: "var(--drape-quiet)",
    slot: "var(--drape-slot)", well: "var(--drape-well)", page: "var(--drape-page)", mid: "var(--drape-mark)", good: "var(--drape-good)", warn: "var(--drape-warn)", bad: "var(--drape-bad)",
    ease: "var(--drape-ease)", time: ".38s", round: "22px", small: "14px", strong: 640, plain: 440,
    title: (px) => `font:480 ${px}px/1.2 var(--ui-font);letter-spacing:-.015em`,
    figure: (px) => `font:400 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: "outline:3px solid var(--drape-deep);outline-offset:3px",
    /** Something to tap that can be chosen: a piece of a lower layer that comes up and lies on top. */
    key: (s, on) => `${s}{border-radius:22px;background:var(--drape-slot);box-shadow:inset 0 0 0 0 transparent;color:var(--ui-ink);transition:scale .36s var(--drape-ease),background .24s,box-shadow .24s}${s}${on}{background:var(--drape-top);box-shadow:inset 0 0 0 2px var(--drape-edge),0 3px 9px var(--drape-shade);font-weight:640}${s}:active{scale:.965;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:3px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:27px;background:var(--drape-soft);box-shadow:inset 0 0 0 2px var(--drape-rim),0 4px 12px var(--drape-shade);color:var(--drape-on);font-weight:600;transition:scale .36s var(--drape-ease)}${s}:active{scale:.94;transition-duration:.09s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:3px}`,
    /** A small control beside other things: a light disc on top. */
    knob: (s) => `${s}{border-radius:22px;background:var(--drape-top);box-shadow:inset 0 0 0 1.75px var(--drape-edge),0 2px 6px var(--drape-shade);color:var(--ui-ink);transition:scale .36s var(--drape-ease)}${s}:active{scale:.88;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:3px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:22px;color:inherit;transition:scale .36s var(--drape-ease)}${s}:active{scale:.82;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:22px;background:var(--drape-well);box-shadow:inset 0 0 0 2px var(--drape-edge);transition:box-shadow .26s}${busy}{box-shadow:inset 0 0 0 2.5px var(--drape-deep),0 6px 18px var(--drape-shade)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--drape-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:24px;background:var(--ui-surface)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:26px;background:var(--drape-top);color:var(--ui-ink);box-shadow:inset 0 0 0 1.75px var(--drape-edge),0 10px 34px var(--drape-shade)}`,
    /** Something new comes in: it glides up and settles. */
    arrive: (el, time = 340, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 84 * Math.sin(t * 2 * Math.PI), 100 - 84 * Math.cos(t * 2 * Math.PI)], band: 20, thick: 30,
  };
  /* end look */
  /* photos */
  // Pictures in a grid. A tap opens one over the whole screen, to swipe through and to zoom. The app's own <img> stay as they are.
  const photosStyle = `
ui-photos{display:grid;grid-template-columns:repeat(var(--_cols,3),minmax(0,1fr));gap:5px;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-photos>img{display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:${look.small};background:${look.slot};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-user-drag:none}
ui-photos>img:active{opacity:.8}
ui-photos>img:focus-visible{${look.focus}}
ui-photos>[data-ui="view"]{all:unset;position:fixed;z-index:80;inset:0;display:none;grid-template-rows:auto minmax(0,1fr) auto;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;padding:var(--safe-top,env(safe-area-inset-top,0px)) 0 var(--safe-bottom,env(safe-area-inset-bottom,0px));background:var(--ui-bg);color:var(--ui-ink)}
ui-photos>[data-ui="view"][data-shown]{display:grid}
ui-photos [data-ui="top"]{position:relative;z-index:2;display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 14px 8px 20px}
ui-photos [data-ui="count"]{flex:1;font-weight:600;font-variant-numeric:tabular-nums}
ui-photos [data-ui="top"] button{all:unset;position:relative;box-sizing:border-box;display:grid;place-items:center;min-width:48px;height:48px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photos [data-ui="act"]{padding:0 18px;font-weight:600}
${look.knob('ui-photos [data-ui="act"]')}
${look.knob('ui-photos [data-ui="shut"]')}
ui-photos [data-ui="shut"]::before{content:"";width:22px;height:22px;${SIGN}}
ui-photos [data-ui="track"]{display:flex;overflow:auto hidden;scroll-snap-type:x mandatory;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-x}
ui-photos [data-ui="track"]::-webkit-scrollbar{display:none}
ui-photos [data-ui="track"][data-near]{overflow:hidden;touch-action:none}
ui-photos [data-ui="track"]>div{flex:0 0 100%;display:grid;place-items:center;box-sizing:border-box;min-width:0;height:100%;padding:4px 0;overflow:hidden;scroll-snap-align:center;scroll-snap-stop:always}
ui-photos [data-ui="track"] img{display:block;max-width:100%;max-height:100%;min-height:0;object-fit:contain;transform-origin:50% 50%;-webkit-user-drag:none;-webkit-user-select:none;user-select:none}
ui-photos [data-ui="note"]{position:relative;z-index:2;min-height:48px;box-sizing:border-box;padding:12px 24px 16px;text-align:center;text-wrap:balance}
ui-photos [data-ui="note"] b{display:block;font-weight:600}
ui-photos [data-ui="note"] span{color:${look.quiet}}`;

  class SharedPhotos extends UI {
    static observedAttributes = ["label", "columns", "value", "open", "action"];
    get images() { return [...this.children].filter((el) => el.localName === "img" && !el.dataset.ui); }
    get value() { return Math.min(Math.max(0, this.num("value", 0)), Math.max(0, this.images.length - 1)); }
    set value(at) { this.setAttribute("value", at); }
    build() {
      this.setAttribute("role", "group");
      this.view = this.part("div", "view", { role: "dialog", "aria-modal": "true", tabindex: "-1" });
      if (this.view.showPopover) this.view.popover = "manual";
      const top = this.part("div", "top");
      this.count = this.part("span", "count", { "aria-live": "polite" });
      this.act = this.part("button", "act");
      this.shut = this.part("button", "shut", { "aria-label": "Close", "data-ui-exit": "" });
      setIcon(this.shut, "close");
      this.track = this.part("div", "track");
      this.note = this.part("div", "note");
      top.append(this.count, this.act, this.shut);
      this.view.append(top, this.track, this.note);
      this.append(this.view);
      this.act.addEventListener("click", () => this.tell("action", { index: this.value, image: this.images[this.value] }));
      this.shut.addEventListener("click", () => this.close("button"));
      this.addEventListener("click", (e) => { const at = this.images.indexOf(e.target); if (at >= 0) this.show(at); });
      this.addEventListener("keydown", (e) => {
        const at = this.images.indexOf(e.target);
        if (at >= 0 && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.show(at); }
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (by && this.open) { e.preventDefault(); this.go(this.value + by); }
      });
      let wait = 0;
      this.track.addEventListener("scroll", () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { if (this.open && this.track.clientWidth) this.seen(Math.round(this.track.scrollLeft / this.track.clientWidth)); }); }, { passive: true });
      this.fingers();
      new MutationObserver(() => { this.dress(); if (this.open) { if (this.images.length) this.fill(); else this.close("app"); } }).observe(this, { childList: true });
      this.dress();
    }
    dress() {
      this.images.forEach((img, i) => {
        img.setAttribute("role", "button");
        img.tabIndex = 0;
        if (!img.alt) img.setAttribute("aria-label", `Photo ${i + 1}`);
        img.draggable = false;
        img.decoding = "async";
      });
    }
    show(at = this.value) {
      if (!this.images.length) return;
      this.value = at;
      if (!this.open) { this.open = true; return; }
      this.go(at);
    }
    close(why = "app") { this._why = why; this.open = false; }
    go(at) { this.track.children[at]?.scrollIntoView({ block: "nearest", inline: "center", behavior: calm.matches ? "instant" : "smooth" }); }
    seen(at) {
      if (at === this.value || !this.images[at]) return;
      this.value = at;
      this.tell("slide", { index: at });
    }
    fill() {
      this.track.replaceChildren(...this.images.map((img) => {
        const box = doc.createElement("div"), big = doc.createElement("img");
        big.src = img.dataset.full || img.currentSrc || img.src;
        big.alt = img.alt;
        big.draggable = false;
        big.style.aspectRatio = img.naturalWidth ? `${img.naturalWidth}/${img.naturalHeight}` : "";
        box.append(big);
        return box;
      }));
      this.track.scrollTo({ left: this.value * this.track.clientWidth, behavior: "instant" });
      this.zoom(1, 0, 0);
    }
    zoom(scale, x, y, smooth) {
      const img = this.track.children[this.value]?.firstElementChild;
      if (!img) return;
      const box = this.track, w = Math.max(0, (img.offsetWidth * scale - box.clientWidth) / 2), h = Math.max(0, (img.offsetHeight * scale - box.clientHeight) / 2);
      x = Math.min(w, Math.max(-w, x)); y = Math.min(h, Math.max(-h, y));
      this._near = { scale, x, y };
      this.track.toggleAttribute("data-near", scale > 1.01);
      img.style.transition = smooth && !calm.matches ? "transform .28s cubic-bezier(.22,.8,.2,1)" : "";
      img.style.transform = scale > 1.01 ? `translate(${x}px,${y}px) scale(${scale})` : "";
    }
    /** One finger swipes on, or moves a near picture; two zoom; two quick taps go near and back; a pull down closes. */
    fingers() {
      const on = new Map(), track = this.track;
      let start = null, pull = 0, tapped = 0, moved = false;
      const middle = () => { const all = [...on.values()], n = all.length || 1; return { x: all.reduce((s, p) => s + p.x, 0) / n, y: all.reduce((s, p) => s + p.y, 0) / n, far: n > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 }; };
      const again = () => { start = on.size ? { ...middle(), ...this._near, sx: this._near.x, sy: this._near.y, px: middle().x, py: middle().y } : null; };
      track.addEventListener("pointerdown", (e) => {
        on.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (on.size === 1) moved = false;
        if (on.size === 2 || this._near.scale > 1) track.setPointerCapture?.(e.pointerId);
        if (on.size === 2) track.toggleAttribute("data-near", true);
        again();
      });
      track.addEventListener("pointermove", (e) => {
        if (!on.has(e.pointerId) || !start) return;
        on.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const now = middle(), x = now.x - start.px, y = now.y - start.py;
        if (Math.hypot(x, y) > 6) moved = true;
        if (on.size > 1 && start.far) {
          const scale = Math.min(5, Math.max(1, start.scale * now.far / start.far)), box = track.getBoundingClientRect(), cx = start.px - box.left - box.width / 2, cy = start.py - box.top - box.height / 2, by = scale / start.scale;
          this.zoom(scale, cx - (cx - start.sx) * by + x, cy - (cy - start.sy) * by + y);
        } else if (this._near.scale > 1.01) this.zoom(this._near.scale, start.sx + x, start.sy + y);
        else if (y > 8 && y > Math.abs(x) * 1.4) { pull = y; track.style.transform = `translateY(${y}px)`; this.note.style.opacity = Math.max(0, 1 - y / 160); }
      });
      const end = (e) => {
        if (!on.delete(e.pointerId)) return;
        if (this._near.scale <= 1.01) track.toggleAttribute("data-near", false);
        if (pull && !on.size) {
          const far = pull > 110 && e.type === "pointerup";
          pull = 0;
          this.note.style.opacity = "";
          if (far) return this.close("drag");
          const from = track.style.transform;
          track.style.transform = "";
          if (!calm.matches) track.animate?.([{ transform: from }, { transform: "none" }], { duration: 220, easing: "ease-out" });
        }
        if (!on.size && !moved && e.type === "pointerup") {
          if (e.timeStamp - tapped < 320) {
            tapped = 0;
            const box = track.getBoundingClientRect();
            if (this._near.scale > 1.01) this.zoom(1, 0, 0, true);
            else this.zoom(2.5, (box.left + box.width / 2 - e.clientX) * 1.5, (box.top + box.height / 2 - e.clientY) * 1.5, true);
          } else tapped = e.timeStamp;
        }
        again();
      };
      track.addEventListener("pointerup", end);
      track.addEventListener("pointercancel", end);
      this._near = { scale: 1, x: 0, y: 0 };
    }
    draw(name) {
      const images = this.images, now = images[this.value];
      this.style.setProperty("--_cols", Math.min(6, Math.max(1, this.num("columns", 3))));
      this.setAttribute("aria-label", this.label || "Photos");
      this.view.setAttribute("aria-label", this.label || "Photo");
      this.count.textContent = `${this.value + 1} of ${images.length}`;
      this.act.hidden = !this.action;
      this.act.style.display = this.action ? "" : "none";
      this.act.textContent = this.action;
      const title = doc.createElement("b"), more = doc.createElement("span");
      title.textContent = now?.alt || "";
      more.textContent = now?.dataset.note || "";
      this.note.replaceChildren(title, more);
      if (name === "value" && this.open) this.zoom(1, 0, 0);
      const shown = !!this._end;
      if (this.open === shown) return;
      if (this.open && now) {
        this.view.toggleAttribute("data-shown", true);
        try { this.view.showPopover?.(); } catch { /* already in front */ }
        this._end = layer(this.view, (why) => this.close(why));
        this.fill();
        this.view.focus({ preventScroll: true });
        // The picture grows out of its place in the grid.
        const box = now.getBoundingClientRect(), big = this.track.children[this.value]?.firstElementChild, to = big?.getBoundingClientRect();
        if (!calm.matches && this.view.animate) {
          this.view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
          if (to?.width) big.animate([{ transform: `translate(${box.left + box.width / 2 - to.left - to.width / 2}px,${box.top + box.height / 2 - to.top - to.height / 2}px) scale(${box.width / to.width})` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.22,.8,.2,1)" });
        }
        this.tell("open", { index: this.value });
      } else if (!this.open && shown) {
        const why = this._why || "app", end = this._end;
        this._why = ""; this._end = null;
        end(why === "back");
        const gone = () => { if (this._end) return; this.track.style.transform = ""; try { this.view.hidePopover?.(); } catch { /* already hidden */ } this.view.toggleAttribute("data-shown", false); this.track.replaceChildren(); };
        const leave = calm.matches || !this.view.animate ? null : this.view.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" });
        if (leave) leave.onfinish = () => { gone(); leave.cancel(); }; else gone();
        this.tell("close", { why });
      }
    }
  }
  reflect(SharedPhotos, ["label", "columns", "action"], ["open"]);
  /* end photos */
  /* component */

  style("drape-photos", photosStyle + `
ui-photos{gap:7px}
ui-photos>img{border-radius:18px;transition:scale .36s var(--drape-ease)}
ui-photos>img:active{opacity:1;scale:.96}
@media (prefers-reduced-motion:reduce){ui-photos>img{transition:none}}`);

  class Photos extends SharedPhotos {}
  define("ui-photos", Photos);
})();
