  // A panel that comes up from the bottom as the top plate of a pile; the two under it show along its upper edge and
  // land a moment later. What it holds is dealt onto it. A short bar shows that it can be pulled.
  const pile = (far) => `0 60px 0 var(--ui-raised),inset 0 1.25px 0 var(--deck-edge),0 ${-far * 4 - 5}px 0 -5px var(--deck-side),0 ${-far * 4 - 5}px 0 -3.75px var(--deck-edge),0 ${-far * 8 - 11}px 0 -11px var(--deck-under),0 ${-far * 8 - 11}px 0 -9.75px var(--deck-edge)`;
  style("deck-panel", `
[data-deck-panel]:not(#_){display:none;position:fixed;z-index:60;inset:auto 0 0;width:auto;max-width:560px;height:auto;max-height:calc(100vh - var(--safe-top,0px) - 34px);max-height:calc(100dvh - var(--safe-top,0px) - 34px);margin:0 auto;box-sizing:border-box;border:0 solid transparent;border-bottom-width:var(--safe-bottom,env(safe-area-inset-bottom,0px));border-radius:20px 20px 0 0;padding:0 20px 24px;overflow:hidden auto;overscroll-behavior:contain;background:var(--ui-raised);color:var(--ui-ink);font:400 var(--ui-text)/1.45 var(--ui-font);box-shadow:${pile(1)};outline:0}
[data-deck-panel]:not(#_)[data-shown]{display:block}
${veil("[data-deck-panel]:not(#_)","rgb(4 5 6/.68)")}
[data-ui="deck-head"]:not(#_){position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:12px;margin:0 -20px 14px;padding:24px 16px 10px 20px;border-radius:20px 20px 0 0;background:linear-gradient(var(--deck-edge) 0 0) 50% 10px/38px 4px no-repeat var(--ui-raised);box-shadow:inset 0 1.25px 0 var(--deck-edge);touch-action:none;cursor:grab}
[data-ui="deck-title"]:not(#_){flex:1;min-width:0;margin:0;font:660 23px/1.25 var(--ui-font);letter-spacing:-.02em;color:inherit;overflow-wrap:break-word}
[data-ui="deck-close"]:not(#_){all:unset;position:relative;flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .34s var(--deck-spring),box-shadow .2s}
[data-ui="deck-close"]:not(#_)::before{content:"";width:21px;height:21px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="deck-close"]:not(#_):active{translate:0 3px;box-shadow:var(--deck-one-down);transition-duration:.05s}
[data-ui="deck-close"]:not(#_):focus-visible{outline:3px solid var(--deck-deep);outline-offset:4px}`);

  /** Turns an element into such a panel. dismiss(why) is asked to close it; call hide(why) to do so. */
  const panel = (el, dismiss) => {
    const make = (tag, name) => { const part = doc.createElement(tag); part.dataset.ui = name; return part; };
    const head = make("header", "deck-head");
    const title = make("h2", "deck-title");
    const close = make("button", "deck-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.setAttribute("data-ui-exit", "");
    setIcon(close, "close", 2.1);
    close.addEventListener("click", () => dismiss("button"));
    head.append(title, close);
    el.toggleAttribute("data-deck-panel", true);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.prepend(head);
    // Whoever fills the panel may swap everything in it; the header comes back.
    new MutationObserver(() => { if (!head.isConnected) el.prepend(head); }).observe(el, { childList: true });
    const motion = over(el, { away: () => ({ transform: `translateY(${el.offsetHeight + 40}px)` }), dismiss, pile, inside: () => [...el.children].filter((one) => one !== head).flatMap((one) => (one.children.length > 1 && el.children.length < 4 ? [...one.children] : [one])) });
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
