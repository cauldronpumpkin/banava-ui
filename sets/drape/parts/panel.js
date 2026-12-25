  // A panel that comes up from the bottom and lies over the page as its lightest layer. What it holds follows a
  // moment later. A short bar at the top shows that it can be pulled.
  style("drape-panel", `
[data-drape-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 28px);max-height:calc(100dvh - var(--safe-top,0px) - 28px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:34px 34px 0 0;padding:0 22px 24px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:0 60px 0 var(--ui-raised);outline:0}
[data-drape-panel]:not(#_)[data-shown]{display:block}
${veil("[data-drape-panel]:not(#_)","rgb(12 18 27/.55)")}
[data-ui="drape-head"]:not(#_){position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:12px;margin:0 -22px 14px;padding:26px 16px 10px 22px;background:var(--ui-raised);touch-action:none;cursor:grab}
[data-ui="drape-head"]:not(#_)::before{content:"";position:absolute;top:10px;left:calc(50% - 21px);width:42px;height:5px;border-radius:3px;background:var(--drape-edge)}
[data-ui="drape-title"]:not(#_){flex:1;min-width:0;margin:0;font:480 25px/1.25 var(--ui-font);letter-spacing:-.016em;color:inherit;overflow-wrap:break-word}
[data-ui="drape-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:22px;background:var(--drape-slot);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .3s var(--drape-ease)}
[data-ui="drape-close"]:not(#_)::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="drape-close"]:not(#_):active{scale:.88;transition-duration:.08s}
[data-ui="drape-close"]:not(#_):focus-visible{outline:3px solid var(--drape-deep);outline-offset:2px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "drape-head");
    const title = make("h2", "drape-title");
    const close = make("button", "drape-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 2.1);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-drape-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { away: () => ({ transform: `translateY(${el.offsetHeight + 40}px)` }), dismiss, inside: () => [...el.children].filter((one) => one !== head).flatMap((one) => (one.children.length > 1 && el.children.length < 4 ? [...one.children] : [one])) });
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
