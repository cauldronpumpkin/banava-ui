  // A leaf that stands up from the bottom edge. Its folded corner closes it; pull its head and it lies down.
  style("fold-panel", `
[data-fold-panel]:not(#_){--_f:50px;display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 28px);max-height:calc(100dvh - var(--safe-top,0px) - 28px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:0;padding:0 20px 22px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);clip-path:polygon(0 0,calc(100% - var(--_f)) 0,100% var(--_f),100% 100%,0 100%);transform-origin:50% 100%;outline:0;transition:--_f .4s var(--fold-spring)}
[data-fold-panel]:not(#_)[data-shown]{display:block}
[data-fold-panel]:not(#_):has([data-ui="leaf-close"]:active){--_f:64px;transition-duration:.12s}
${veil("[data-fold-panel]:not(#_)","rgb(3 18 18/.56)")}
[data-ui="leaf-head"]:not(#_){position:sticky;z-index:4;top:0;display:block;margin:0 -20px 14px;padding:26px 72px 14px 20px;background:linear-gradient(color-mix(in srgb,var(--ui-ink) 9%,transparent),transparent 12px),var(--ui-raised);box-shadow:0 1px 0 var(--ui-line);touch-action:none;cursor:grab}
[data-ui="leaf-title"]:not(#_){margin:0;font:700 30px/1.05 ${big};letter-spacing:-.005em;color:var(--ui-ink);overflow-wrap:break-word}
[data-ui="leaf-close"]:not(#_){all:unset;position:absolute;top:0;right:0;width:var(--_f);height:var(--_f);background:linear-gradient(to top right,var(--ui-accent),color-mix(in srgb,var(--ui-accent) 78%,#000) calc(50% - .5px),transparent calc(50% + .5px));cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-ui="leaf-close"]:not(#_)::before{content:"";position:absolute;left:14%;bottom:14%;width:18px;height:18px;background:var(--ui-on-accent);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="leaf-close"]:not(#_):focus-visible{outline:3px solid var(--ui-ink);outline-offset:-5px}
@media (prefers-reduced-motion:reduce){[data-fold-panel]:not(#_){transition:none}}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "leaf-head"), title = make("h2", "leaf-title"), close = make("button", "leaf-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close");
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-fold-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const turn = (deg) => `perspective(1200px) rotateX(${deg}deg)`;
    const motion = over(el, { ...hinge(el, turn, 560), dismiss });
    let from = null, last = 0, time = 0, speed = 0, pull = 0, tall = 0;
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.button) return;
      from = { y: e.clientY, id: e.pointerId };
      last = e.clientY; time = e.timeStamp; speed = pull = 0; tall = el.offsetHeight;
      head.setPointerCapture?.(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      speed = (e.clientY - last) / Math.max(1, e.timeStamp - time);
      last = e.clientY; time = e.timeStamp;
      pull = e.clientY - from.y;
      motion.hold(turn(pull > 0 ? lean(tall, pull) : Math.max(-4, pull / 24)));
    });
    const up = (e) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      if (e.type === "pointerup" && (speed > .5 || pull > tall * .35)) return dismiss("drag");
      if (pull) motion.settle();
    };
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    return {
      get shown() { return motion.shown; },
      name(text) { title.textContent = text; el.setAttribute("aria-label", text || "Panel"); },
      show() { motion.show(); },
      hide(why) { motion.hide(why); },
    };
  };
