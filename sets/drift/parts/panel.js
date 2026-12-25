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
