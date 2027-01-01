/* Banava UI, Cove set. <ui-date> 1.0.3. How to use it: spec/notes/date.md */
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
  // Cove's surfaces and motion. A pale page with flat grey cards in it, and white pieces in those: circles and capsules.
  // No shadows. Where a round piece sits at the edge of a card or a picture, a bay is cut out for it. What is chosen is
  // black (light, at night) and swells where it is, from a circle to a capsule; nothing glides from place to place.
  // --cove-page is what a component lies on, --cove-top a piece on it: grey on the page, white in a card.
  // --cove-slot is a groove, --cove-rest data that isn't chosen, --cove-data the calm colour of figures and lines: far from
  // the accent on the colour wheel, and weak. The accent itself is kept for the one main action and for what is new.
  // --cove-live is the accent, kept strong enough for a small dot or line; -strong, -quiet, -edge, -good, -warn and -bad are
  // the theme's own colours, kept dark (at night: light) enough to be read on all of these. (Mixed in OKLab: in OKLCH a
  // nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const reads = { live: ["--ui-accent", ".64", ".74"], strong: ["--ui-primary", ".46", ".82"], quiet: ["--ui-ink-2", ".475", ".77"], edge: ["--ui-ink-3", ".59", ".64"], good: ["--ui-good", ".43", ".81"], warn: ["--ui-warn", ".43", ".82"], bad: ["--ui-bad", ".47", ".78"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--cove-${name}:${how(...from)}`).join(";");
  const arrow = (colour) => `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="' + colour + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.500 17.500l11-11M8.500 6.500h9v9"/></svg>')}")`;
  style("cove", `
:where(:root){--cove-ease:cubic-bezier(.2,.75,.15,1);--cove-even:cubic-bezier(.45,0,.2,1);--cove-high:0 18px 50px -18px rgb(var(--ui-shade)/.3);--cove-up:#fff;--cove-go:${arrow("#141414")};--cove-arrow:var(--cove-go);--cove-piece:var(--cove-up);--cove-page:var(--ui-bg);--cove-top:var(--ui-surface);--cove-data:#2f6e8a;${read((from) => `var(${from})`)}}
${nights("--cove-high:0 24px 60px -16px #000;--cove-up:color-mix(in srgb,var(--ui-ink) 11%,var(--ui-surface));--cove-data:#86bdd4;--cove-arrow:" + arrow("#f5f5f2"))}
@supports (color:oklch(from red l c h)){:where(:root){--cove-data:oklch(from var(--ui-accent) .5 min(c*.42,.075) calc(h + 187));${read((from, day) => `oklab(from var(${from}) min(l,${day}) a b)`)}}${nights(`--cove-data:oklch(from var(--ui-accent) .77 min(c*.45,.07) calc(h + 187));${read((from, day, night) => `oklab(from var(${from}) max(l,${night}) a b)`)}`)}}
:where(ui-card,ui-sheet,ui-dialog,[data-cove-panel]){--cove-page:var(--ui-surface);--cove-top:var(--cove-up);--cove-piece:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-cove-panel]){--cove-page:var(--ui-raised)}
:where(ui-card,ui-sheet,ui-dialog,[data-cove-panel]) :where(ui-card){--cove-page:var(--cove-up);--cove-top:var(--ui-surface);--cove-piece:var(--cove-up)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-cove-panel]){--cove-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--cove-page));--cove-rest:color-mix(in srgb,var(--ui-ink) 25%,var(--cove-page))}
:where(body){word-spacing:.07em}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes cove-breathe{50%{opacity:.4}}
@keyframes cove-grow{0%{scale:.3;opacity:0}}
@keyframes cove-swell{0%{clip-path:inset(0 calc(100% - var(--_from,52px)) 0 0 round 60px);opacity:0}25%{opacity:1}100%{clip-path:inset(0 round 60px)}}
[data-cove-count]{display:inline-block;position:relative;-webkit-text-fill-color:transparent}
[data-cove-count]::after{content:attr(data-cove-count);position:absolute;inset:0;white-space:nowrap;-webkit-text-fill-color:currentColor}`);
  const EASE = "cubic-bezier(.2,.75,.15,1)", EVEN = "cubic-bezier(.45,0,.2,1)";
  /** Where a finger last came down and on what, so that what it calls up can grow out of that. */
  const finger = { x: 0, y: 0, time: -1e4, box: null };
  addEventListener("pointerdown", (e) => Object.assign(finger, { x: e.clientX, y: e.clientY, time: performance.now(), box: e.target.closest?.('button,[role="button"],ui-select,ui-date,ui-row,ui-chip')?.getBoundingClientRect() }), { capture: true, passive: true });
  const fresh = () => performance.now() - finger.time < 900;
  /** How wide the words in an element are, also while they are cut off or their screen is still growing. */
  const wordsWide = (el) => { const line = doc.createRange(); line.selectNodeContents(el); return Math.ceil(line.getBoundingClientRect().width / (el.getBoundingClientRect().width / el.offsetWidth || 1)); };
  /** One of several circles is open: it is as wide as its words, the others show just their icon. The first time without a move. */
  const swell = (host, all, at, side, room = Infinity) => {
    const first = !host._swelled;
    all.forEach((one, i) => {
      if (!one.dataset.icon) return;
      const words = wordsWide(one), wide = i === at ? Math.min(room, side + words + side * .32) : side;
      if (first) one.style.transition = "none";
      one.style.width = `${wide}px`;
      if (words) host._swelled = true;
    });
    if (first) requestAnimationFrame(() => all.forEach((one) => { one.style.transition = ""; }));
  };
  /** Puts a piece in its place without a move the first time. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a surface holds comes just after it, one thing after the other. It can be tapped meanwhile. */
  const follow = (things, { by = 10, wait = 80, apart = 26, time = 420 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
  /* end motion */
  /* icons: today clock left right close warn */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    today: '<rect x="4" y="5.5" width="16" height="15" rx="4.5"/><path d="M4.2 10.5h15.6M8.5 3.3v3.7M15.5 3.3v3.7"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.3V12l3.2 2"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    warn: '<path d="M10.6 4.8L3.4 17.4A1.6 1.6 0 0 0 4.8 19.8h14.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.8a1.6 1.6 0 0 0-2.8 0zM12 9.5v4M12 16.7h.1"/>',
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 1.8, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight + (solid ? .3 : 0)}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
  /* end icons */
  /* over */
  /** A surface that grows out of what was tapped: it starts as that thing's size and place, and opens from there. */
  const grow = (el, else_) => {
    let from = null;
    const frame = (box, soft) => {
      const w = el.offsetWidth, h = el.offsetHeight, now = el.getBoundingClientRect(), wide = Math.min(w, box.width), high = Math.min(h, box.height), side = (w - wide) / 2;
      return { transform: `translate(${Math.round(box.left + box.width / 2 - now.left - now.width / 2)}px,${Math.round(box.top - now.top)}px)`, clipPath: `inset(0 ${side}px ${h - high}px ${side}px round ${Math.min(34, high / 2)}px)`, opacity: soft };
    };
    return {
      rest: { transform: "none", clipPath: "inset(-60px -60px -60px -60px round 80px)", opacity: 1 },
      away: (leaving) => {
        if (!leaving) from = fresh() && finger.box?.width ? finger.box : null;
        return from ? frame(from, 0) : else_();
      },
    };
  };
  // Brings something over the page and takes it away again. away() is how it looks while it waits, as a keyframe.
  const over = (el, { away, rest = { transform: "none" }, time = 480, dismiss, inside }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 280, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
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
        const start = away();
        go(start.clipPath ? [start, { opacity: 1, offset: .22 }, rest] : [start, rest], { duration: time, easing: EASE });
        shade(0, 1);
        if (inside) follow(inside());
        el.focus({ preventScroll: true });
      },
      hide(why, from) {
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
        const leaving = go([from ? { transform: from } : rest, away(true)], { duration: 260, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 380, easing: EASE }); },
      hold() { move?.cancel(); },
    };
  };
  /* end over */
  /* still */
  // A panel at the lower edge holds still while the phone's keyboard comes and goes. The app's view then gets smaller or larger
  // in one step, while the keyboard takes a third of a second, so for a moment there is view where the page no longer reaches.
  // Three things keep that quiet: a panel takes its height from the same box as its lower edge (100%, never vh or dvh, which
  // iPhone updates some frames later), it glides to a new place instead of jumping there, and a skirt under the page hides what
  // would show below it.
  style("ui-still", `[data-ui-still]::backdrop{bottom:-100vh}[data-ui-skirt]{position:absolute;z-index:2147483647;left:0;width:100%;height:0;pointer-events:none}`);
  const still = (el) => {
    let on = false, top = 0, tall = 0, view = 0, glide = null, skirt = null, late = 0, peeked = 0;
    const shift = () => parseFloat(getComputedStyle(el).translate.split(" ")[1]) || 0;
    const typing = () => { const at = doc.activeElement; return on && at !== el && el.contains(at) && at.matches("input,textarea,select,[contenteditable]") ? at : null; };
    const note = () => { if (on && innerHeight === view) { top = el.offsetTop; tall = el.offsetHeight; } };
    const under = () => { if (skirt) skirt.style.top = `calc(100% + ${scrollY}px)`; };
    const bare = () => { skirt?.remove(); skirt = null; };
    const off = () => { on = false; removeEventListener("resize", turn); removeEventListener("scroll", under); };
    const turn = () => {
      if (!on || innerHeight === view) return;
      view = innerHeight;
      const seen = top + shift(), field = typing(), half = el.hasAttribute("data-peek");
      if (half) {
        // Half open it keeps its height while you write in it, and takes its usual one again afterwards.
        el.toggleAttribute("data-held", true);
        if (field) el.style.setProperty("--_high", `${Math.min(view - bar("top") - 28, peeked ||= tall)}px`); else peeked = 0;
        requestAnimationFrame(() => el.toggleAttribute("data-held", false));
      }
      note();
      const by = seen - top;
      glide?.cancel();
      glide = null;
      if (Math.abs(by) >= 1 && !calm.matches && el.animate) glide = el.animate({ translate: [`0 ${by}px`, "0 0"] }, { duration: 280, easing: "cubic-bezier(.22,.8,.2,1)" });
      if (!field) return;
      const box = el.getBoundingClientRect(), at = field.getBoundingClientRect(), high = box.top + 88, low = box.bottom - 16 - bar("bottom");
      if (at.bottom > low) el.scrollTop += Math.min(at.bottom - low, at.top - high); else if (at.top < high) el.scrollTop -= high - at.top;
    };
    if (globalThis.ResizeObserver) new ResizeObserver(note).observe(el);
    el.addEventListener("focusin", () => {
      clearTimeout(late);
      if (!typing() || skirt) return;
      skirt = doc.createElement("div");
      skirt.setAttribute("data-ui-skirt", "");
      // Under a panel that reaches the lower edge its own colour goes on; under any other the dimmed page does.
      const flush = el.offsetTop + el.offsetHeight >= innerHeight - 1, veil = getComputedStyle(el, "::backdrop").backgroundColor;
      skirt.style.boxShadow = (flush ? [getComputedStyle(el).backgroundColor] : [veil, "var(--ui-bg)"]).map((one) => `0 50vh 0 50vh ${one}`).join(); // A shadow makes no room to scroll.
      root.append(skirt);
      under();
    });
    el.addEventListener("focusout", () => { clearTimeout(late); late = setTimeout(() => { if (!typing()) bare(); }, 800); });
    return {
      // Listens from here on, so after a half open sheet has chosen its new height.
      on() { off(); addEventListener("resize", turn); addEventListener("scroll", under, { passive: true }); on = true; view = innerHeight; peeked = 0; el.toggleAttribute("data-ui-still", true); note(); },
      off() { off(); glide?.cancel(); glide = null; clearTimeout(late); late = setTimeout(bare, 500); },
    };
  };
  /* end still */
  /* panel */
  // A flat grey surface from the lower edge up. Its name is large, and its Close is a white circle. It grows out of what
  // was tapped, and what it holds comes just after it. A short bar shows that it can be pulled.
  style("cove-panel", `
[data-cove-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100% - var(--safe-top,0px) - 20px);margin:0 auto;box-sizing:border-box;border:0;border-bottom:solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:40px 40px 0 0;padding:0 18px 20px;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none;background:var(--ui-raised);color:var(--ui-ink);font:500 var(--ui-text)/1.45 var(--ui-font);box-shadow:var(--cove-high),0 100vh 0 var(--ui-raised);outline:0}
[data-cove-panel]:not(#_)[data-shown]{display:block}
${veil("[data-cove-panel]:not(#_)","rgb(0 0 0/.68)")}
[data-ui="cove-head"]:not(#_){position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:10px;margin:0 -18px 12px;padding:22px 16px 10px 24px;background:linear-gradient(var(--cove-edge) 0 0) 50% 9px/40px 4px no-repeat,var(--ui-raised);touch-action:none;cursor:grab}
[data-ui="cove-title"]:not(#_){flex:1;min-width:0;margin:0;font:450 28px/1.15 var(--ui-font);letter-spacing:-.04em;word-spacing:.05em;color:inherit;overflow-wrap:break-word}
[data-ui="cove-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;box-sizing:border-box;width:50px;height:50px;border-radius:50%;background:var(--cove-up);color:var(--ui-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .32s var(--cove-ease)}
[data-ui="cove-close"]:not(#_)::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="cove-close"]:not(#_):active{scale:.88;transition-duration:.08s}
[data-ui="cove-close"]:not(#_):focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:2px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "cove-head");
    const title = make("h2", "cove-title");
    const close = make("button", "cove-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 1.7);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-cove-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const opening = grow(el, () => ({ transform: `translateY(${el.offsetHeight + 60}px)` }));
    const motion = over(el, { ...opening, dismiss, inside: () => [...el.children].filter((one) => one !== head).flatMap((one) => (one.children.length > 1 && el.children.length < 4 ? [...one.children] : [one])) });
    const stay = still(el);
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
      stay,
      show() {
        motion.show();
        stay.on();
      },
      hide(why) { stay.off(); const at = pull; pull = 0; motion.hide(why, at ? `translateY(${at}px)` : ""); },
    };
  };
  /* end panel */
  /* month */
  // A month of days in circles. The chosen one is black and swells up where it is; today has an outline, and a marked day
  // a dot. The months slide past sideways.
  style("cove-month", `
[data-cove-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:600 17px/1 var(--ui-font);-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-cove-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:9px;margin:0 0 10px}
[data-cove-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:500 23px/1.2 var(--ui-font);letter-spacing:-.035em;word-spacing:.05em}
[data-cove-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:48px;height:48px;border-radius:50%;background:var(--cove-top);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .32s var(--cove-ease)}
[data-cove-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:21px;height:21px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-cove-month]:not(#_):not(#_) [data-ui="month-turn"]:active{scale:.92;transition-duration:.08s}
[data-cove-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-cove-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:3px}
[data-cove-month]:not(#_):not(#_) [data-ui="month-week"],[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-cove-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0;text-align:center;color:var(--cove-quiet);font-size:14px}
[data-cove-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;overflow:clip;isolation:isolate}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]{grid-auto-rows:46px}
[data-cove-month]:not(#_):not(#_) [data-ui="month-spot"]{all:unset;position:absolute;z-index:-1;top:0;left:0;width:calc(100%/7);height:46px;pointer-events:none;transition:none}
[data-cove-month]:not(#_):not(#_) [data-ui="month-spot"]::before{all:unset;content:"";position:absolute;inset:2px calc(50% - 21px);border-radius:50%;background:var(--ui-primary)}
[data-cove-month]:not(#_):not(#_) [data-ui="month-spot"][data-none]{opacity:0}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;z-index:0;display:grid;place-items:center;box-sizing:border-box;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .16s}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--cove-edge)}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.4;pointer-events:none}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";z-index:-1;box-sizing:border-box;inset:2px calc(50% - 21px);border-radius:50%}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:800}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"])::before{border:1.75px solid var(--cove-edge)}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:7px;left:calc(50% - 2.5px);width:5px;height:5px;border-radius:50%;background:var(--cove-live)}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button:active::before{background:var(--cove-slot)}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--ui-on-primary);transition:color .16s}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]:active::before{background:none}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{background:currentColor}
[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:2.5px solid var(--ui-ink);outline-offset:1px}
@media (prefers-reduced-motion:reduce){[data-cove-month]:not(#_):not(#_) [data-ui="month-spot"],[data-cove-month]:not(#_):not(#_) [data-ui="month-days"]>button,[data-cove-month]:not(#_):not(#_) [data-ui="month-turn"]{transition:none}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), spotlight = make("span", "month-spot");
    box.toggleAttribute("data-cove-month", true);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(spotlight, days); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = "";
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
      const { value = "", month, min = "", max = "", marks = [], events, range } = state();
      const today = isoDay(new Date());
      const now = (month || value || today).slice(0, 7);
      const first = readDay(now);
      const moved = shown && shown !== now ? (now > shown ? 1 : -1) : 0;
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 46, tall = base + (plan.lines ? plan.lines * 9 + 5 : 0);
      const focus = days.contains(doc.activeElement) ? doc.activeElement.dataset.day : "";
      const at = list.findIndex((d) => isoDay(d) === value);
      const rest = at >= 0 ? at : isos.includes(range?.from) ? isos.indexOf(range.from) : Math.max(lead, list.findIndex((d) => isoDay(d) === today));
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
      dressMonth(days, isos, { range, plan, base, tall });
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const jump = !spot || spot === "none" || spot === value || moved;
      spot = at < 0 ? "none" : value;
      spotlight.toggleAttribute("data-none", at < 0);
      if (at >= 0) settle(spotlight, { translate: `${at % 7 * 100}% ${Math.floor(at / 7) * tall}px` }, true);
      if (at >= 0 && !jump && !calm.matches) spotlight.animate?.([{ scale: .4, opacity: 0 }, { opacity: 1, offset: .3 }, { scale: 1, opacity: 1 }], { duration: 420, easing: EASE });
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) {
        const wide = grid.offsetWidth;
        for (const el of [days, spotlight]) el.animate([{ transform: `translateX(${moved * wide}px)` }, { transform: "none" }], { duration: 460, easing: EASE });
      }
    };
  };
  /* end month */
  /* look */
  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const GIVE = "transition:scale .32s var(--cove-ease),background .22s,color .16s,box-shadow .2s", SHOWN = "outline:2.5px solid var(--ui-ink);outline-offset:3px";
  const look = {
    ac: "var(--cove-data)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--cove-edge)", line: "var(--ui-line)", quiet: "var(--cove-quiet)",
    slot: "var(--cove-slot)", well: "var(--cove-top)", page: "var(--cove-page)", mid: "var(--cove-edge)", good: "var(--cove-good)", warn: "var(--cove-warn)", bad: "var(--cove-bad)",
    ease: "var(--cove-ease)", time: ".5s", round: "26px", small: "16px", strong: 650, plain: 500,
    title: (px) => `font:500 ${px}px/1.2 var(--ui-font);letter-spacing:-.025em`,
    figure: (px) => `font:450 ${px}px/1 var(--ui-font);letter-spacing:-.045em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a flat piece; chosen, it is black. */
    key: (s, on) => `${s}{border-radius:26px;background:var(--cove-top);color:var(--ui-ink);font-weight:600;${GIVE}}${s}${on}{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:active{scale:.95;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:32px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650;${GIVE}}${s}:active{scale:.965;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** A small control beside other things: a circle. */
    knob: (s) => `${s}{border-radius:32px;background:var(--cove-top);color:var(--ui-ink);font-weight:600;${GIVE}}${s}:active{scale:.92;transition-duration:.08s}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:26px;color:inherit;${GIVE}}${s}:active{scale:.85;transition-duration:.08s}${s}:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:-2px}`,
    /** The frame of something you write in: grey on the page, white in a card. While you write, it has a black line round it. */
    box: (s, busy, wrong) => `${s}{border-radius:30px;background:var(--cove-top);box-shadow:inset 0 0 0 0 var(--ui-ink);transition:box-shadow .24s var(--cove-ease)}${busy}{box-shadow:inset 0 0 0 1.75px var(--ui-ink)}${wrong}{box-shadow:inset 0 0 0 2px var(--cove-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:32px;background:var(--cove-top)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:30px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:0 0 0 6px var(--ui-bg),var(--cove-high)}`,
    /** Something new comes in: it opens from a circle. */
    arrive: (el, time = 460, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ clipPath: "inset(0 calc(100% - 54px) 0 0 round 32px)", opacity: 0 }, { opacity: 1, offset: .25 }, { clipPath: "inset(0 round 32px)", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 17, thick: 23,
  };
  /* end look */
  /* more-month */
  // In a month: a range of days as a band from the first to the last, and events as bars under the days.
  const rangeStyle = `
[data-ui="month-days"]:not(#_):not(#_):not(#_){isolation:isolate;--_band:color-mix(in srgb,${look.ac} 17%,transparent)}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button[data-range]{z-index:0;color:var(--ui-ink)}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"]){color:${look.onPick};font-weight:${look.strong};opacity:1;text-decoration:none}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"])::before{content:"";position:absolute;z-index:-1;box-sizing:border-box;inset:2px calc(50% - 21px);width:auto;height:auto;border:0;border-radius:${look.small === "14px" ? "21px" : look.small === "10px" ? "50%" : look.small};background:${look.pick}}
[data-ui="month-days"]:not(#_):not(#_):not(#_)>i{all:unset;position:absolute;z-index:1;left:calc(var(--_col)*100%/7 + var(--_in,0px));top:var(--_top);width:calc(var(--_days)*100%/7 - var(--_in,0px) - var(--_out,0px));height:var(--_bar,6px);translate:none;border-radius:var(--_l,0) var(--_r,0) var(--_r,0) var(--_l,0);background:var(--_tone);pointer-events:none}`;
  const inRange = (range, iso) => !range?.from || iso < range.from || iso > (range.to || range.from) ? "" : !range.to || range.from === range.to ? "one" : iso === range.from ? "start" : iso === range.to ? "end" : "mid";
  /** Which bars lie in the weeks shown, and in which line under the days. Three lines at most. */
  const planBars = (isos, events = []) => {
    const lines = [], bars = [], first = isos[0], last = isos.at(-1);
    for (const one of [...events].map((one) => ({ ...one, to: one.to || one.from })).filter((one) => one.from && one.from <= last && one.to >= first).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : a.to > b.to ? -1 : 1)) {
      let line = lines.findIndex((end) => end < one.from);
      if (line < 0) line = lines.length;
      if (line > 2) continue;
      lines[line] = one.to;
      const from = Math.max(0, isos.findIndex((iso) => iso >= one.from)), to = isos.findLastIndex((iso) => iso <= one.to);
      for (let at = from; at <= to;) { const end = Math.min(to, at + 6 - at % 7); bars.push({ ...one, at, end, line, starts: isos[at] === one.from, ends: isos[end] === one.to }); at = end + 1; }
    }
    return { bars, lines: lines.length };
  };
  /** The outline of a bar that follows the curve of its week. */
  const curved = (col, wide, bend, thick) => {
    const n = Math.max(2, Math.round(wide * 4)), at = Array.from({ length: n + 1 }, (_, i) => [i / n * 100, bend(col - .5 + i / n * wide)]);
    return `polygon(${at.map(([x, y]) => `${x}% ${y}px`).join(",")},${at.reverse().map(([x, y]) => `${x}% ${y + thick}px`).join(",")})`;
  };
  /** Marks the days of the range and lays the bars; bend says how far a set's weeks curve at a column. */
  const dressMonth = (days, isos, { range, plan, base, tall, bend }) => {
    const all = [...days.children];
    days.style.position = "relative";
    days.style.gridAutoRows = `${tall}px`;
    all.forEach((day, i) => {
      const kind = inRange(range, isos[i]), names = plan.bars.filter((bar) => i >= bar.at && i <= bar.end && bar.label).map((bar) => bar.label);
      if (tall !== base) Object.assign(day.style, { height: `${base}px`, alignSelf: "start" });
      if (kind) day.dataset.range = kind;
      const said = [{ start: "from", end: "to", one: "chosen", mid: "in the range" }[kind], ...names].filter(Boolean);
      if (said.length) day.setAttribute("aria-label", `${day.getAttribute("aria-label")}, ${said.join(", ")}`);
    });
    // The band of the range: from the middle of its first day to the middle of its last, week by week.
    const marked = isos.map((iso, i) => inRange(range, iso) ? i : -1).filter((i) => i >= 0), band = [];
    if (range?.to && range.to !== range.from) for (let i = 0; i < marked.length;) { const at = marked[i], end = Math.min(marked.at(-1), at + 6 - at % 7); band.push({ at, end, from: isos[at] === range.from ? .5 : 0, to: isos[end] === range.to ? .5 : 0 }); i += end - at + 1; }
    for (const { at, end, from, to } of band) {
      const el = doc.createElement("i"), col = at % 7 + from, wide = end - at + 1 - from - to, thick = base - 8, low = bend ? 9 : 0;
      el.dataset.ui = "month-band";
      const set = { "--_col": col, "--_days": wide, "--_top": `${Math.floor(at / 7) * tall + 4}px`, "--_bar": `${thick + low}px`, "--_tone": "var(--_band)" };
      for (const name in set) el.style.setProperty(name, set[name]);
      el.style.zIndex = -1;
      if (bend) el.style.clipPath = curved(col, wide, bend, thick);
      days.append(el);
    }
    for (const bar of plan.bars) {
      const el = doc.createElement("i"), col = bar.at % 7, wide = bar.end - bar.at + 1;
      el.dataset.ui = "month-bar";
      const set = { "--_col": col, "--_days": wide, "--_top": `${Math.floor(bar.at / 7) * tall + base + bar.line * 9}px`, "--_tone": { good: look.good, warn: look.warn, bad: look.bad, quiet: look.mid }[bar.tone] || look.ac, "--_in": bar.starts ? "4px" : "0px", "--_out": bar.ends ? "4px" : "0px", "--_l": bar.starts ? look.small === "3px" ? "0" : "3px" : 0, "--_r": bar.ends ? look.small === "3px" ? "0" : "3px" : 0 };
      if (bend) {
        set["--_bar"] = "15px";
        el.style.clipPath = curved(col, wide, bend, 6);
      }
      for (const name in set) el.style.setProperty(name, set[name]);
      days.append(el);
    }
  };
  /** The next range after a tap on a day: first the one end, then the other. */
  const nextRange = ({ from, to }, day) => !from || to ? { from: day, to: "" } : day < from ? { from: day, to: from } : { from, to: day };
  /* end more-month */
  /* component */

  // A capsule with its name inside it. Its month is made of circles; its time wheels run through a white capsule.
  style("cove-date", `
ui-date{--_strip:26px;position:relative;display:block;color:var(--ui-ink);font:500 var(--ui-text)/1.35 var(--ui-font)}
ui-date:not([label]),ui-date[label=""]{--_strip:0px}
ui-date>[data-ui="box"]{position:absolute;top:var(--_strip);left:0;right:0;height:52px;border-radius:26px;background:var(--cove-top);pointer-events:none;transition:scale .32s var(--cove-ease),box-shadow .2s,color .16s}
ui-date:active>[data-ui="box"]{scale:.985;transition-duration:.08s}
ui-date[error]:not([error=""])>[data-ui="box"]{box-shadow:inset 0 0 0 2px var(--cove-bad)}
ui-date>[data-ui="label"]{position:absolute;top:0;left:5px;right:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--cove-quiet);font-size:max(14px,calc(var(--ui-text)*.9375));line-height:20px;pointer-events:none}
ui-date>[data-ui="sign"]{position:absolute;top:calc(var(--_strip) + 15px);right:15px;width:22px;height:22px;background:var(--cove-quiet);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
@media (prefers-reduced-motion:reduce){ui-date>[data-ui]{transition:none!important}}
ui-date>[data-ui="help"]{margin:7px 5px 0;color:var(--cove-quiet);font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-date>[data-ui="help"]:empty{display:none}
ui-date[error]:not([error=""])>[data-ui="help"]{color:var(--cove-bad)}
ui-date[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
${rangeStyle}
[data-cove-month]:not(#_) [data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"])::before{inset:2px calc(50% - 21px);border-radius:24px;background:var(--ui-primary);}
ui-date>input~input{display:none}
ui-date>input{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:calc(var(--_strip) + 52px);color:transparent!important;caret-color:transparent;font:500 max(16px,var(--ui-text))/1.35 var(--ui-font);-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-date>input::-webkit-calendar-picker-indicator,ui-date>input::-webkit-datetime-edit{opacity:0;pointer-events:none}
ui-date:has(>input:focus-visible)>[data-ui="box"]{outline:2.5px solid var(--ui-ink);outline-offset:3px}
ui-date>[data-ui="shown"]{position:absolute;top:var(--_strip);left:17px;right:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 max(16px,calc(var(--ui-text)*1.0625))/51px var(--ui-font);pointer-events:none}
ui-date>[data-ui="shown"][data-none]{color:var(--cove-quiet)}
[data-cove-wheels]:not(#_):not(#_){all:unset;position:relative;isolation:isolate;display:flex;justify-content:center;gap:10px;height:176px;margin:12px 0 0;border-radius:32px;background:var(--cove-slot);font:500 25px/44px var(--ui-font);font-variant-numeric:tabular-nums}
[data-cove-wheels]:not(#_):not(#_)::before{all:unset;content:"";position:absolute;z-index:-1;inset:64px 8px;border-radius:26px;background:var(--cove-up);pointer-events:none}
[data-cove-wheels]:not(#_):not(#_)>[data-ui="wheel"]{all:unset;position:relative;width:84px;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;padding:66px 0;text-align:center;-webkit-mask:linear-gradient(transparent,rgb(0 0 0/.72) 26%,rgb(0 0 0/.72) 36%,#000 36.5% 63.5%,rgb(0 0 0/.72) 64% 74%,transparent);mask:linear-gradient(transparent,rgb(0 0 0/.72) 26%,rgb(0 0 0/.72) 36%,#000 36.5% 63.5%,rgb(0 0 0/.72) 64% 74%,transparent)}
[data-cove-wheels]:not(#_):not(#_)>[data-ui="wheel"]::-webkit-scrollbar{display:none}
[data-cove-wheels]:not(#_):not(#_)>[data-ui="wheel"]>span{display:block;height:44px;scroll-snap-align:center;cursor:pointer}
[data-cove-wheels]:not(#_):not(#_)>[data-ui="wheel"]:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:-3px;border-radius:26px}
[data-cove-foot]:not(#_):not(#_){all:unset;display:grid;grid-template-columns:1fr 1.5fr;gap:10px;margin-top:20px}
[data-cove-foot]:not(#_):not(#_)>button{all:unset;box-sizing:border-box;height:50px;text-align:center;font:500 calc(var(--ui-text)*1.0625)/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
${look.knob("[data-cove-foot]:not(#_):not(#_)>button")}
[data-cove-foot]:not(#_):not(#_)>button{border-radius:26px}
${look.solid("[data-cove-foot]:not(#_):not(#_)>button:last-child")}
ui-date{font-weight:500}
ui-date>[data-ui="box"]{top:0;height:68px;border-radius:34px;background:radial-gradient(circle,var(--cove-piece) 26.5px,transparent 27px) calc(100% - 7px) 50%/54px 54px no-repeat var(--cove-top)}
ui-date>[data-ui="label"]{top:11px;left:24px;right:74px;font:600 14px/19px var(--ui-font)}
ui-date>[data-ui="sign"]{top:23px;right:23px;width:22px;height:22px;background:var(--ui-ink)}
ui-date>[data-ui="help"]{margin:8px 20px 0}
ui-date>input{height:68px}
ui-date>[data-ui="shown"]{top:27px;left:24px;right:74px;font:600 max(16px,calc(var(--ui-text)*1.0625))/32px var(--ui-font);letter-spacing:-.01em}
[data-cove-month]:not(#_) [data-ui="month-days"]:not(#_):not(#_):not(#_)>button:is([data-range="start"],[data-range="end"],[data-range="one"])::before{border-radius:50%}
[data-cove-wheels]:not(#_):not(#_){border-radius:36px;font-weight:600}
[data-cove-wheels]:not(#_):not(#_)::before{border-radius:24px;box-shadow:none}
[data-cove-foot]:not(#_):not(#_)>button{height:58px;border-radius:29px;font-weight:650}
ui-date{container-type:inline-size}
@container (max-width:210px){ui-date>[data-ui="box"]{background-image:none}ui-date>[data-ui="sign"]{right:18px}ui-date>[data-ui="label"],ui-date>[data-ui="shown"],ui-date>[data-ui="chosen"]{left:20px;right:44px}ui-date>select{padding-left:20px;padding-right:44px}}`);

  const two = (n) => String(n).padStart(2, "0");
  class DatePick extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error"];
    get input() { return this.querySelector(":scope>input"); }
    /** A second input makes it a range of days. */
    get last() { return this.querySelector(":scope>input~input"); }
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
      for (const one of [input, this.last]) if (one) Object.defineProperty(one, "value", { configurable: true, get() { return real.get.call(this); }, set: (text) => { real.set.call(one, text); this.draw(); } });
    }
    show() {
      const input = this.input;
      if (input.disabled || this.panel?.shown) return;
      const now = new Date(Math.round(Date.now() / 3e5) * 3e5); // The nearest five minutes.
      const [day, time] = this.kind === "time" ? ["", input.value] : input.value.split("T");
      this.day = day || isoDay(now);
      this.month = this.day.slice(0, 7);
      this.span = this.last && { from: input.value, to: this.last.value };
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
      if (this.kind !== "time") this.view = monthView(inside, () => ({ value: this.span ? "" : this.day, month: this.month, min: input.min, max: input.max, range: this.span }), (day) => { if (this.span) this.span = nextRange(this.span, day); this.day = day; this.month = day.slice(0, 7); this.view(); }, (month) => { this.month = month; this.view(); });
      if (this.kind !== "date") this.wheels(inside);
      const foot = this.part("div", "date-foot", { "data-cove-foot": "" });
      this.clear = this.part("button", "clear");
      const done = this.part("button", "done");
      done.textContent = "Done";
      this.clear.addEventListener("click", () => { if (!input.required) { this.keep(""); if (this.last) this.keep("", this.last); } this.panel.hide("button"); });
      done.addEventListener("click", () => {
        if (this.span?.from) { this.keep(this.span.from); this.keep(this.span.to || this.span.from, this.last); }
        else if (!this.span) this.keep({ date: this.day, time: this.time, both: `${this.day}T${this.time}` }[this.kind]);
        this.panel.hide("choice");
      });
      foot.append(this.clear, done);
      this.sheet.append(foot);
      this.panel = panel(this.sheet, (why) => this.panel.hide(why));
    }
    keep(value, input = this.input) {
      if (input.value === value) return;
      input.value = value;
      for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
    }
    wheels(host) {
      const half = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
      const step = Math.max(1, Math.round((parseFloat(this.input.step) || 300) / 60));
      const box = this.part("div", "wheels", { "data-cove-wheels": "" });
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
      setIcon(this.help, this.error && "warn", 2.2);
      const text = input.value;
      let words = this.kind === "time" ? "Pick a time" : this.last ? "Pick two days" : "Pick a date";
      if (text) {
        const [day, time] = this.kind === "time" ? ["2000-01-01", text] : text.split("T");
        const at = readDay(day);
        if (time) at.setHours(...time.split(":").map(Number));
        const year = Math.abs(at - Date.now()) < 300 * 864e5 ? undefined : "numeric"; // Only when it could be mistaken.
        const say = (at, short) => new Intl.DateTimeFormat(undefined, { ...(this.kind !== "time" && { weekday: short ? undefined : "short", day: "numeric", month: "short", year }), ...(this.kind !== "date" && { hour: "numeric", minute: "2-digit" }) }).format(at), end = this.last && readDay(this.last.value);
        words = end && this.last.value !== text ? `${say(at, true)} to ${say(end, true)}` : say(at);
      }
      if (this._words && this._words !== words && !calm.matches && this.shown.animate) this.shown.animate([{ transform: "translateY(9px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: EASE });
      this.shown.textContent = this._words = words;
      this.shown.toggleAttribute("data-none", !text);
    }
  }
  reflect(DatePick, ["label", "hint", "error"]);
  define("ui-date", DatePick);
})();
