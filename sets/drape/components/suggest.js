/* Banava UI, Drape set. <ui-suggest> 1.0.0. How to use it: spec/notes/suggest.md */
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
  /* icons: close warn */
  // Drape's icons: an even line and full round corners. The icon of what is chosen is solid. In a drawing, what
  // stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    warn: '<path d="M10.6 4.3a1.6 1.6 0 0 1 2.8 0l7.4 13.3a1.6 1.6 0 0 1-1.4 2.4H4.6a1.6 1.6 0 0 1-1.4-2.4z"/>~<path d="M12 9.5v4M12 16.7h.01"/>',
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
  /* component */

  style("drape-suggest", suggestStyle + `
ui-suggest [data-ui="tag"]{border-radius:22px}
ui-suggest [data-ui="list"]>button{border-radius:20px}`);

  class Suggest extends SharedSuggest {}
  define("ui-suggest", Suggest);
})();
