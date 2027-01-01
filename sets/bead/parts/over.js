  /** A surface that grows out of what was tapped: it starts as that thing's size and place, and opens from there. */
  const grow = (el, else_) => {
    let from = null;
    const frame = (box, soft) => {
      const w = el.offsetWidth, h = el.offsetHeight, now = el.getBoundingClientRect(), wide = Math.min(w, box.width), high = Math.min(h, box.height), side = (w - wide) / 2;
      return { transform: `translate(${Math.round(box.left + box.width / 2 - now.left - now.width / 2)}px,${Math.round(box.top - now.top)}px)`, clipPath: `inset(0 ${side}px ${h - high}px ${side}px round ${Math.min(26, high / 2)}px)`, opacity: soft };
    };
    return {
      rest: { transform: "none", clipPath: "inset(-60px -60px -60px -60px round 80px)", opacity: 1 },
      away: (leaving) => {
        if (!leaving) from = fresh() && finger.box?.width ? finger.box : null;
        return from ? frame(from, 0) : else_();
      },
    };
  };
  // Brings something over the page and takes it away again. away() is how it looks while it waits, as a keyframe.
  const over = (el, { away, rest = { transform: "none" }, time = 320, dismiss, inside }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 187, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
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
        const start = away();
        go(start.clipPath ? [start, { opacity: 1, offset: .22 }, rest] : [start, rest], { duration: time, easing: EASE });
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
        const leaving = go([from ? { transform: from } : rest, away(true)], { duration: 173, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 253, easing: EASE }); },
      hold() { move?.cancel(); },
    };
  };
