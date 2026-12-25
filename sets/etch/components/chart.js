/* Banava UI, Etch set. <ui-chart> 1.0.1. How to use it: spec/notes/chart.md */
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
  /* roll */
  /** Writes a figure. A new one is uncovered from its foot upwards; the old one is gone at once, so the two never overlap. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    el.style.display = "inline-block";
    el.animate([{ clipPath: up ? "inset(100% -10% -10% -10%)" : "inset(-10% -10% 100% -10%)" }, { clipPath: "inset(-10%)" }], { duration: 260, easing: EASE });
  };
  /* end roll */
  /* component */

  style("etch-chart", `
ui-chart{display:block;color:var(--ui-ink);font:400 15px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-chart>[data-ui="head"]{display:grid;gap:6px;margin-bottom:14px}
ui-chart [data-ui="about"]{order:-1;display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:var(--ui-ink-2);font-size:var(--ui-text);line-height:1.25}
ui-chart [data-ui="about"] b{color:var(--ui-ink);font-size:calc(var(--ui-text)*1.0625);font-weight:600}
ui-chart [data-ui="figure"]{display:flex;align-items:baseline;gap:9px;font:400 60px/1.1 ${big};font-variant-numeric:lining-nums;letter-spacing:-.03em}
ui-chart [data-ui="unit"]{font:400 calc(var(--ui-text)*1.125)/1 var(--ui-font);letter-spacing:0;color:var(--ui-ink-2)}
ui-chart>[data-ui="plot"]{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:var(--ui-chart-height,132px);border-bottom:1.5px solid var(--ui-ink);isolation:isolate;touch-action:pan-y}
ui-chart [data-ui="bar"]{all:unset;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-chart [data-ui="bar"]::before{content:"";position:absolute;bottom:0;left:calc(50% - var(--_thick)/2);width:var(--_thick);--_thick:min(5px,60%);height:max(3px,calc(var(--_tall)*(100% - var(--_head))));background:var(--ui-ink-3);transition:--_tall .4s var(--etch-ease);transition-delay:calc(var(--_i)*18ms)}
ui-chart [data-ui="bar"][data-met]::before{background:var(--ui-ink)}
ui-chart [data-ui="bar"][aria-pressed="true"]::before{--_thick:min(14px,100%);background:var(--etch-ac)}
ui-chart[data-few]:not([type="line"]) [data-ui="bar"]::after{content:attr(data-text);position:absolute;bottom:calc(max(3px,var(--_tall)*(100% - var(--_head))) + 7px);left:-6px;right:-6px;text-align:center;color:var(--ui-ink-2);background:linear-gradient(var(--ui-bg) 0 0) center/28px 100% no-repeat;transition:--_tall .4s var(--etch-ease);transition-delay:calc(var(--_i)*18ms)}
ui-chart[data-few] [data-ui="bar"][aria-pressed="true"]::after{color:var(--etch-ac);font-weight:700}
ui-chart [data-ui="bar"]:active{background:linear-gradient(var(--etch-ac) 0 0) 0 100%/100% 3px no-repeat}
ui-chart [data-ui="bar"]:focus-visible{outline:3px solid var(--etch-ac);outline-offset:-1px;border-radius:6px}
ui-chart [data-ui="goal"]{position:absolute;left:0;right:0;bottom:calc(var(--_goal)*(100% - var(--_head)));height:0;border-top:1.5px dashed var(--ui-ink-3);pointer-events:none;z-index:-1}
ui-chart>[data-ui="labels"]{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);margin-top:10px;text-align:center;font-size:16px;color:var(--ui-ink-2)}
ui-chart>[data-ui="labels"]>[data-on]{color:var(--etch-ac);font-weight:700}
ui-chart[type="line"] [data-ui="bar"]::before{display:none}
ui-chart>[data-ui="plot"]>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
ui-chart path{stroke:var(--ui-ink);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;fill:none;vector-effect:non-scaling-stroke}
ui-chart [data-ui="dot"]{position:absolute;z-index:1;left:var(--_l);top:var(--_t);bottom:0;width:0;pointer-events:none;transition:--_l .28s var(--etch-ease),--_t .28s var(--etch-ease)}
ui-chart [data-ui="dot"]::before{content:"";position:absolute;left:-1px;top:0;bottom:0;width:2px;background:var(--etch-ac)}
ui-chart [data-ui="dot"]::after{content:"";position:absolute;left:-10px;top:-10px;width:20px;height:20px;box-sizing:border-box;border-radius:50%;background:var(--etch-ac);border:4px solid var(--ui-bg);outline:2px solid var(--etch-ac);outline-offset:-2px}
ui-chart:not([type="line"]) [data-ui="dot"],ui-chart:not([type="line"])>[data-ui="plot"]>svg{display:none}
@media (prefers-reduced-motion:reduce){ui-chart [data-ui="bar"]::before,ui-chart [data-ui="bar"]::after,ui-chart [data-ui="dot"]{transition:none!important}}`);

  const list = (text) => (text || "").split(",").map((item) => item.trim());

  class Chart extends UI {
    static observedAttributes = ["type", "values", "labels", "names", "selected", "goal", "max", "unit", "label"];
    get values() { return this.hasAttribute("values") ? list(this.getAttribute("values")).map((v) => Number(v) || 0) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    get selected() { return Math.min(Math.max(0, this.num("selected", this.values.length - 1)), Math.max(0, this.values.length - 1)); }
    set selected(at) { this.setAttribute("selected", at); }
    build() {
      this.setAttribute("role", "group");
      const head = this.part("div", "head");
      const figure = this.part("span", "figure", { "aria-live": "polite" });
      this.number = this.part("span", "number");
      this.unitText = this.part("span", "unit");
      figure.append(this.number, this.unitText);
      this.about = this.part("span", "about");
      head.append(figure, this.about);
      this.plot = this.part("div", "plot");
      this.goalLine = this.part("span", "goal", { "aria-hidden": "true" });
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("viewBox", "0 0 100 100");
      this.svg.setAttribute("preserveAspectRatio", "none");
      this.svg.setAttribute("aria-hidden", "true");
      this.svg.innerHTML = "<path/>";
      this.dot = this.part("span", "dot", { "aria-hidden": "true" });
      this.foot = this.part("div", "labels", { "aria-hidden": "true" });
      this.append(head, this.plot, this.foot);
      this.plot.addEventListener("click", (e) => this.choose(this.bars().findIndex((bar) => bar.contains(e.target))));
      this.plot.addEventListener("pointermove", (e) => {
        if (!e.buttons) return;
        const box = this.plot.getBoundingClientRect();
        this.choose(Math.min(this.values.length - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * this.values.length))));
      });
    }
    bars() { return [...this.plot.querySelectorAll('[data-ui="bar"]')]; }
    choose(at) {
      if (at < 0 || at === this.selected) return;
      this.selected = at;
      this.tell("change", { selected: at, value: this.values[at] });
    }
    /** A smooth line through the middle of each step, that never swings past a value. */
    line(values, top, at, fresh) {
      const n = values.length, x = (i) => (i + .5) / n * 100, y = (v) => 100 - Math.max(0, v) / top * 100;
      const slope = values.map((v, i) => {
        const a = v - values[i - 1], b = values[i + 1] - v;
        return i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0;
      });
      const third = 100 / n / 3, f = (v) => v.toFixed(2);
      let d = `M${f(x(0))} ${f(y(values[0]))}`;
      for (let i = 1; i < n; i++) d += `C${f(x(i - 1) + third)} ${f(y(values[i - 1] + slope[i - 1] / 3))} ${f(x(i) - third)} ${f(y(values[i] - slope[i] / 3))} ${f(x(i))} ${f(y(values[i]))}`;
      this.svg.lastChild.setAttribute("d", d);
      this.dot.style.transition = fresh ? "none" : "";
      this.dot.style.setProperty("--_l", `${x(at)}%`);
      this.dot.style.setProperty("--_t", `${y(values[at])}%`);
      if (fresh && !calm.matches && this.svg.animate) this.svg.animate([{ clipPath: "inset(-10px 100% -10px 0)" }, { clipPath: "inset(-10px -10px -10px 0)" }], { duration: 500, easing: "ease-in-out" });
    }
    draw(name) {
      const values = this.values;
      const labels = list(this.getAttribute("labels"));
      const names = this.hasAttribute("names") ? list(this.getAttribute("names")) : labels;
      const goal = this.num("goal", 0);
      const word = this.getAttribute("unit") || "", tight = /^[°%]$/.test(word) ? word : "", unit = tight ? "" : word;
      const top = this.num("max", Math.max(goal, ...values, 0) * 1.04) || 1;
      const at = this.selected;
      let bars = this.bars();
      const fresh = bars.length !== values.length;
      if (fresh) {
        bars = values.map((_, i) => { const bar = this.part("button", "bar"); bar.style.setProperty("--_i", i); return bar; });
        this.plot.replaceChildren(...bars, this.goalLine, this.svg, this.dot);
        if (!calm.matches) bars.forEach((bar) => getComputedStyle(bar, "::before").height); // Bars start flat, then grow.
      }
      // Up to eight bars carry their own figures, if those are short.
      const words = values.map((value) => value.toLocaleString() + tight), few = values.length <= 8 && words.every((text) => text.length <= 5);
      this.toggleAttribute("data-few", few);
      this.plot.style.setProperty("--_head", few && this.type !== "line" ? "24px" : "0px");
      bars.forEach((bar, i) => {
        bar.style.setProperty("--_tall", Math.max(0, values[i] / top));
        bar.dataset.text = words[i];
        bar.toggleAttribute("data-met", goal > 0 && values[i] >= goal);
        bar.setAttribute("aria-pressed", i === at);
        bar.setAttribute("aria-label", `${names[i] || i + 1}, ${values[i].toLocaleString()}${tight} ${unit}`.trim());
      });
      if (this.type === "line" && values.length) this.line(values, top, at, fresh || name === "type");
      this.goalLine.hidden = !goal;
      this.goalLine.style.setProperty("--_goal", this.type === "line" ? goal / top : Math.min(1, goal / top));
      this.foot.replaceChildren(...values.map((_, i) => { const el = doc.createElement("span"); el.textContent = labels[i] || ""; el.toggleAttribute("data-on", i === at); return el; }));
      const value = values[at] ?? 0;
      roll(this.number, value.toLocaleString() + tight, value >= (this._was ?? value));
      this._was = value;
      this.unitText.textContent = unit;
      const day = doc.createElement("b");
      day.textContent = names[at] || "";
      const label = doc.createElement("span");
      label.textContent = this.getAttribute("label") || "";
      this.about.replaceChildren(day, label);
      this.setAttribute("aria-label", this.getAttribute("label") || "Chart");
    }
  }
  reflect(Chart, ["label", "unit", "type", "labels", "names", "goal", "max"]);
  define("ui-chart", Chart);
})();
