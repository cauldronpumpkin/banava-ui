/* Banava UI, Drape set. <ui-day-plan> 1.0.0. How to use it: spec/notes/day-plan.md */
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
  /* day-plan */
  // One day from morning to evening, with the app's own buttons at their times.
  const dayPlanStyle = `
ui-day-plan{position:relative;display:block;height:calc(var(--_hours)*var(--_hour) + 24px);--_hour:72px;--_side:62px;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}
ui-day-plan>[data-ui="hours"]{position:absolute;inset:0;pointer-events:none}
ui-day-plan [data-ui="hours"]>span{position:absolute;left:0;right:0;top:calc(var(--_i)*var(--_hour) + 12px);height:0}
ui-day-plan [data-ui="hours"]>span::before{content:"";position:absolute;left:var(--_side);right:0;top:0;border-top:1px solid ${look.line}}
ui-day-plan [data-ui="hours"]>span>b{position:absolute;left:0;top:-10px;width:calc(var(--_side) - 10px);color:${look.quiet};font-size:14px;font-weight:500;line-height:20px;text-align:right;white-space:nowrap}
ui-day-plan>button{all:unset;display:flex;flex-direction:column;justify-content:flex-start;position:absolute;z-index:1;box-sizing:border-box;left:calc(var(--_side) + (100% - var(--_side))*var(--_col)/var(--_of) + 1px);width:calc((100% - var(--_side))/var(--_of) - 3px);top:calc(var(--_at)*var(--_hour) + 13px);height:calc(var(--_long)*var(--_hour) - 3px);min-height:26px;padding:7px 10px 4px 16px;overflow:hidden;background:var(--_face,${look.slot});color:var(--_on,var(--ui-ink));font-weight:650;line-height:1.22;overflow-wrap:anywhere;cursor:pointer;touch-action:manipulation}
ui-day-plan>button::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--_bar,${look.ac})}
ui-day-plan>button::after{content:attr(data-when);display:block;margin-top:2px;font-size:14px;font-weight:400;opacity:.9}
ui-day-plan>button[data-note]::after{content:attr(data-when) "\\a" attr(data-note);white-space:pre-line}
ui-day-plan>button[data-brief]::after{content:attr(data-when)}
ui-day-plan>button[data-short]{flex-direction:row;align-items:center;gap:10px;padding-block:0;white-space:nowrap}
ui-day-plan>button[data-short]::after{content:attr(data-when);margin:0}
ui-day-plan>button[data-thin]::after{display:none}
ui-day-plan>button[data-tone="good"]{--_bar:${look.good}}
ui-day-plan>button[data-tone="warn"]{--_bar:${look.warn}}
ui-day-plan>button[data-tone="bad"]{--_bar:${look.bad}}
ui-day-plan>button[data-tone="strong"]{--_face:${look.pick};--_on:${look.onPick};--_bar:transparent}
ui-day-plan>button:active{opacity:.82}
ui-day-plan>button:focus-visible{${look.focus};outline-offset:-3px}
ui-day-plan>[data-ui="now"]{position:absolute;z-index:2;left:calc(var(--_side) - 6px);right:0;top:calc(var(--_at)*var(--_hour) + 12px);height:0;border-top:2.5px solid var(--ui-ink);pointer-events:none}
ui-day-plan>[data-ui="now"]::before{content:"";position:absolute;left:-1px;top:-7px;width:12px;height:12px;border-radius:50%;background:var(--ui-ink)}
ui-day-plan>[data-ui="now"][hidden]{display:none}`;

  class SharedDayPlan extends UI {
    static observedAttributes = ["label", "date", "from", "to"];
    static at(text) { const m = /(?:^|T)(\d{1,2}):(\d\d)/.exec(text || ""); return m ? +m[1] + m[2] / 60 : NaN; }
    static clock(from, to) {
      const [a, b] = [from, to].map((at) => new Date(2027, 0, 1, 0, Math.round(at * 60))), text = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
      return text.formatRange && to < 24 ? text.formatRange(a, b) : `${text.format(a)} to ${text.format(b)}`;
    }
    get events() { return [...this.children].filter((el) => el.localName === "button" && !el.dataset.ui); }
    build() {
      this.setAttribute("role", "group");
      this.hours = this.part("div", "hours", { "aria-hidden": "true" });
      this.line = this.part("div", "now", { "aria-hidden": "true" });
      this.prepend(this.hours);
      this.append(this.line);
      new MutationObserver((list) => { if (list.some((one) => one.type === "childList" && one.target === this || /^data-(start|end)$/.test(one.attributeName))) this.draw(); }).observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-start", "data-end"] });
      this.addEventListener("click", (e) => {
        if (e.target !== this) return;
        const at = this._from + (e.clientY - this.getBoundingClientRect().top - 12) / this.high, half = Math.floor(at * 2) / 2;
        if (half < this._from || half >= this._to) return;
        this.tell("slot", { time: `${String(Math.floor(half)).padStart(2, "0")}:${half % 1 ? "30" : "00"}`, date: this.day });
      });
      const tick = () => { if (this.isConnected && !doc.hidden) this.now(); setTimeout(tick, 30000); };
      setTimeout(tick, 30000);
      doc.addEventListener("visibilitychange", () => { if (!doc.hidden) this.now(); });
    }
    get day() { return this.date.slice(0, 10) || dayText(new Date()); }
    get high() { return parseFloat(getComputedStyle(this).getPropertyValue("--_hour")) || 72; }
    now() {
      const d = new Date(), at = d.getHours() + d.getMinutes() / 60;
      this.line.hidden = this.day !== dayText(d) || at < this._from || at > this._to;
      this.line.style.setProperty("--_at", at - this._from);
    }
    /** Brings a time to the upper part of the screen: "14:30", or the present. */
    show(time) {
      const d = new Date(), at = time ? SharedDayPlan.at(time) : d.getHours() + d.getMinutes() / 60, y = this.getBoundingClientRect().top + (Math.max(this._from, at) - this._from) * this.high;
      let box = this.parentElement;
      while (box && box !== doc.body && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
      if (!box || box === doc.body) box = doc.scrollingElement;
      box.scrollBy({ top: y - innerHeight * .3, behavior: calm.matches ? "instant" : "smooth" });
    }
    draw() {
      const all = this.events.map((el) => { const start = SharedDayPlan.at(el.dataset.start), end = SharedDayPlan.at(el.dataset.end); return { el, start, end: end > start ? end : end === 0 || end < start ? 24 : start + 1 }; });
      for (const { el, start } of all) el.style.display = Number.isNaN(start) ? "none" : "";
      const good = all.filter(({ start }) => !Number.isNaN(start)).sort((a, b) => a.start - b.start || b.end - a.end);
      const hour = (name, or) => { const text = this.getAttribute(name), at = SharedDayPlan.at(text); return Number.isNaN(at) ? parseFloat(text) >= 0 ? parseFloat(text) : or : at; };
      this._from = Math.max(0, Math.floor(Math.min(hour("from", 8), ...good.map((one) => one.start))));
      this._to = Math.min(24, Math.ceil(Math.max(hour("to", 18), this._from + 1, ...good.map((one) => one.end))));
      const n = this._to - this._from;
      this.style.setProperty("--_hours", n);
      this.setAttribute("aria-label", this.label || dayName(this.day, { weekday: "long", day: "numeric", month: "long" }));
      const name = new Intl.DateTimeFormat(undefined, { hour: "numeric" });
      this.hours.replaceChildren(...Array.from({ length: n + 1 }, (_, i) => { const row = doc.createElement("span"), text = doc.createElement("b"); row.style.setProperty("--_i", i); text.textContent = name.format(new Date(2027, 0, 1, this._from + i)).replace(/^\d\d$/, "$&:00"); row.append(text); return row; }));
      // Those that overlap stand side by side.
      let group = [], until = -1;
      const close = () => { const of = Math.max(1, ...group.map((one) => one.col + 1)); group.forEach(({ el }) => el.style.setProperty("--_of", of)); group = []; };
      for (const one of good) {
        if (one.start >= until) { close(); until = -1; }
        const taken = new Set(group.filter((other) => other.end > one.start).map((other) => other.col));
        one.col = 0;
        while (taken.has(one.col)) one.col++;
        group.push(one);
        until = Math.max(until, one.end);
        const { el, start, end } = one, long = end - start;
        el.type ||= "button";
        el.style.setProperty("--_col", one.col);
        el.style.setProperty("--_at", start - this._from);
        el.style.setProperty("--_long", long);
        el.dataset.when = SharedDayPlan.clock(start, end);
        el.toggleAttribute("data-short", long < .75);
        el.toggleAttribute("data-brief", long < 1);
        el.toggleAttribute("data-thin", long < .4 || long < .75 && taken.size > 0);
      }
      close();
      this.now();
    }
  }
  reflect(SharedDayPlan, ["label", "date", "from", "to"]);
  /* end day-plan */
  /* component */

  style("drape-day-plan", dayPlanStyle + `
ui-day-plan>button{border-radius:14px;box-shadow:0 0 0 2px var(--drape-page);padding-left:20px}
ui-day-plan>button::before{left:8px;top:9px;bottom:9px;width:5px;border-radius:3px}
ui-day-plan>button[data-short]::before{top:6px;bottom:6px}
ui-day-plan>button[data-tone="strong"]{--_bar:var(--drape-deep);box-shadow:inset 0 0 0 1.75px var(--drape-rim),0 3px 9px var(--drape-shade)}`);

  class DayPlan extends SharedDayPlan {}
  define("ui-day-plan", DayPlan);
})();
