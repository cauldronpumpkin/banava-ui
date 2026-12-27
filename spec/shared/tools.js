  // Small helpers for the components after the first 54.
  const HIT = "all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation";
  const STILL = "-webkit-user-select:none;user-select:none";
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  /** A part with its attributes and what is in it. `icon` draws one of the set's icons. */
  const h = (tag, name, attrs, ...kids) => {
    const el = doc.createElement(tag);
    if (name) el.dataset.ui = name;
    if (tag === "button") el.type = "button";
    for (const key in attrs) if (key === "icon") setIcon(el, attrs[key]); else if (attrs[key] !== false && attrs[key] != null) el.setAttribute(key, attrs[key] === true ? "" : attrs[key]);
    el.append(...kids);
    return el;
  };
  const art = (name, box, inside = "") => {
    const el = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.dataset.ui = name;
    el.setAttribute("viewBox", box);
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = inside;
    return el;
  };
  const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const own = (el) => [...el.children].filter((one) => !one.dataset.ui);
  /** Draws again when the app adds, takes away or changes what it put inside. */
  const watch = (el, go = () => el.draw(), on = el) => {
    let due = 0;
    new MutationObserver((list) => {
      const mine = (node) => { const part = (node.nodeType === 1 ? node : node.parentElement)?.closest("[data-ui]"); return !!part && part !== el && el.contains(part); }, app = (node) => node.nodeType !== 8 && !node.dataset?.ui;
      if (!due && list.some((c) => !mine(c.target) && (c.type === "childList" ? [...c.addedNodes, ...c.removedNodes].some(app) : c.type === "attributes" ? c.target !== el : true))) { due = 1; queueMicrotask(() => { due = 0; go(); }); }
    }).observe(on, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src", "value", "data-value", "data-score", "data-votes", "data-at", "data-start", "data-end", "data-taken", "data-done", "data-part", "data-lat", "data-lng", "data-price", "data-count", "data-likes"] });
  };
  /** A finger that drags. A tap stays a tap: nothing is caught before it has moved a little, and a drag doesn't end as a tap. */
  const drag = (el, { down, move, up, slack = 5 }) => {
    let it = null;
    el.addEventListener("dragstart", (e) => e.preventDefault()); // a mouse would pick up a picture
    el.addEventListener("pointerdown", (e) => {
      if (e.button || it) return;
      const next = { x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, dx: 0, dy: 0, vx: 0, vy: 0, id: e.pointerId, time: e.timeStamp, target: e.target, moved: false };
      if (down?.(e, next) !== false) { it = next; for (const [what, how] of ways) addEventListener(what, how); }
    });
    const go = (e) => {
      if (!it || e.pointerId !== it.id) return;
      const ms = Math.max(1, e.timeStamp - it.time);
      it.vx = it.vx * .4 + (e.clientX - it.nx) / ms * .6; it.vy = it.vy * .4 + (e.clientY - it.ny) / ms * .6;
      it.time = e.timeStamp; it.nx = e.clientX; it.ny = e.clientY; it.dx = e.clientX - it.x; it.dy = e.clientY - it.y;
      if (!it.moved && Math.hypot(it.dx, it.dy) < slack) return;
      if (!it.moved) { it.moved = true; try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } }
      move?.(e, it);
    };
    const end = (e) => {
      if (!it || e.pointerId !== it.id) return;
      const was = it;
      it = null;
      for (const [what, how] of ways) removeEventListener(what, how);
      if (e.timeStamp - was.time > 90) was.vx = was.vy = 0;
      if (was.moved) {
        const eat = (c) => c.stopImmediatePropagation();
        el.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", eat, true), 60);
      }
      up?.(e, was, e.type === "pointercancel");
    };
    // On the window, because a quick finger is off a small thing before its first move arrives.
    const ways = [["pointermove", go], ["pointerup", end], ["pointercancel", end]];
  };
  const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const hrs = Math.floor(s / 3600), min = Math.floor(s / 60) % 60; return `${hrs ? `${hrs}:${String(min).padStart(2, "0")}` : min}:${String(s % 60).padStart(2, "0")}`; };
  const move = (el, frames, time = 420, more = {}) => calm.matches ? null : el.animate?.(frames, { duration: time, easing: look.ease.startsWith("var") ? getComputedStyle(el).getPropertyValue(look.ease.slice(4, -1)).trim() || "ease-out" : look.ease, ...more });
  /** Things that changed places travel there. Call it before the change; call what it gives after it. */
  const travel = (things) => {
    const from = new Map(things.map((el) => [el, el.getBoundingClientRect()]));
    return () => from.forEach((was, el) => { const now = el.getBoundingClientRect(), x = was.left - now.left, y = was.top - now.top; if (x || y) move(el, [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], 520); });
  };
  /** Colours of data that belong together: shades of one colour, never a rainbow. */
  const shade = (i, n) => n < 2 ? look.ac : `color-mix(in oklab,${look.ac} ${Math.round(100 - i * 72 / Math.max(1, n - 1))}%,${look.page})`;
