/* Banava UI, Etch set. <ui-chat> 2.0.0. How to use it: spec/notes/chat.md */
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
  /* icons: warn */
  // Etch's icons: one fine, even line, open where a shape doesn't need closing. weight makes the line of
  // a chosen one heavier.
  const ICONS = {
    warn: '<path d="M12 3.5l9.5 17h-19zM12 9.5v5M12 17.3v.4"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.9) => ICONS[name]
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
  /* chat */
  // Messages as bubbles by sender, with the day, the time and what became of each. The app's own messages stay as they are;
  // the names, days and times between them are the component's.
  const chatStyle = `
ui-chat{display:flex;flex-direction:column;align-items:flex-start;gap:4px;color:var(--ui-ink);font:400 calc(var(--ui-text)*1.0625)/1.4 var(--ui-font);overflow-wrap:anywhere}
ui-chat>:not([data-ui]){--_face:${look.slot};position:relative;box-sizing:border-box;max-width:84%;min-height:44px;margin:0;padding:11px 16px;color:var(--ui-ink)}
ui-chat>:not([data-ui]) img{display:block;max-width:100%;height:auto;border-radius:${look.small}}
ui-chat>:not([data-ui]) :first-child{margin-top:0}
ui-chat>:not([data-ui]) :last-child{margin-bottom:0}
ui-chat>[data-from="me"]{align-self:flex-end}
ui-chat>[data-state="sending"]{opacity:.62}
ui-chat>[data-ui="day"]{align-self:center;margin:14px 0 8px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-chat>[data-ui="day"]:first-child{margin-top:0}
ui-chat>[data-ui="who"]{margin:10px 4px 1px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-chat>[data-ui="when"]{margin:1px 5px 9px;color:${look.quiet};font-size:14px;font-variant-numeric:tabular-nums}
ui-chat>[data-ui="when"][data-mine]{align-self:flex-end}
ui-chat>[data-ui="retry"]{all:unset;align-self:flex-end;position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;min-height:44px;margin:-4px 5px 3px;color:${look.bad};font:600 max(15px,calc(var(--ui-text)*.9375))/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-chat>[data-ui="retry"]::before{content:"";width:20px;height:20px;${SIGN}}
ui-chat>[data-ui="retry"]>u{text-decoration:underline 2px;text-underline-offset:4px}
ui-chat>[data-ui="retry"]:focus-visible{${look.focus};border-radius:${look.small}}
ui-chat>[data-ui="typing"]{--_face:${look.slot};position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:11px 18px}
ui-chat>[data-ui="typing"]>i{width:8px;height:8px;border-radius:50%;background:${look.quiet};animation:ui-chat-wait 1.2s calc(var(--_i)*.16s) infinite ease-in-out}
@keyframes ui-chat-wait{0%,60%,100%{transform:none;opacity:.45}30%{transform:translateY(-4px);opacity:1}}
@media (prefers-reduced-motion:reduce){ui-chat>[data-ui="typing"]>i{animation:none;opacity:.7}}`;

  class SharedChat extends UI {
    static observedAttributes = ["label", "typing"];
    get messages() { return [...this.children].filter((el) => !el.dataset.ui); }
    build() {
      this.setAttribute("role", "log");
      this._watch = new MutationObserver(() => this.draw());
      this.wait = this.part("span", "typing", { role: "status" });
      for (let i = 0; i < 3; i++) { const dot = doc.createElement("i"); dot.style.setProperty("--_i", i); this.wait.append(dot); }
      this.addEventListener("click", (e) => {
        const again = e.target.closest?.('[data-ui="retry"]');
        if (again) this.tell("retry", { message: again._for });
      });
    }
    /** Adds a message at the end and moves there, unless the person has scrolled up to read. */
    add({ from = "", text = "", time = "", state = "", name = "" } = {}) {
      const near = this.near, el = doc.createElement("p");
      el.textContent = text;
      Object.assign(el.dataset, { from }, time && { time }, state && { state }, name && { name });
      this.append(el);
      this.draw();
      look.arrive(el);
      if (near || from === "me") this.end();
      return el;
    }
    /** What scrolls these messages: this element, a panel, or the page. */
    get scroller() {
      for (let el = this; el && el !== doc.body; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
      return doc.scrollingElement || root;
    }
    /** Where that stands when the newest message is in view: at its end, unless a good deal more follows the chat. */
    get goal() {
      const box = this.scroller, most = box.scrollHeight - box.clientHeight;
      if (box === this) return most;
      const top = box === doc.scrollingElement ? 0 : box.getBoundingClientRect().top, end = this.getBoundingClientRect().bottom - top + box.scrollTop;
      return box.scrollHeight - end < box.clientHeight * .4 ? most : Math.min(most, Math.max(0, end - box.clientHeight + 170));
    }
    get near() { const box = this.scroller, off = this.goal - box.scrollTop; return off < 160 && off > box.clientHeight * -.6; }
    end(smooth = true) { this.scroller.scrollTo({ top: this.goal, behavior: smooth && !calm.matches ? "smooth" : "instant" }); }
    draw(name) {
      if (name === "label") { this.setAttribute("aria-label", this.label || "Messages"); return; }
      this._watch.disconnect();
      for (const el of [...this.children]) if (/^(day|who|when|retry)$/.test(el.dataset.ui)) el.remove();
      const put = (tag, kind, text, spot) => { const el = this.part(tag, kind); el.textContent = text; spot(el); return el; };
      const at = (el) => { const d = el.dataset.time ? new Date(el.dataset.time) : null; return d && !Number.isNaN(+d) ? d : null; }, date = (d) => dayText(d), today = date(new Date());
      let day = "", all = this.messages;
      const others = new Set(all.map((el) => el.dataset.from).filter((from) => from && from !== "me"));
      all.forEach((el, i) => {
        const time = at(el), before = all[i - 1], after = all[i + 1], from = el.dataset.from || "";
        const mine = time ? date(time) : day, turned = mine !== day;
        if (turned) put("span", "day", mine === today ? "Today" : mine === dayPlus(today, -1) ? "Yesterday" : dayName(mine, { weekday: "long", day: "numeric", month: "long" }), (part) => el.before(part));
        day = mine;
        const next = after && at(after), close = (a, b) => !a || !b || Math.abs(b - a) < 300000, first = turned || !before || before.dataset.from !== el.dataset.from || !close(at(before), time);
        const last = !after || after.dataset.from !== el.dataset.from || (next && date(next) !== day) || !close(time, next);
        el.toggleAttribute("data-first", first);
        el.toggleAttribute("data-last", last);
        if (first && from !== "me" && (el.dataset.name || others.size > 1)) put("span", "who", el.dataset.name || from, (part) => el.before(part));
        const state = el.dataset.state || "";
        if (state === "failed") {
          const again = put("button", "retry", "", (part) => el.after(part));
          again.innerHTML = "<span></span><u></u>";
          again.children[0].textContent = "Not sent.";
          again.children[1].textContent = "Try again";
          setIcon(again, "warn");
          again._for = el;
        } else if (last && (time || state)) {
          const clock = time ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(time) : "", said = { sending: "Sending", sent: "Sent", read: "Read" }[state] || "";
          const when = put("span", "when", from === "me" ? [said, clock].filter(Boolean).join(" ") : clock, (part) => el.after(part));
          when.toggleAttribute("data-mine", from === "me");
        }
      });
      const typing = this.typing;
      if (typing) {
        const near = this.near, fresh = !this.wait.isConnected;
        this.wait.setAttribute("aria-label", typing === "true" ? "Typing" : `${typing} is typing`);
        this.append(this.wait);
        if (fresh && this._drawn) { look.arrive(this.wait); if (near) this.end(); }
      } else this.wait.remove();
      this._drawn = true;
      this._watch.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ["data-state", "data-time", "data-from", "data-name"] });
    }
    mended() { this.draw(); }
  }
  reflect(SharedChat, ["label", "typing"]);
  /* end chat */
  /* component */

  // What they write has the line round it, closed; what you write is solid.
  style("etch-chat", chatStyle + `
ui-chat>:not([data-ui]){padding:10px 17px;border-radius:22px;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}
ui-chat>[data-last]:not([data-ui],[data-from="me"]){border-bottom-left-radius:5px}
ui-chat>[data-ui="typing"]{border-radius:22px;box-shadow:inset 0 0 0 2px var(--ui-ink-3);padding-inline:17px}
ui-chat>[data-from="me"]{background:var(--ui-primary);color:var(--ui-on-primary);box-shadow:none}
ui-chat>[data-from="me"][data-last]{border-bottom-right-radius:5px}
ui-chat>[data-ui="day"]{font:450 19px/1.2 ${big};color:var(--ui-ink)}`);

  class Chat extends SharedChat {}
  define("ui-chat", Chat);
})();
