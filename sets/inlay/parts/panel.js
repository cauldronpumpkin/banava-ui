  // A panel that comes up from the bottom: a frame with the title, and a page let into it. A short bar at the
  // top shows that it can be pulled.
  style("inlay-panel", `
[data-inlay-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 28px);max-height:calc(100dvh - var(--safe-top,0px) - 28px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:18px 18px 0 0;padding:0 20px 22px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:0 60px 0 var(--ui-raised);outline:0}
[data-inlay-panel]:not(#_)[data-shown]{display:block}
${veil("[data-inlay-panel]:not(#_)","rgb(8 10 14/.62)")}
[data-ui="inlay-head"]:not(#_){position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:12px;margin:0 -20px 20px;padding:22px 14px 12px 20px;background:var(--inlay-frame);color:var(--inlay-on);touch-action:none;cursor:grab}
[data-ui="inlay-head"]:not(#_)::before{content:"";position:absolute;top:9px;left:calc(50% - 20px);width:40px;height:4px;border-radius:2px;background:var(--inlay-on);opacity:.6}
[data-ui="inlay-title"]:not(#_){flex:1;min-width:0;margin:0;font:700 22px/1.25 var(--ui-font);letter-spacing:-.018em;color:inherit;overflow-wrap:break-word}
[data-ui="inlay-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:10px;background:color-mix(in srgb,var(--inlay-on) 15%,var(--inlay-frame));cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-ui="inlay-close"]:not(#_)::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="inlay-close"]:not(#_):active{box-shadow:inset 0 0 0 3px currentColor}
[data-ui="inlay-close"]:not(#_):focus-visible{outline:3px solid currentColor;outline-offset:2px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "inlay-head");
    const title = make("h2", "inlay-title");
    const close = make("button", "inlay-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 2.4);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-inlay-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { away: () => ({ transform: `translateY(${el.offsetHeight + 40}px)` }), dismiss });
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
