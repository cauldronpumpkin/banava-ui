  /** The edges of two more plates beside one that came in from the left. */
  const beside = (far) => `inset -1.25px 0 0 var(--deck-edge),inset 0 1.25px 0 var(--deck-edge),inset 0 -1.25px 0 var(--deck-edge),${far * 4 + 5}px 0 0 -5px var(--deck-side),${far * 4 + 5}px 0 0 -3.75px var(--deck-edge),${far * 8 + 11}px 0 0 -11px var(--deck-under),${far * 8 + 11}px 0 0 -9.75px var(--deck-edge)`;
  // Brings something over the page and takes it away again. away() is how it looks while it waits, as a keyframe.
  const over = (el, { away, rest = { transform: "none" }, time = 420, dismiss, inside, pile }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 200, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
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
        go([away(), rest], { duration: time, easing: EASE });
        // The plates under it land a moment after it.
        if (pile && !calm.matches) el.animate?.([{ boxShadow: pile(0) }, { boxShadow: pile(0), offset: .35, easing: SPRING }, { boxShadow: pile(1) }], { duration: time + 260 });
        shade(0, 1);
        if (inside) follow(inside());
        el.focus({ preventScroll: true });
      },
      hide(why, from) {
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
        const leaving = go([from ? { transform: from } : rest, away()], { duration: 190, easing: "cubic-bezier(.45,0,.85,.6)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 380, easing: SPRING }); },
      hold() { move?.cancel(); },
    };
  };
