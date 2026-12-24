  // Brings something over the page and takes it away again. pose() is where it waits, as a transform.
  const curve = (name) => getComputedStyle(root).getPropertyValue(`--drift-${name}`).trim() || "ease-out";
  const over = (el, { pose, fade = false, time = 560, ease = "glide", dismiss }) => {
    let end = null, move = null, dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const go = (frames, options) => { move?.cancel(); move = calm.matches || !el.animate ? null : el.animate(frames, options); return move; };
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 260, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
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
        go([{ transform: pose(), opacity: fade ? 0 : 1 }, ...(fade ? [{ opacity: 1, offset: .3 }] : []), { transform: "none", opacity: 1 }], { duration: time, easing: curve(ease) });
        shade(0, 1);
        el.focus({ preventScroll: true });
      },
      hide(why, from = "none") {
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
        const leaving = go([{ transform: from, opacity: 1 }, { transform: pose(), opacity: fade ? 0 : 1 }], { duration: fade ? 180 : 260, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" });
        shade(1, 0);
        if (leaving) leaving.onfinish = () => { done(); leaving.cancel(); }; else done();
      },
      /** Back to rest from where a finger let go. */
      settle(from) { go([{ transform: from }, { transform: "none" }], { duration: 480, easing: curve("glide") }); },
      hold() { move?.cancel(); },
    };
  };
