/* Banava UI, Cove set. <ui-select> 1.0.3. How to use it: spec/notes/select.md */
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
  /* icons: down check close warn */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    check: '<path d="M5.5 12.7l4.3 4.3L18.5 7.5"/>',
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
    down: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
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
  /* more-select */
  // <select multiple>: several choices, ticked one by one. And a box to search in when the list is long.
  const severalStyle = `
ui-select>select[multiple] option,ui-select>select[multiple] optgroup{display:none}
ui-select>[data-ui="chosen"]{position:absolute;z-index:1;pointer-events:none;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-select>[data-ui="chosen"][data-none]{color:${look.quiet}}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::before{content:"";position:static;order:-1;flex:none;box-sizing:border-box;width:25px;height:25px;border:2px solid ${look.mid};border-radius:${look.small};background:none;clip-path:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button[aria-selected="true"]{color:var(--ui-ink);background:none}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button[aria-selected="true"]::before{border-color:${look.pick};background:linear-gradient(${look.onPick} 0 0) no-repeat center/0,${look.pick}}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::after{position:absolute;left:var(--_tick,5px);width:16px;height:16px;margin:0;color:${look.onPick};transition:none!important}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{position:relative}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>[data-ui="patch"]{display:none}
[data-ui="choices-find"]:not(#_){position:relative;z-index:1;display:block;margin:0 0 10px}
[data-ui="choices-find"]:not(#_)>input{all:unset;position:relative;z-index:1;box-sizing:border-box;width:100%;height:50px;padding:0 16px;color:var(--ui-ink);caret-color:${look.ac};font:${look.plain} max(16px,var(--ui-text))/1.35 var(--ui-font)}
[data-ui="choices-find"]:not(#_)>input::placeholder{color:${look.quiet};opacity:1}
[data-ui="choices-find"]:not(#_)>input::-webkit-search-cancel-button{display:none}
[data-ui="choices-find"]:not(#_)>i{position:absolute;z-index:-1;inset:0}
[data-ui="choices"]:not(#_):not(#_):not(#_)>[data-ui="nothing"]{padding:22px 16px;color:${look.quiet};text-align:center}
[data-ui="choices"]:not(#_):not(#_):not(#_)>[hidden]{display:none}
[data-ui="choices-done"]:not(#_){all:unset;position:sticky;z-index:3;bottom:0;box-sizing:border-box;display:grid;place-items:center;width:100%;min-height:54px;margin-top:18px;font-size:calc(var(--ui-text)*1.0625);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
${look.solid('[data-ui="choices-done"]:not(#_)')}
${look.box('[data-ui="choices-find"]:not(#_)>i', '[data-ui="choices-find"]:not(#_):focus-within>i', "[data-never]>i")}`;
  const plainWords = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  /** Dresses the list each time it opens. */
  const dressChoices = (el) => {
    const { select, list, sheet } = el, all = [...list.querySelectorAll(":scope>button")];
    list.toggleAttribute("data-several", select.multiple);
    if (select.multiple) list.setAttribute("aria-multiselectable", "true"); else list.removeAttribute("aria-multiselectable");
    if (select.multiple && !el._done) {
      el._done = el.part("button", "choices-done");
      el._done.textContent = "Done";
      el._done.addEventListener("click", () => el.hide("button"));
    }
    if (select.multiple) list.after(el._done); else el._done?.remove();
    if (all.length > 12 && !el._find) {
      const find = el._find = el.part("div", "choices-find"), input = doc.createElement("input"), none = el._nothing = el.part("p", "nothing");
      none.textContent = "Nothing found";
      input.type = "search";
      input.placeholder = "Search";
      input.setAttribute("aria-label", "Search");
      input.autocomplete = "off";
      find.append(doc.createElement("i"), input);
      input.addEventListener("input", () => {
        const word = plainWords(input.value.trim());
        let group = null, some = false;
        for (const one of el.list.children) {
          if (one.localName === "b") { group = one; one.hidden = true; continue; }
          if (one.localName !== "button") continue;
          one.hidden = !!word && !plainWords(one.textContent).includes(word);
          if (!one.hidden) { some = true; if (group) group.hidden = false; }
        }
        el.list.querySelectorAll(':scope>[data-ui="patch"]').forEach((one) => { one.hidden = !!word; });
        none.hidden = some;
        el.sheet.scrollTop = 0;
      });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el.list.querySelector(":scope>button:not([hidden],:disabled)")?.click(); } });
    }
    if (all.length > 12) { list.before(el._find); el._find.lastChild.value = ""; el._nothing.hidden = true; list.append(el._nothing); } else el._find?.remove();
    // Its height stays as the list gets shorter, so the box doesn't move from under the finger.
    sheet.style.minHeight = all.length > 12 ? "min(620px,calc(100% - var(--safe-top,0px) - var(--safe-bottom,0px) - 28px))" : "";
  };
  /** A tap in a list where several can be chosen. */
  const tickChoice = (el, item) => {
    const option = el.select.options[+item.dataset.at];
    option.selected = !option.selected;
    item.setAttribute("aria-selected", option.selected);
    for (const type of ["input", "change"]) el.select.dispatchEvent(new Event(type, { bubbles: true }));
  };
  /** The closed box of such a list says what is chosen. */
  const drawChosen = (el) => {
    const { select } = el;
    if (!select?.multiple) { el._chosen?.remove(); return; }
    // It lies on the select, so it is laid again once that shows, for instance on another tab, and when it changes size.
    if (el._over !== select) { el._over = select; el._fits?.disconnect(); (el._fits = new ResizeObserver(() => drawChosen(el))).observe(select); }
    el._chosen ||= el.part("span", "chosen", { "aria-hidden": "true" });
    if (el._chosen.parentNode !== el) el.append(el._chosen);
    const on = [...select.selectedOptions].map((one) => one.label);
    el._chosen.textContent = on.length ? on.join(", ") : "None";
    el._chosen.toggleAttribute("data-none", !on.length);
    const look = getComputedStyle(select);
    Object.assign(el._chosen.style, { left: `${select.offsetLeft}px`, top: `${select.offsetTop}px`, width: `${select.offsetWidth}px`, height: `${select.offsetHeight}px`, padding: look.padding, font: look.font, lineHeight: look.lineHeight });
  };
  /* end more-select */
  /* component */

  // A capsule with its name inside it. Its choices are capsules on a grey card: the one you pick swells black from its start, and
  // then the card goes.
  style("cove-select", `
ui-select{--_strip:26px;position:relative;display:block;color:var(--ui-ink);font:500 var(--ui-text)/1.35 var(--ui-font)}
ui-select:not([label]),ui-select[label=""]{--_strip:0px}
ui-select>[data-ui="box"]{position:absolute;top:var(--_strip);left:0;right:0;height:52px;border-radius:26px;background:var(--cove-top);pointer-events:none;transition:scale .32s var(--cove-ease),box-shadow .2s,color .16s}
ui-select:active>[data-ui="box"]{scale:.985;transition-duration:.08s}
ui-select[error]:not([error=""])>[data-ui="box"]{box-shadow:inset 0 0 0 2px var(--cove-bad)}
ui-select>[data-ui="label"]{position:absolute;top:0;left:5px;right:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--cove-quiet);font-size:max(14px,calc(var(--ui-text)*.9375));line-height:20px;pointer-events:none}
ui-select>[data-ui="sign"]{position:absolute;top:calc(var(--_strip) + 15px);right:15px;width:22px;height:22px;background:var(--cove-quiet);pointer-events:none;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
@media (prefers-reduced-motion:reduce){ui-select>[data-ui]{transition:none!important}}
ui-select>[data-ui="help"]{margin:7px 5px 0;color:var(--cove-quiet);font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-select>[data-ui="help"]:empty{display:none}
ui-select[error]:not([error=""])>[data-ui="help"]{color:var(--cove-bad)}
ui-select[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-select>select{all:unset;position:relative;z-index:1;box-sizing:border-box;display:block;width:100%;height:calc(var(--_strip) + 52px);padding:var(--_strip) 46px 1px 17px;color:var(--ui-ink);font:500 max(16px,calc(var(--ui-text)*1.0625))/51px var(--ui-font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-select:has(>select:focus-visible)>[data-ui="box"]{outline:2.5px solid var(--ui-ink);outline-offset:3px}
ui-select>select:disabled{opacity:.45}
ui-select>select option{color:#111312;background:#fff}
[data-cove-choices]:not(#_):not(#_){all:unset;position:relative;isolation:isolate;display:grid;gap:2px;margin:-6px -8px 0}
[data-cove-choices]:not(#_):not(#_)>button{all:unset;display:flex;align-items:center;gap:12px;box-sizing:border-box;min-height:50px;padding:8px 16px;border-radius:26px;color:var(--ui-ink);font:500 calc(var(--ui-text)*1.0625)/1.3 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .12s .08s}
[data-cove-choices]:not(#_):not(#_)>button>span{flex:1}
[data-cove-choices]:not(#_):not(#_)>button::after{content:"";flex:none;width:21px;height:21px;background:currentColor;opacity:0;scale:.4;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-cove-choices]:not(#_):not(#_)>button[aria-selected="true"]{color:var(--ui-on-primary);transition:color .12s .13s}
[data-cove-choices]:not(#_):not(#_)>button[aria-selected="true"]::after{opacity:1;scale:none;transition:opacity .1s .3s,scale .34s .3s var(--cove-ease)}
[data-cove-choices]:not(#_):not(#_)>button:not([aria-selected="true"]):active{background:var(--cove-slot)}
[data-cove-choices]:not(#_):not(#_)>button:focus-visible{outline:2.5px solid var(--ui-ink);outline-offset:3px;outline-offset:0}
[data-cove-choices]:not(#_):not(#_)>button:disabled{opacity:.45;pointer-events:none}
[data-cove-choices]:not(#_):not(#_)>b{padding:16px 16px 4px;color:var(--cove-quiet);font:500 15px/1.2 var(--ui-font)}
${severalStyle}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::before{border-radius:9px}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{--_tick:20.5px}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::after{scale:none}
@media (prefers-reduced-motion:reduce){[data-cove-choices]:not(#_):not(#_)>button,[data-cove-choices]:not(#_):not(#_)>button::after,[data-cove-choices]:not(#_):not(#_)>[data-ui="patch"]{transition:none!important}}
ui-select{font-weight:500}
ui-select>[data-ui="box"]{top:0;height:68px;border-radius:34px;background:radial-gradient(circle,var(--cove-piece) 26.5px,transparent 27px) calc(100% - 7px) 50%/54px 54px no-repeat var(--cove-top)}
ui-select>[data-ui="label"]{top:11px;left:24px;right:74px;font:600 14px/19px var(--ui-font)}
ui-select>[data-ui="sign"]{top:23px;right:23px;width:22px;height:22px;background:var(--ui-ink)}
ui-select>[data-ui="help"]{margin:8px 20px 0}
ui-select>select{height:68px;padding:28px 74px 8px 24px;font:600 max(16px,calc(var(--ui-text)*1.0625))/32px var(--ui-font);letter-spacing:-.01em}
ui-select>[data-ui="chosen"]{font-weight:600}
[data-cove-choices]:not(#_):not(#_){gap:4px;margin:0 -8px}
[data-cove-choices]:not(#_):not(#_)>button{position:relative;isolation:isolate;min-height:56px;padding:8px 20px;border-radius:28px;font-weight:600}
[data-cove-choices]:not(#_):not(#_):not([data-several])>button[aria-selected="true"]::before{content:"";position:absolute;z-index:-1;inset:0;border-radius:28px;background:var(--ui-primary);--_from:56px}
[data-cove-choices]:not(#_):not(#_)[data-went]>button[aria-selected="true"]::before{animation:cove-swell .42s var(--cove-ease)}
[data-cove-choices]:not(#_):not(#_)>b{font-weight:650}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button::before{border-radius:50%;width:27px;height:27px}
[data-ui="choices"][data-several]:not(#_):not(#_):not(#_)>button{--_tick:25.5px}
@media (prefers-reduced-motion:reduce){[data-cove-choices]:not(#_):not(#_)>button::before{animation:none!important}}
ui-select{container-type:inline-size}
@container (max-width:210px){ui-select>[data-ui="box"]{background-image:none}ui-select>[data-ui="sign"]{right:18px}ui-select>[data-ui="label"],ui-select>[data-ui="shown"],ui-select>[data-ui="chosen"]{left:20px;right:44px}ui-select>select{padding-left:20px;padding-right:44px}}`);

  class Select extends UI {
    static needs = "select";
    static observedAttributes = ["label", "hint", "error"];
    get select() { return this.querySelector(":scope>select"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.labelText = this.part("span", "label", { "aria-hidden": "true" });
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      setIcon(this.sign, "down");
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.prepend(this.box);
      this.append(this.labelText, this.sign, this.help);
      this.wire();
    }
    mended() { this.wire(); }
    /** The app's own <select> stays and holds the value. Only its list is replaced by a panel. */
    wire() {
      const select = this.select;
      if (!select || select === this._wired) return;
      this._wired = select;
      this.panel?.hide("app");
      this.sheet?.remove();
      this.sheet = this.panel = null;
      for (const type of ["input", "change"]) select.addEventListener(type, () => drawChosen(this));
      select.form?.addEventListener("reset", () => setTimeout(() => drawChosen(this)));
      select.addEventListener("mousedown", (e) => { e.preventDefault(); select.focus(); });
      select.addEventListener("click", () => this.show());
      // iPhones open their own list from the touch itself, so there the touch has to be taken.
      let touch = null;
      select.addEventListener("touchstart", (e) => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
      select.addEventListener("touchend", (e) => {
        const end = e.changedTouches[0];
        if (!touch || Math.hypot(end.clientX - touch.x, end.clientY - touch.y) > 10) return;
        e.preventDefault();
        this.show();
      });
      select.addEventListener("keydown", (e) => { if ([" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); this.show(); } });
    }
    /** Everything chosen in a <select multiple>, as values. */
    get values() { return [...this.select.selectedOptions].map((one) => one.value); }
    set values(list) { const on = [].concat(list).map(String); for (const one of this.select.options) one.selected = on.includes(one.value); this.draw(); }
    show() {
      const select = this.select;
      if (select.disabled || this.panel?.shown) return;
      if (!this.sheet) {
        this.sheet = doc.createElement("div");
        this.list = this.part("div", "choices", { role: "listbox", "data-cove-choices": "" });
        this.sheet.append(this.list);
        this.panel = panel(this.sheet, (why) => this.hide(why));
        this.list.addEventListener("click", (e) => {
          const item = e.target.closest("button");
          if (!item) return;
          if (select.multiple) return tickChoice(this, item);
          this.list.querySelectorAll("button").forEach((el) => el.setAttribute("aria-selected", el === item));
          this.list.toggleAttribute("data-went", true);
          if (select.selectedIndex !== +item.dataset.at) {
            select.selectedIndex = +item.dataset.at;
            for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, { bubbles: true }));
          }
          setTimeout(() => this.hide("choice"), calm.matches ? 0 : 340);
        });
        this.list.addEventListener("keydown", (e) => {
          const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          const all = [...this.list.querySelectorAll("button:not(:disabled)")];
          all[Math.min(all.length - 1, Math.max(0, all.indexOf(doc.activeElement) + by))]?.focus();
        });
      }
      const items = [];
      let group = null;
      [...select.options].forEach((option, at) => {
        if (option.hidden) return;
        const parent = option.parentElement.localName === "optgroup" ? option.parentElement : null;
        if (parent && parent !== group) { const b = doc.createElement("b"); b.textContent = parent.label; items.push(b); }
        group = parent;
        const item = doc.createElement("button"), text = doc.createElement("span");
        item.type = "button";
        item.dataset.at = at;
        item.disabled = option.disabled;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", option.selected);
        setIcon(item, "check", 2.6);
        text.textContent = option.label;
        item.append(text);
        items.push(item);
      });
      this.list.toggleAttribute("data-went", false);
      this.list.replaceChildren(...items);
      dressChoices(this);
      doc.body.append(this.sheet);
      this.panel.name(this.label);
      this.panel.show();
      const on = this.list.querySelector('[aria-selected="true"]');
      if (on && on.offsetTop > this.sheet.clientHeight * .62) this.sheet.scrollTop = on.offsetTop - this.sheet.clientHeight / 2;
    }
    hide(why) { this.panel?.hide(why); }
    draw() {
      this.labelText.textContent = this.label;
      if (!this.select) return;
      this.select.setAttribute("aria-label", this.label);
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn", 2.2);
      this.select.setAttribute("aria-invalid", !!this.error);
      drawChosen(this);
    }
  }
  reflect(Select, ["label", "hint", "error"]);
  define("ui-select", Select);
})();
