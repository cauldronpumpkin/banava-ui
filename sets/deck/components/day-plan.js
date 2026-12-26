/* Banava UI, Deck set. <ui-day-plan> 1.0.0. How to use it: spec/notes/day-plan.md */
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
  // Deck's plates and motion. Everything is a thin plate with a crisp edge that lies on others: a face, a side a few
  // pixels deep, and the edge of the next plate under it. There are no soft shadows. A press pushes a plate down onto
  // the one below at once; letting go lets it spring back. What is chosen is the one dark plate (light, at night).
  // --deck-page is what a component lies on, --deck-slot a groove in it, --deck-top the face of a plate, --deck-side
  // and --deck-under what shows of the plates below, --deck-pick-side the side of a dark one.
  // --deck-quiet, -edge, -deep, -good, -warn and -bad are the theme's own colours, kept dark (at night: light) enough
  // to be read on all of these. (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { quiet: ["--ui-ink-2", ".43", ".82"], edge: ["--ui-ink-3", ".56", ".65"], deep: ["--ui-primary", ".46", ".82"], good: ["--ui-good", ".41", ".83"], warn: ["--ui-warn", ".43", ".83"], bad: ["--ui-bad", ".43", ".82"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--deck-${name}:${how(...from)}`).join(";");
  /** A plate under another: deep pixels lower and set in by in_ pixels each side, with its edge. */
  const slab = (side, edge, deep, in_) => `0 ${deep + in_}px 0 ${-in_}px ${side},0 ${deep + in_}px 0 ${1.25 - in_}px ${edge}`;
  const rim = (edge) => `inset 0 0 0 1.25px ${edge}`;
  const LIGHT = ["var(--deck-side)", "var(--deck-edge)"], NEXT = ["var(--deck-under)", "var(--deck-edge)"], DARK = ["var(--deck-pick-side)", "var(--deck-pick-side)"];
  // The same number of layers in each, so one turns into the other without a jump.
  const plates = {
    one: `${rim("var(--deck-edge)")},${slab(...LIGHT, 3, 2)}`, "one-down": `${rim("var(--deck-edge)")},${slab(...LIGHT, 0, 2)}`,
    two: `${rim("var(--deck-edge)")},${slab(...LIGHT, 3, 3)},${slab(...NEXT, 7, 7)}`, "two-down": `${rim("var(--deck-edge)")},${slab(...LIGHT, 0, 3)},${slab(...NEXT, 4, 7)}`,
    pick: `${rim("var(--ui-primary)")},${slab(...DARK, 3, 1.5)}`, "pick-down": `${rim("var(--ui-primary)")},${slab(...DARK, 0, 1.5)}`,
    main: `${rim("var(--ui-primary)")},${slab(...DARK, 3, 1.5)},${slab(...NEXT, 6, 5)}`, "main-down": `${rim("var(--ui-primary)")},${slab(...DARK, 0, 1.5)},${slab(...NEXT, 3, 5)}`,
  };
  style("deck", `
:where(:root){--deck-ease:cubic-bezier(.2,.85,.25,1);--deck-spring:cubic-bezier(.3,1.4,.5,1);--deck-page:var(--ui-bg);--deck-top:var(--ui-raised);--deck-well:var(--ui-raised);--deck-side:color-mix(in srgb,var(--ui-ink) 23%,var(--ui-surface));--deck-under:color-mix(in srgb,var(--ui-ink) 14%,var(--ui-surface));--deck-pick-side:color-mix(in srgb,var(--ui-primary) 48%,#000);${read((from) => `var(${from})`)};${Object.entries(plates).map(([name, text]) => `--deck-${name}:${text}`).join(";")}}
@supports (transition-timing-function:linear(0,1)){:where(:root){--deck-spring:linear(0,.104 6%,.321 12%,.552 18%,.747 24%,.889 30%,.989 37%,1.035 44%,1.046 51%,1.04 58%,1.026 66%,1.012 75%,1.002 86%,1)}}
${nights("--deck-top:color-mix(in srgb,var(--ui-ink) 6%,var(--ui-raised));--deck-well:var(--ui-bg);--deck-side:color-mix(in srgb,var(--ui-ink) 24%,var(--ui-surface));--deck-under:color-mix(in srgb,var(--ui-ink) 13%,var(--ui-surface));--deck-pick-side:color-mix(in srgb,var(--ui-primary) 66%,#000)")}
@supports (color:oklab(from red l a b)){:where(:root){${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`))}}
:where(ui-card){--deck-page:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-deck-panel]){--deck-page:var(--ui-raised)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-deck-panel]){--deck-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--deck-page))}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes deck-breathe{50%{opacity:.4}}
@keyframes deck-land{0%{translate:0 -9px;opacity:0}40%{opacity:1}}`);
  const EASE = "cubic-bezier(.2,.85,.25,1)";
  /** The spring of a plate that lands. Browsers before Chrome 113 get a curve that is close to it. */
  const SPRING = globalThis.CSS?.supports?.("transition-timing-function", "linear(0,1)") ? "linear(0,.104 6%,.321 12%,.552 18%,.747 24%,.889 30%,.989 37%,1.035 44%,1.046 51%,1.04 58%,1.026 66%,1.012 75%,1.002 86%,1)" : "cubic-bezier(.3,1.4,.5,1)";
  /** Where a finger last came down, so that what it calls up can come from there. */
  const finger = { x: 0, y: 0, time: -1e4 };
  addEventListener("pointerdown", (e) => Object.assign(finger, { x: e.clientX, y: e.clientY, time: performance.now() }), { capture: true, passive: true });
  const fresh = () => performance.now() - finger.time < 900;
  /** A plate is taken up off its pile and put down again. way names the property its place doesn't use. */
  const hop = (el, { high = 6, way = "translate", time = 340, delay = 0, pseudo } = {}) => {
    if (calm.matches || !el?.animate) return;
    const at = (y) => ({ [way]: way === "translate" ? `0 ${y}px` : `translateY(${y}px)` });
    el.animate([{ ...at(0), easing: "cubic-bezier(.2,.7,.4,1)" }, { ...at(-high), offset: .36, easing: "cubic-bezier(.5,0,.7,.6)" }, { ...at(0), offset: .8 }, { ...at(-high * .12), offset: .9 }, at(0)], { duration: time, delay, pseudoElement: pseudo });
  };
  /** Puts a plate in its place. The first time it is simply there; after that it is carried over and set down. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; } else hop(el, { way: "transform" });
  };
  /** Things are dealt one after the other and land. They can be tapped meanwhile. */
  const follow = (things, { by = -13, wait = 30, apart = 24, time = 380 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => {
      el.animate?.([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: time, delay: wait + i * apart, easing: SPRING, fill: "backwards" });
      el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 130, delay: wait + i * apart, fill: "backwards" });
    });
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
  const GIVE = "transition:translate .34s var(--deck-spring),box-shadow .2s var(--deck-ease),background .16s,color .16s", DOWN = "transition-duration:.05s,.05s,.05s,.05s", SHOWN = "outline:3px solid var(--deck-deep);outline-offset:4px";
  const look = {
    ac: "var(--deck-deep)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--deck-edge)", line: "var(--ui-line)", quiet: "var(--deck-quiet)",
    slot: "var(--deck-slot)", well: "var(--deck-well)", page: "var(--deck-page)", mid: "var(--deck-edge)", good: "var(--deck-good)", warn: "var(--deck-warn)", bad: "var(--deck-bad)",
    ease: "var(--deck-ease)", time: ".32s", round: "13px", small: "9px", strong: 680, plain: 450,
    title: (px) => `font:660 ${px}px/1.2 var(--ui-font);letter-spacing:-.02em`,
    figure: (px) => `font:660 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a light plate; chosen, it turns dark and stands a little higher. */
    key: (s, on) => `${s}{border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);color:var(--ui-ink);${GIVE}}${s}${on}{background:var(--ui-primary);box-shadow:var(--deck-pick);color:var(--ui-on-primary);font-weight:680;translate:0 -2px}${s}:active{translate:0 3px;box-shadow:var(--deck-one-down);${DOWN}}${s}${on}:active{box-shadow:var(--deck-pick-down)}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:12px;background:var(--ui-primary);box-shadow:var(--deck-main);color:var(--ui-on-primary);font-weight:640;${GIVE}}${s}:active{translate:0 3px;box-shadow:var(--deck-main-down);${DOWN}}${s}:focus-visible{${SHOWN};outline-offset:9px}`,
    /** A small control beside other things: a light plate. */
    knob: (s) => `${s}{border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);color:var(--ui-ink);${GIVE}}${s}:active{translate:0 3px;box-shadow:var(--deck-one-down);${DOWN}}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:11px;color:inherit;transition:translate .34s var(--deck-spring)}${s}:active{translate:0 3px;transition-duration:.05s}${s}:focus-visible{outline:3px solid var(--deck-deep);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. While you write, it comes up as a plate. */
    box: (s, busy, wrong) => `${s}{border-radius:12px;background:var(--deck-well);box-shadow:inset 0 0 0 1.5px var(--deck-edge),0 0 0 -4px var(--deck-pick-side);transition:box-shadow .26s var(--deck-ease)}${busy}{box-shadow:inset 0 0 0 2.25px var(--deck-deep),0 5px 0 -1.5px var(--deck-deep)}${wrong}{box-shadow:inset 0 0 0 2.25px var(--deck-bad),0 0 0 -4px var(--deck-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:14px;margin-bottom:5px;background:var(--ui-surface);box-shadow:var(--deck-one)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:14px;background:var(--deck-top);color:var(--ui-ink);box-shadow:var(--deck-two)}`,
    /** Something new comes in: it is dealt onto the pile and lands. */
    arrive: (el, time = 380, delay = 0) => follow([el], { by: -16, time, wait: delay }),
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 86 * Math.sin(t * 2 * Math.PI), 100 - 86 * Math.cos(t * 2 * Math.PI)], band: 18, thick: 25,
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

  style("deck-day-plan", dayPlanStyle + `
ui-day-plan>button{--_face:var(--deck-top);border-radius:10px;box-shadow:var(--deck-one);padding-left:18px;height:calc(var(--_long)*var(--_hour) - 6px);width:calc((100% - var(--_side))/var(--_of) - 5px);transition:translate .34s var(--deck-spring),box-shadow .2s}
ui-day-plan>button::before{left:7px;top:8px;bottom:8px;width:4px;border-radius:1.5px}
ui-day-plan>button[data-short]::before{top:6px;bottom:6px}
ui-day-plan>button[data-tone="strong"]{box-shadow:var(--deck-pick);padding-left:13px}
ui-day-plan>button:active{opacity:1;translate:0 3px;box-shadow:var(--deck-one-down);transition-duration:.05s}
ui-day-plan>button[data-tone="strong"]:active{box-shadow:var(--deck-pick-down)}
ui-day-plan>[data-ui="now"]::before{border-radius:3px}
@media (prefers-reduced-motion:reduce){ui-day-plan>button{transition:none}}`);

  class DayPlan extends SharedDayPlan {}
  define("ui-day-plan", DayPlan);
})();
