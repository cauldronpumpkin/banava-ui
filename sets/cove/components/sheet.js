/* Banava UI, Cove set. <ui-sheet> 1.0.3. How to use it: spec/notes/sheet.md */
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
  /* icons: close */
  // Cove's icons: one thin line with round ends, as light as the large titles. What plays, stops or is a shape of its own is filled.
  const ICONS = {
    close: '<path d="M7 7l10 10M17 7L7 17"/>',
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
  /* more-sheet */
  // peek: a sheet that rests at about half height and leaves the page behind it usable. Pulled up it is full, pulled
  // down it closes. The set's panel gives it its looks.
  const peekStyle = `
ui-sheet[peek]:not(#_):not(#_)::backdrop{background:none!important}
ui-sheet[data-peek]:not(#_):not(#_){box-sizing:border-box;height:var(--_high)!important;transform:none;transition:height .34s cubic-bezier(.22,.8,.2,1)}
ui-sheet[data-peek][data-held]:not(#_):not(#_){transition:none}
@media (prefers-reduced-motion:reduce){ui-sheet[data-peek]:not(#_):not(#_){transition:none}}`;
  const peek = (el, head, dismiss) => {
    let end = null, from = null, high = 0, last = 0, time = 0, speed = 0;
    const most = () => innerHeight - bar("top") - 28, rest = () => Math.round(Math.min(most(), innerHeight * Math.min(90, Math.max(20, parseFloat(el.getAttribute("peek")) || 45)) / 100));
    const set = (px) => { high = px; el.style.setProperty("--_high", `${px}px`); };
    const stand = () => set(el.full ? most() : rest());
    const down = (e) => {
      if (!end || e.button || e.target.closest("button")) return;
      e.stopImmediatePropagation(); // The panel's own pull is for a sheet that covers the page.
      from = { y: e.clientY, high, id: e.pointerId };
      last = e.clientY; time = e.timeStamp; speed = 0;
      head.setPointerCapture?.(e.pointerId);
      el.toggleAttribute("data-held", true);
    };
    const move = (e) => {
      if (!from || e.pointerId !== from.id) return;
      e.stopImmediatePropagation();
      speed = (e.clientY - last) / Math.max(1, e.timeStamp - time);
      last = e.clientY; time = e.timeStamp;
      set(Math.max(90, Math.min(most() + 12, from.high - (e.clientY - from.y))));
    };
    const up = (e) => {
      if (!from || e.pointerId !== from.id) return;
      e.stopImmediatePropagation();
      const moved = Math.abs(e.clientY - from.y) > 6;
      from = null;
      el.toggleAttribute("data-held", false);
      if (e.type !== "pointerup") return stand();
      if (!moved) el.full = !el.full; // A tap on the head does the same as a pull.
      else if (speed < -.4) el.full = true;
      else if (speed > .4) { if (el.full) el.full = false; else return dismiss("drag"); }
      else if (high < rest() * .6) return dismiss("drag");
      else el.full = high > (rest() + most()) / 2;
      stand();
    };
    head.addEventListener("pointerdown", down, true);
    head.addEventListener("pointermove", move, true);
    head.addEventListener("pointerup", up, true);
    head.addEventListener("pointercancel", up, true);
    addEventListener("resize", () => { if (end && !from) stand(); });
    return {
      get shown() { return !!end; },
      stand,
      show() {
        el.toggleAttribute("data-peek", true);
        el.removeAttribute("aria-modal");
        el.popover = "manual";
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = step(dismiss);
        stand();
        if (!calm.matches && el.animate) el.animate([{ translate: `0 ${high + 40}px` }, { translate: "0 0" }], { duration: 360, easing: "cubic-bezier(.22,.8,.2,1)" });
      },
      hide(why) {
        end?.(why === "back");
        end = null;
        const done = () => { if (end) return; try { el.hidePopover?.(); } catch { /* already hidden */ } el.toggleAttribute("data-shown", false); el.toggleAttribute("data-peek", false); el.setAttribute("aria-modal", "true"); };
        const leaving = calm.matches || !el.animate ? null : el.animate([{ translate: "0 0" }, { translate: `0 ${el.offsetHeight + 40}px` }], { duration: 200, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" });
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
    };
  };
  /* end more-sheet */
  /* component */

  // A grey surface from the lower edge up, with a large name and a white round Close.
  style("cove-sheet", `
ui-sheet:not(:defined){display:none}
${peekStyle}
ui-sheet[data-peek]:not(#_):not(#_){max-height:calc(100% - var(--safe-top,0px) - 36px)}`);

  class Sheet extends UI {
    static observedAttributes = ["open", "label", "peek", "full"];
    build() {
      this.over = panel(this, (why) => this.close(why));
      this.half = peek(this, this.firstElementChild, (why) => this.close(why));
    }
    /** The one that shows now, or that would. */
    get panel() { return this.half.shown || !this.over.shown && this.hasAttribute("peek") ? this.half : this.over; }
    show() { this.open = true; }
    close(why = "app") { this._why = why; this.open = false; }
    draw(name) {
      this.over.name(this.label);
      if (this.half.shown && (name === "full" || name === "peek")) this.half.stand();
      if (this.open === this.panel.shown) return;
      if (this.open) {
        this.panel.show();
        if (this.half.shown) this.over.stay.on();
        this.tell("open");
      } else {
        const why = this._why || "app";
        this._why = "";
        this.over.stay.off();
        this.panel.hide(why);
        this.tell("close", { why });
      }
    }
  }
  reflect(Sheet, ["label", "peek"], ["open", "full"]);
  define("ui-sheet", Sheet);
})();
