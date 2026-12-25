  // Brings something over the page and takes it away again: a field of bars grows, closes up into a panel, and its
  // words follow. from() is where the bars start, in pixels from the left; down() is true for one that hangs from above.
  const over = (el, { from, down, time = 340, dismiss, slide }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (a, b) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [a, b] }, { duration: 180, easing: "ease-out", fill: b ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
    };
    return {
      get shown() { return !!end; },
      show() {
        if (end) return;
        gone?.();
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = layer(el, dismiss);
        el.scrollTop = 0;
        if (!calm.matches) { go(rise(el, { from: from?.(), down: down?.(), time }), { duration: time }); follow(el.children); }
        shade(0, 1);
        el.focus({ preventScroll: true });
      },
      hide(why, at) {
        if (!end) return;
        end(why === "back");
        end = null;
        const done = gone = () => {
          if (gone !== done) return;
          gone = null;
          el.style.transform = "";
          try { el.hidePopover?.(); } catch { /* already hidden */ }
          el.toggleAttribute("data-shown", false);
          dim?.cancel();
        };
        // One pulled away by a finger goes on the way it was going; any other falls back into bars.
        const leaving = calm.matches ? null : at ? go([{ transform: at }, { transform: slide?.() || at }], { duration: 170, easing: "cubic-bezier(.3,0,.8,.6)", fill: "forwards" }) : go(rise(el, { from: from?.(), down: down?.(), out: true, time: 200 }), { duration: 200, fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(at) { go([{ transform: at }, { transform: "none" }], { duration: 320, easing: EASE }); },
      hold() { move?.cancel(); },
    };
  };
