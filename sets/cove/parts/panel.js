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
