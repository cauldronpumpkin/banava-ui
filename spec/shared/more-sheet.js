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
