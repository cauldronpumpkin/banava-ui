  // A panel that comes up from the bottom under a wide arch, like the next band of the page. What it holds unfolds a
  // moment later. The short curved line at the top shows that it can be pulled.
  style("fan-panel", `
[data-fan-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 34px);max-height:calc(100dvh - var(--safe-top,0px) - 34px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));padding:0 22px 24px;overflow:hidden auto;overscroll-behavior:contain;clip-path:${blade("", "38px", { flat: "foot" })};background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:0 80px 0 var(--ui-raised);outline:0}
[data-fan-panel]:not(#_)[data-shown]{display:block}
[data-fan-panel]:not(#_)::backdrop{background:var(--fan-veil)}
[data-ui="fan-head"]:not(#_){position:sticky;z-index:4;top:0;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;margin:0 -22px 14px;padding:34px 18px 8px;background:var(--ui-raised);touch-action:none;cursor:grab}
[data-ui="fan-head"]:not(#_)::before{content:"";position:absolute;inset:0;background:var(--ui-ink-3);clip-path:${brim("38px", "2.5px")};pointer-events:none}
[data-ui="fan-head"]:not(#_)::after{content:"";position:absolute;top:12px;left:calc(50% - 26px);width:52px;height:12px;background:var(--ui-ink-3);clip-path:${brim("4px", "5px")};pointer-events:none}
[data-ui="fan-title"]:not(#_){display:block;grid-column:2;min-width:0;margin:0;font:760 24px/1.2 var(--ui-font);letter-spacing:-.014em;text-align:center;color:inherit;overflow-wrap:break-word;text-wrap:balance}
[data-ui="fan-close"]:not(#_){all:unset;grid-column:3;position:relative;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;margin-top:6px;clip-path:${blade("7px", "5px")};background:var(--fan-pick);color:var(--fan-on-pick);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .3s var(--fan-ease)}
[data-ui="fan-close"]:not(#_)::before{content:"";width:20px;height:20px;margin-bottom:3px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="fan-close"]:not(#_):active{translate:0 3px;transition-duration:.08s}
[data-ui="fan-close"]:not(#_):focus-visible{outline:3px solid var(--fan-on-pick);outline-offset:-9px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "fan-head");
    const title = make("h2", "fan-title");
    const close = make("button", "fan-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 2.6);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-fan-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { away: () => ({ transform: `translateY(${el.offsetHeight + 50}px)` }), dismiss, inside: () => [...el.children].filter((one) => one !== head).flatMap((one) => (one.children.length > 1 && el.children.length < 4 ? [...one.children] : [one])) });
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
      hide(why) { const at = pull; pull = 0; motion.hide(why, at ? `translateY(${at}px)` : ""); },
    };
  };
