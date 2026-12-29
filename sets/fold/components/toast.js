/* Banava UI, Fold set. <ui-toast> 1.2.2. How to use it: spec/notes/toast.md */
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
  /* icons: check warn */
  // Fold's icons: straight cuts, square corners, and one shaded side where the paper turns away.
  const ICONS = {
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    warn: '<path d="M12 3.5L21 20H3zM12 9.5v5"/><path class="f" d="M10.9 15.9h2.2v2.2h-2.2z"/><path class="o" d="M12 3.5L21 20h-9z"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.9" stroke-linejoin="miter"><style>.o{fill:#000;fill-opacity:.3;stroke:none}.f{fill:#000;stroke:none}</style>${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name) => name ? el.style.setProperty("--_icon", icon(name)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* component */
  // A strip that stands up on the tab bar's edge and lies down again when it's done.
  style("fold-toast", `
ui-toast{--_f:15px;display:none;position:fixed;z-index:90;inset:auto 14px var(--ui-tab-bar-room,calc(20px + var(--safe-bottom,env(safe-area-inset-bottom,0px))));width:auto;max-width:460px;height:auto;margin:0 auto;box-sizing:border-box;border:0;border-radius:3px;overflow:hidden;align-items:center;gap:14px;min-height:58px;padding:0 30px 0 18px;background:${paper("var(--ui-ink)", "var(--ui-accent)")};color:var(--ui-bg);font:600 var(--ui-text)/1.3 var(--ui-font);transform-origin:50% 100%;touch-action:none;-webkit-user-select:none;user-select:none}
ui-toast[data-shown]{display:flex}
ui-toast>[data-ui="mark"]{flex:none;align-self:stretch;display:grid;place-items:center;width:50px;margin-left:-18px;background:var(--ui-good);color:#fff}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) ui-toast>[data-ui="mark"]{color:#04211f}}
:root[data-theme="dark"] ui-toast>[data-ui="mark"]{color:#04211f}
ui-toast[tone="bad"]>[data-ui="mark"]{background:var(--ui-bad)}
ui-toast>[data-ui="mark"]::before{content:"";width:26px;height:26px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-toast:not([tone])>[data-ui="mark"]{display:none}
ui-toast>[data-ui="text"]{flex:1;min-width:0;padding:10px 0}
ui-toast>[data-ui="action"]{all:unset;flex:none;box-sizing:border-box;min-height:46px;display:grid;place-items:center;padding:0 6px;font-weight:700;text-decoration:underline 3px;text-underline-offset:6px;text-decoration-color:var(--ui-accent);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-toast>[data-ui="action"]:active{opacity:.6}
ui-toast>[data-ui="action"]:focus-visible{outline:3px solid var(--ui-accent);outline-offset:-3px}
ui-toast:not([action])>[data-ui="action"],ui-toast[action=""]>[data-ui="action"]{display:none}
@media (prefers-reduced-motion:reduce){ui-toast>[data-ui]{transition:none}}`);

  class Toast extends UI {
    static observedAttributes = ["open", "label", "action", "tone"];
    build() {
      this.toggleAttribute("data-ui-live", true); // A sheet or dialog leaves this reachable.
      if (this.showPopover) this.popover = "manual";
      this.mark = this.part("span", "mark", { "aria-hidden": "true" });
      this.text = this.part("span", "text", { role: "status" });
      this.button = this.part("button", "action");
      this.append(this.mark, this.text, this.button);
      this.button.addEventListener("click", () => { this.tell("action"); this.close("action"); });
      let from = null, x = 0, y = 0;
      this.addEventListener("pointerdown", (e) => { clearTimeout(this._timer); if (!e.target.closest("button")) from = { x: e.clientX, y: e.clientY }; });
      this.addEventListener("pointermove", (e) => {
        if (!from) return;
        x = e.clientX - from.x;
        y = Math.max(-6, e.clientY - from.y);
        if (Math.hypot(x, y) > 6) this.setPointerCapture?.(e.pointerId);
        this.style.transform = Math.abs(x) > y ? `translateX(${x}px)` : `translateY(${y}px)`;
      });
      const up = () => {
        const at = this.style.transform;
        this.style.transform = "";
        const far = from && (Math.abs(x) > 70 || y > 26);
        from = null; x = y = 0;
        if (far) this.close("swipe", at);
        else { if (at) this.animate?.([{ transform: at }, { transform: "none" }], { duration: calm.matches ? 0 : 300, easing: "ease-out" }); this.wait(); }
      };
      this.addEventListener("pointerup", up);
      this.addEventListener("pointercancel", up);
      this.addEventListener("focusin", () => clearTimeout(this._timer));
      this.addEventListener("focusout", () => this.wait());
    }
    /** toast.show("Deleted", { action: "Undo" }); an open one changes to the new words. */
    show(label = this.label, { action = "", tone = "" } = {}) {
      this.label = label;
      if (action) this.action = action; else this.removeAttribute("action");
      if (tone) this.tone = tone; else this.removeAttribute("tone");
      this._again = this.open;
      if (this.open) this.draw("open"); else this.open = true;
    }
    close(why = "app", at) { this._why = why; this._at = at; this.open = false; }
    wait() {
      clearTimeout(this._timer);
      if (this.open) this._timer = setTimeout(() => this.close("time"), this.action ? 7000 : 3600 + this.label.length * 30);
    }
    draw(name) {
      setIcon(this.mark, this.tone === "bad" ? "warn" : "check");
      this.button.textContent = this.action;
      if (this._shown) this.text.textContent = this.label;
      if (name && name !== "open") return;
      const move = (frames, options) => { this._move?.cancel(); return this._move = calm.matches || !this.animate ? null : this.animate(frames, options); };
      const turn = (deg) => `perspective(700px) rotateX(${deg}deg)`;
      if (this.open) {
        if (this._shown && !this._again) return;
        this._leaving = null;
        this.toggleAttribute("data-shown", true);
        // Shown again each time, so it is in front of whatever opened since.
        try { this.hidePopover?.(); } catch { /* wasn't shown */ }
        try { this.showPopover?.(); } catch { /* already in front */ }
        // It ends short of a floating button instead of lying on it.
        this._move?.cancel();
        this.style.right = "";
        const mine = this.getBoundingClientRect();
        const fab = doc.elementsFromPoint?.(mine.right - 34, mine.top + mine.height / 2).find((el) => el.closest("ui-fab"))?.getBoundingClientRect();
        if (fab && fab.left > mine.left + 160) this.style.right = `${root.clientWidth - fab.left + 12}px`;
        const fresh = !this._shown;
        this._shown = true;
        this._again = false;
        this.text.textContent = this.label; // After it shows, so screen readers read it out.
        move([{ transform: turn(fresh ? 90 : 60) }, { transform: turn(0) }], { duration: fresh ? 500 : 420, easing: curve("spring") });
        this.wait();
      } else if (this._shown) {
        clearTimeout(this._timer);
        const why = this._why || "app", at = this._at;
        this._why = this._at = undefined;
        this._shown = false;
        const done = this._leaving = () => {
          if (this._leaving !== done) return;
          this._leaving = null;
          try { this.hidePopover?.(); } catch { /* already hidden */ }
          this.toggleAttribute("data-shown", false);
          this.text.textContent = "";
        };
        const aside = at?.startsWith("translateX");
        const leaving = move(aside ? [{ transform: at, opacity: 1 }, { transform: `translateX(${at.includes("-") ? -110 : 110}%)`, opacity: 0 }] : [{ transform: `${at || "translateY(0px)"} ${turn(0)}` }, { transform: `${at || "translateY(0px)"} ${turn(90)}` }], { duration: 200, easing: "ease-in", fill: "forwards" });
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
        this.tell("close", { why });
      }
    }
  }
  reflect(Toast, ["label", "action", "tone"], ["open"]);
  define("ui-toast", Toast);
})();
