/* Banava UI, Drift set. <ui-date> 1.3.1. How to use it: spec/notes/date.md */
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
  // Drift's own motion.
  style("drift", `
:where(:root){--drift-spring:cubic-bezier(.3,1.4,.5,1);--drift-glide:cubic-bezier(.2,.9,.25,1)}
@supports (transition-timing-function:linear(0,1)){:where(:root){--drift-spring:linear(0,.083,.269,.486,.689,.852,.968,1.04,1.075,1.084,1.076,1.06,1.042,1.025,1.012,1.002,.996,.994,.993,.994,.995,.997,1);--drift-glide:linear(0,.053,.176,.327,.479,.616,.732,.825,.895,.945,.979,1,1.013,1.018,1.02,1.019,1.016,1.013,1.01,1.008,1.005,1.003,1)}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_b{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_h{syntax:"<length-percentage>";inherits:true;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}`);
  /* end motion */
  /* icons: today clock left right close */
  const ICONS = {
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    right: '<path d="M9.5 6l6 6-6 6"/>',
    today: '<rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
    clock: '<circle cx="12" cy="12" r="8.25"/><path d="M12 7.5V12l3 2"/>',
    left: '<path d="M14.5 6l-6 6 6 6"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name) => name ? el.style.setProperty("--_icon", icon(name)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* over */
  // Brings something over the page and takes it away again. pose() is where it waits, as a transform.
  const curve = (name) => getComputedStyle(root).getPropertyValue(`--drift-${name}`).trim() || "ease-out";
  const over = (el, { pose, fade = false, time = 560, ease = "glide", dismiss }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 260, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
    };
    return {
      get shown() { return !!end; },
      show() {
        if (end) return;
        gone?.();
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = layer(el, dismiss);
        el.scrollTop = 0;
        go([{ transform: pose(), opacity: fade ? 0 : 1 }, ...(fade ? [{ opacity: 1, offset: .3 }] : []), { transform: "none", opacity: 1 }], { duration: time, easing: curve(ease) });
        shade(0, 1);
        el.focus({ preventScroll: true });
      },
      hide(why, from = "none") {
        if (!end) return;
        end(why === "back");
        end = null;
        const done = gone = () => {
          if (gone !== done) return;
          gone = null;
          el.style.transform = "";
          try { el.hidePopover?.(); } catch { /* already hidden */ }
          el.toggleAttribute("data-shown", false);
          dim?.cancel();
        };
        const leaving = go([{ transform: from, opacity: 1 }, { transform: pose(), opacity: fade ? 0 : 1 }], { duration: fade ? 180 : 260, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 480, easing: curve("glide") }); },
      hold() { move?.cancel(); },
    };
  };
  /* end over */
  /* panel */
  // A panel that slides up from the bottom, with a title, a close button and a header to pull.
  style("drift-panel", `
[data-ui-panel]{display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 28px);max-height:calc(100dvh - var(--safe-top,0px) - 28px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));padding:0 20px 22px;overflow:hidden auto;overscroll-behavior:contain;border-radius:34px 34px 0 0;corner-shape:superellipse(1.4) superellipse(1.4) round round;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:inset 0 1px 0 rgb(255 255 255/.1),0 60px 0 var(--ui-raised),0 -20px 60px -10px rgb(0 0 0/.25);outline:0}
[data-ui-panel][data-shown]{display:block}
${veil("[data-ui-panel]","rgb(10 10 9/.46)")}
[data-ui="panel-head"]:not(#_){position:sticky;z-index:2;top:0;display:flex;align-items:center;gap:12px;margin:0 -20px 6px;padding:26px 16px 10px 24px;background:var(--ui-raised);touch-action:none;cursor:grab}
[data-ui="panel-head"]:not(#_)::before{content:"";position:absolute;top:10px;left:50%;width:38px;height:5px;margin-left:-19px;border-radius:3px;background:var(--ui-ink);opacity:.18;transition:scale .4s var(--drift-spring)}
[data-ui="panel-head"]:not(#_):active::before{scale:1.3 1}
[data-ui="panel-title"]:not(#_){flex:1;min-width:0;margin:0;font:650 23px/1.2 var(--ui-font);letter-spacing:-.025em;color:var(--ui-ink)}
[data-ui="panel-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ui-fill);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .5s var(--drift-spring)}
[data-ui="panel-close"]:not(#_)::before{content:"";width:20px;height:20px;background:var(--ui-ink-2);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="panel-close"]:not(#_)::after{content:"";position:absolute;inset:-4px}
[data-ui="panel-close"]:not(#_):active{scale:.88;transition-duration:.12s}
[data-ui="panel-close"]:not(#_):focus-visible{outline:3px solid var(--ui-accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){[data-ui="panel-head"]:not(#_)::before,[data-ui="panel-close"]:not(#_){transition:none}}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "panel-head");
    const title = make("h2", "panel-title");
    const close = make("button", "panel-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close");
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-ui-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { pose: () => `translateY(${el.offsetHeight + 40}px)`, dismiss });
    let from = null, last = 0, time = 0, speed = 0, pull = 0;
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.button) return;
      from = { y: e.clientY, id: e.pointerId };
      last = e.clientY; time = e.timeStamp; speed = 0;
      head.setPointerCapture?.(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      speed = (e.clientY - last) / Math.max(1, e.timeStamp - time);
      last = e.clientY; time = e.timeStamp;
      const y = e.clientY - from.y;
      pull = y > 0 ? y : y / 8;
      motion.hold();
      el.style.transform = `translateY(${pull}px)`;
    });
    const up = (e) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      el.style.transform = "";
      if (e.type === "pointerup" && (speed > .5 || pull > el.offsetHeight * .35)) return dismiss("drag");
      if (pull) motion.settle(`translateY(${pull}px)`);
      pull = 0;
    };
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    return {
      get shown() { return motion.shown; },
      name(text) { title.textContent = text; el.setAttribute("aria-label", text || "Panel"); },
      show() { motion.show(); },
      hide(why) { const at = pull; pull = 0; motion.hide(why, at ? `translateY(${at}px)` : "none"); },
    };
  };
  /* end panel */
  /* month */
  // A month of days. The chosen day sits on a dark pill that stretches to the next one you pick.
  style("drift-month", `
[data-ui="month"]:not(#_){display:block;color:var(--ui-ink);font:500 15px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-ui="month-head"]:not(#_){display:flex;align-items:center;gap:4px;margin:0 0 10px 12px}
[data-ui="month-name"]:not(#_){flex:1;font:650 18px/1.2 var(--ui-font);letter-spacing:-.02em}
[data-ui="month-turn"]:not(#_){all:unset;display:grid;place-items:center;width:44px;height:44px;border-radius:15px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .5s var(--drift-spring),background .2s}
[data-ui="month-turn"]:not(#_)::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="month-turn"]:not(#_):active{scale:.88;background:var(--ui-fill);transition-duration:.12s}
[data-ui="month-turn"]:not(#_):disabled{opacity:.25;pointer-events:none}
[data-ui="month-week"]:not(#_),[data-ui="month-days"]:not(#_),[data-ui="month-pill"]:not(#_){display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-ui="month-week"]:not(#_)>span{padding:4px 0 8px;text-align:center;color:var(--ui-ink-2);font-size:12px;font-weight:600}
[data-ui="month-grid"]:not(#_){position:relative}
[data-ui="month-days"]:not(#_){grid-auto-rows:44px}
[data-ui="month-days"]:not(#_)>button{all:unset;position:relative;display:grid;place-items:center;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-ui="month-days"]:not(#_)>button[data-out]{color:var(--ui-ink-2);opacity:.45}
[data-ui="month-days"]:not(#_)>button:disabled{opacity:.22;pointer-events:none}
[data-ui="month-days"]:not(#_)>button[aria-current]{font-weight:700;color:var(--ui-ink)}
[data-ui="month-days"]:not(#_)>button[aria-current]::before{content:"";position:absolute;inset:4px calc(50% - 18px);border:1.5px solid var(--ui-ink-3);border-radius:13px}
[data-ui="month-days"]:not(#_)>button:focus-visible{outline:3px solid var(--ui-accent);outline-offset:-1px;border-radius:14px}
[data-ui="month-days"]:not(#_)>button[data-mark]::after,[data-ui="month-pill"]:not(#_)>i[data-mark]::after{content:"";position:absolute;bottom:7px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--ui-accent)}
[data-ui="month-pill"]:not(#_){position:absolute;inset:0;grid-auto-rows:44px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650;pointer-events:none;clip-path:inset(var(--_t) var(--_r) var(--_b) var(--_l) round 14px);transition:--_l .34s var(--drift-glide),--_r .34s var(--drift-glide),--_t .34s var(--drift-glide),--_b .34s var(--drift-glide),opacity .2s}
[data-ui="month-pill"]:not(#_)[data-x="right"]{transition-duration:.52s,.3s,.34s,.34s,.2s}
[data-ui="month-pill"]:not(#_)[data-x="left"]{transition-duration:.3s,.52s,.34s,.34s,.2s}
[data-ui="month-pill"]:not(#_)>i{position:relative;display:grid;place-items:center;font-style:normal}
[data-ui="month-pill"]:not(#_)>i::before{content:attr(data-text)}
@media (prefers-reduced-motion:reduce){[data-ui="month-pill"]:not(#_),[data-ui="month-turn"]:not(#_){transition:none!important}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), pill = make("div", "month-pill");
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); pill.setAttribute("aria-hidden", "true"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(days, pill); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = null;
    const shift = (by) => { const d = readDay(shown); d.setMonth(d.getMonth() + by); turn(isoDay(d).slice(0, 7)); };
    back.addEventListener("click", () => shift(-1));
    next.addEventListener("click", () => shift(1));
    days.addEventListener("click", (e) => { const day = e.target.closest("button"); if (day) pick(day.dataset.day); });
    days.addEventListener("keydown", (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
      const on = e.target.dataset.day;
      if (!by || !on) return;
      e.preventDefault();
      const d = readDay(on);
      d.setDate(d.getDate() + by);
      if (isoDay(d).slice(0, 7) !== shown) turn(isoDay(d).slice(0, 7));
      const to = days.querySelector(`[data-day="${isoDay(d)}"]:not(:disabled)`);
      if (to) { days.querySelector('[tabindex="0"]')?.setAttribute("tabindex", -1); to.tabIndex = 0; to.focus(); }
    });
    let from = null;
    days.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; });
    days.addEventListener("pointerup", (e) => {
      if (!from) return;
      const x = e.clientX - from.x, y = e.clientY - from.y;
      from = null;
      if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y) * 1.5) return;
      const eat = (c) => c.stopImmediatePropagation();
      days.addEventListener("click", eat, { capture: true, once: true });
      setTimeout(() => days.removeEventListener("click", eat, true), 60);
      const button = x < 0 ? next : back;
      if (!button.disabled) shift(x < 0 ? 1 : -1);
    });
    return () => {
      const { value = "", month, min = "", max = "", marks = [] } = state();
      const today = isoDay(new Date());
      const now = (month || value || today).slice(0, 7);
      const first = readDay(now);
      const moved = shown && shown !== now ? (now > shown ? 1 : -1) : 0;
      const same = shown === now;
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const focus = days.contains(doc.activeElement) ? doc.activeElement.dataset.day : "";
      const at = list.findIndex((d) => isoDay(d) === value);
      const rest = at >= 0 ? at : Math.max(lead, list.findIndex((d) => isoDay(d) === today));
      days.replaceChildren(...list.map((d, i) => {
        const day = doc.createElement("button"), iso = isoDay(d);
        day.type = "button"; day.dataset.day = iso; day.textContent = d.getDate();
        day.setAttribute("aria-label", spoken.format(d));
        day.toggleAttribute("data-out", d.getMonth() !== first.getMonth());
        day.toggleAttribute("data-mark", marks.includes(iso));
        if (iso === today) day.setAttribute("aria-current", "date");
        day.setAttribute("aria-pressed", i === at);
        day.disabled = (min && iso < min.slice(0, 10)) || (max && iso > max.slice(0, 10));
        day.tabIndex = i === rest ? 0 : -1;
        return day;
      }));
      pill.replaceChildren(...list.map((d) => { const i = doc.createElement("i"); i.dataset.text = d.getDate(); i.toggleAttribute("data-mark", marks.includes(isoDay(d))); return i; }));
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const place = () => {
        const col = at % 7, row = Math.floor(at / 7);
        pill.dataset.x = !spot || spot.col === col ? "" : col > spot.col ? "right" : "left";
        pill.style.setProperty("--_l", `calc(${(col + .5) / 7 * 100}% - 20px)`);
        pill.style.setProperty("--_r", `calc(${(6.5 - col) / 7 * 100}% - 20px)`);
        pill.style.setProperty("--_t", `${row * 44 + 2}px`);
        pill.style.setProperty("--_b", `${(rows - 1 - row) * 44 + 2}px`);
        spot = { col, row };
      };
      if (at < 0) { pill.style.opacity = 0; spot = null; }
      else {
        // Appear in place on a new month; travel only within one that was already showing.
        if (!spot || !same) { pill.style.transition = "none"; place(); pill.getBoundingClientRect(); pill.style.transition = ""; } else place();
        pill.style.opacity = 1;
      }
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) grid.animate([{ transform: `translateX(${moved * 28}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.25,1)" });
    };
  };
  /* end month */
  /* component */

  style("drift-date", `
ui-date{position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-date>[data-ui="box"]{position:absolute;top:0;left:0;right:0;height:58px;border-radius:18px;corner-shape:superellipse(1.4);background:var(--ui-fill);pointer-events:none;transition:scale .5s var(--drift-spring),box-shadow .2s}
ui-date:active>[data-ui="box"]{scale:.985}
ui-date[error]:not([error=""])>[data-ui="box"]{box-shadow:inset 0 0 0 2px var(--ui-bad)}
ui-date>[data-ui="label"]{position:absolute;top:9px;left:17px;right:50px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink-2);font:500 calc(var(--ui-text)*.78)/1.25 var(--ui-font);pointer-events:none}
ui-date[error]:not([error=""])>[data-ui="label"]{color:var(--ui-bad)}
ui-date>[data-ui="sign"]{position:absolute;top:18px;right:15px;width:22px;height:22px;background:var(--ui-ink-2);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-date>[data-ui="help"]{margin:7px 17px 0;color:var(--ui-ink-2);font-size:calc(var(--ui-text)*.85)}
ui-date>[data-ui="help"]:empty{display:none}
ui-date[error]:not([error=""])>[data-ui="help"]{color:var(--ui-bad);font-weight:500}
@media (prefers-reduced-motion:reduce){ui-date>[data-ui="box"]{transition:none}}

ui-date>input{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:58px;color:transparent!important;caret-color:transparent;font:500 max(16px,var(--ui-text))/1.35 var(--ui-font);cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-date>input::-webkit-calendar-picker-indicator,ui-date>input::-webkit-datetime-edit{opacity:0;pointer-events:none}
ui-date>input:focus-visible{outline:3px solid var(--ui-accent);outline-offset:1px;border-radius:18px}
ui-date>[data-ui="shown"]{position:absolute;top:25px;left:17px;right:46px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 max(16px,var(--ui-text))/1.35 var(--ui-font);pointer-events:none}
ui-date>[data-ui="shown"][data-none]{color:var(--ui-ink-2)}
[data-ui="wheels"]:not(#_){position:relative;display:flex;justify-content:center;gap:4px;height:176px;margin:6px 0 0;font:600 24px/44px var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
[data-ui="wheels"]:not(#_)::before{content:"";position:absolute;inset:66px 0;border-radius:16px;corner-shape:superellipse(1.4);background:var(--ui-fill)}
[data-ui="wheel"]:not(#_){position:relative;width:84px;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;padding:66px 0;text-align:center;-webkit-mask:linear-gradient(transparent,#000 40%,#000 60%,transparent);mask:linear-gradient(transparent,#000 40%,#000 60%,transparent);outline:0}
[data-ui="wheel"]:not(#_)::-webkit-scrollbar{display:none}
[data-ui="wheel"]:not(#_)>span{display:block;height:44px;scroll-snap-align:center;cursor:pointer}
[data-ui="wheel"]:not(#_):focus-visible{outline:3px solid var(--ui-accent);outline-offset:-3px;border-radius:16px}
[data-ui="date-foot"]:not(#_){display:grid;grid-template-columns:1fr 1.5fr;gap:10px;margin-top:18px}
[data-ui="date-foot"]:not(#_)>button{all:unset;box-sizing:border-box;height:52px;border-radius:18px;corner-shape:superellipse(1.4);text-align:center;font:600 var(--ui-text)/1 var(--ui-font);letter-spacing:-.01em;background:var(--ui-fill);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:scale .5s var(--drift-spring)}
[data-ui="date-foot"]:not(#_)>button:last-child{background:var(--ui-primary);color:var(--ui-on-primary)}
[data-ui="date-foot"]:not(#_)>button:active{scale:.965;transition-duration:.14s}
[data-ui="date-foot"]:not(#_)>button:focus-visible{outline:3px solid var(--ui-accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){[data-ui="date-foot"]:not(#_)>button{transition:none}}`);

  const two = (n) => String(n).padStart(2, "0");
  class DatePick extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error"];
    get input() { return this.querySelector(":scope>input"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.labelText = this.part("span", "label", { "aria-hidden": "true" });
      this.shown = this.part("span", "shown", { "aria-hidden": "true" });
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box);
      this.append(this.labelText, this.shown, this.sign, this.help);
      this.wire();
    }
    mended() { this.wire(); }
    /** The app's own <input> stays and holds the value. Read-only keeps the phone's picker away. */
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      this.kind = input.type === "time" ? "time" : /datetime/.test(input.type) ? "both" : "date";
      setIcon(this.sign, this.kind === "time" ? "clock" : "today");
      this.panel?.hide("app");
      this.sheet?.remove();
      this.sheet = this.panel = this.view = this.spin = null;
      input.readOnly = true;
      input.addEventListener("click", (e) => { e.preventDefault(); this.show(); });
      input.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); this.show(); } });
      for (const type of ["input", "change"]) input.addEventListener(type, () => this.draw());
      input.form?.addEventListener("reset", () => setTimeout(() => this.draw()));
      const real = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      Object.defineProperty(input, "value", { configurable: true, get() { return real.get.call(this); }, set: (text) => { real.set.call(input, text); this.draw(); } });
    }
    show() {
      const input = this.input;
      if (input.disabled || this.panel?.shown) return;
      const now = new Date(Math.round(Date.now() / 3e5) * 3e5); // The nearest five minutes.
      const [day, time] = this.kind === "time" ? ["", input.value] : input.value.split("T");
      this.day = day || isoDay(now);
      this.month = this.day.slice(0, 7);
      this.time = time?.slice(0, 5) || `${two(now.getHours())}:${two(now.getMinutes())}`;
      if (!this.sheet) this.make();
      doc.body.append(this.sheet);
      this.panel.name(this.label);
      this.view?.();
      this.clear.textContent = input.required ? "Cancel" : "Clear";
      this.panel.show();
      this.spin?.();
    }
    make() {
      const input = this.input;
      this.sheet = doc.createElement("div");
      const inside = doc.createElement("div");
      this.sheet.append(inside);
      if (this.kind !== "time") this.view = monthView(inside, () => ({ value: this.day, month: this.month, min: input.min, max: input.max }), (day) => { this.day = day; this.month = day.slice(0, 7); this.view(); }, (month) => { this.month = month; this.view(); });
      if (this.kind !== "date") this.wheels(inside);
      const foot = this.part("div", "date-foot");
      this.clear = this.part("button", "clear");
      const done = this.part("button", "done");
      done.textContent = "Done";
      this.clear.addEventListener("click", () => { if (!input.required) this.keep(""); this.panel.hide("button"); });
      done.addEventListener("click", () => {
        this.keep({ date: this.day, time: this.time, both: `${this.day}T${this.time}` }[this.kind]);
        this.panel.hide("choice");
      });
      foot.append(this.clear, done);
      this.sheet.append(foot);
      this.panel = panel(this.sheet, (why) => this.panel.hide(why));
    }
    keep(value) {
      const input = this.input;
      if (input.value === value) return;
      input.value = value;
      for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
    }
    wheels(host) {
      const half = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
      const step = Math.max(1, Math.round((parseFloat(this.input.step) || 300) / 60));
      const box = this.part("div", "wheels");
      const lists = [
        half ? ["Hour", Array.from({ length: 12 }, (_, i) => String(i || 12))] : ["Hour", Array.from({ length: 24 }, (_, i) => two(i))],
        ["Minute", Array.from({ length: Math.ceil(60 / step) }, (_, i) => two(i * step))],
      ];
      if (half) lists.push(["Half of the day", ["AM", "PM"]]);
      const wheels = lists.map(([name, items]) => {
        const wheel = this.part("div", "wheel", { role: "listbox", "aria-label": name, tabindex: 0 });
        items.forEach((text) => { const el = doc.createElement("span"); el.textContent = text; wheel.append(el); });
        wheel.addEventListener("click", (e) => { const i = [...wheel.children].indexOf(e.target); if (i >= 0) wheel.scrollTo({ top: i * 44, behavior: calm.matches ? "auto" : "smooth" }); });
        wheel.addEventListener("scroll", () => read(), { passive: true });
        wheel.addEventListener("keydown", (e) => { const by = { ArrowDown: 44, ArrowUp: -44 }[e.key]; if (by) { e.preventDefault(); wheel.scrollBy({ top: by }); } });
        box.append(wheel);
        return wheel;
      });
      const at = (i) => Math.min(wheels[i].children.length - 1, Math.max(0, Math.round(wheels[i].scrollTop / 44)));
      const read = () => {
        if (this._setting) return;
        const h = half ? at(0) + (at(2) ? 12 : 0) : at(0);
        this.time = `${two(h)}:${two(at(1) * step)}`;
      };
      this.spin = () => {
        this._setting = true;
        const [h, m] = this.time.split(":").map(Number);
        wheels[0].scrollTop = (half ? h % 12 : h) * 44;
        wheels[1].scrollTop = Math.round(m / step) * 44;
        if (half) wheels[2].scrollTop = h >= 12 ? 44 : 0;
        requestAnimationFrame(() => requestAnimationFrame(() => { this._setting = false; read(); }));
      };
      host.append(box);
    }
    draw() {
      const input = this.input;
      this.labelText.textContent = this.label;
      if (!input) return;
      input.setAttribute("aria-label", this.label);
      input.setAttribute("aria-invalid", !!this.error);
      this.help.textContent = this.error || this.hint;
      const text = input.value;
      let words = this.kind === "time" ? "Pick a time" : "Pick a date";
      if (text) {
        const [day, time] = this.kind === "time" ? ["2000-01-01", text] : text.split("T");
        const at = readDay(day);
        if (time) at.setHours(...time.split(":").map(Number));
        const year = Math.abs(at - Date.now()) < 300 * 864e5 ? undefined : "numeric"; // Only when it could be mistaken.
        words = new Intl.DateTimeFormat(undefined, { ...(this.kind !== "time" && { weekday: "short", day: "numeric", month: "short", year }), ...(this.kind !== "date" && { hour: "numeric", minute: "2-digit" }) }).format(at);
      }
      this.shown.textContent = words;
      this.shown.toggleAttribute("data-none", !text);
    }
  }
  reflect(DatePick, ["label", "hint", "error"]);
  define("ui-date", DatePick);
})();
