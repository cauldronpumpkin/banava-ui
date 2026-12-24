  // Brings something over the page and takes it away again, from wherever it is at that moment.
  // enter(from) and leave(from) return animations, the longest first; from is a transform, or "" at rest.
  const over = (el, { enter, leave, dismiss }) => {
    let end = null, live = [], dim = null, gone = null;
    if (el.showPopover) el.popover = "manual";
    el.tabIndex = -1;
    const run = (list) => { live.forEach((one) => one.cancel()); live = calm.matches || !el.animate ? [] : list(); };
    const still = () => live.some((one) => one.playState === "running") ? getComputedStyle(el).transform.replace("none", "") : el.style.transform;
    const shade = (from, to) => {
      dim?.cancel();
      dim = null;
      if (calm.matches) return;
      try { dim = el.animate({ opacity: [from, to] }, { duration: 240, easing: "ease-out", fill: to ? "none" : "forwards", pseudoElement: "::backdrop" }); } catch { /* it just doesn't fade */ }
    };
    return {
      get shown() { return !!end; },
      show() {
        if (end) return;
        const from = still();
        gone?.();
        el.toggleAttribute("data-shown", true);
        try { el.showPopover?.(); } catch { /* already in front */ }
        end = layer(el, dismiss);
        el.scrollTop = 0;
        run(() => enter(from));
        shade(0, 1);
        el.focus({ preventScroll: true });
      },
      hide(why) {
        if (!end) return;
        const from = still();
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
        run(() => leave(from));
        shade(1, 0);
        const last = live[0];
        if (last) last.onfinish = () => { if (gone === done) { done(); run(() => []); } }; else done();
      },
      /** While a finger holds it, and when the finger lets go. */
      hold(transform) { live.forEach((one) => one.cancel()); live = []; el.style.transform = transform; },
      settle() { const from = still(); el.style.transform = ""; run(() => enter(from)); },
    };
  };
  /** A leaf on a hinge: a pair of enter and leave. turn(deg) gives its transform, 0 when open. */
  const hinge = (el, turn, time = 520) => ({
    enter: (from) => [el.animate([{ transform: from || turn(88) }, { transform: turn(0) }], { duration: time, easing: curve("spring") })],
    leave: (from) => [el.animate([{ transform: from || turn(0) }, { transform: turn(90) }], { duration: 210, easing: "cubic-bezier(.45,0,.9,.6)", fill: "forwards" })],
  });
