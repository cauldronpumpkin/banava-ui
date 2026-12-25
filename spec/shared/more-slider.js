  // Two range inputs in one slider: from and to, on the same track. A finger takes the nearer one.
  const twoStyle = `
ui-slider[data-two]{touch-action:pan-y;cursor:pointer;-webkit-tap-highlight-color:transparent}
ui-slider[data-two]>input{pointer-events:none}
ui-slider>[data-ui="track"][data-low]{z-index:1}
ui-slider:not([data-two])>[data-ui="track"][data-low]{display:none}
ui-slider[data-two]>input:focus-visible{outline:0}
ui-slider[data-two]:has(>input:focus-visible){outline:3px solid ${look.ac};outline-offset:6px;border-radius:${look.small}}`;
  const twoInputs = (el) => [...el.children].filter((one) => one.localName === "input").slice(0, 2);
  const dragTwo = (el) => {
    let on = null, was = "";
    const at = (e) => { const box = el.track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - box.left - 17) / (box.width - 34))); };
    const put = (input, part, end) => {
      const [low, high] = twoInputs(el), min = +low.min || 0, max = +(low.max || 100), before = input.value;
      let value = min + part * (max - min);
      value = input === low ? Math.min(value, +high.value) : Math.max(value, +low.value);
      input.value = value;
      if (input.value !== before) input.dispatchEvent(new Event("input", { bubbles: true }));
      if (end && input.value !== was) input.dispatchEvent(new Event("change", { bubbles: true }));
    };
    el.addEventListener("pointerdown", (e) => {
      const [low, high] = twoInputs(el), box = el.track.getBoundingClientRect();
      if (!high || low.disabled || e.button || e.clientY < box.top - 2 || e.clientY > box.bottom + 2) return;
      const part = at(e), places = [low, high].map((one) => (one.value - (+low.min || 0)) / ((+(low.max || 100) - (+low.min || 0)) || 1));
      on = Math.abs(part - places[0]) < Math.abs(part - places[1]) || part < places[0] ? low : high;
      was = on.value;
      el.setPointerCapture?.(e.pointerId);
      put(on, part);
      on.focus({ preventScroll: true, focusVisible: false });
    });
    el.addEventListener("pointermove", (e) => { if (on) put(on, at(e)); });
    el.addEventListener("pointerup", (e) => { if (on) { put(on, at(e), true); on = null; } });
    el.addEventListener("pointercancel", () => { if (on) { on.value = was; on.dispatchEvent(new Event("input", { bubbles: true })); on = null; } });
    // The keys move one input alone; it stops at the other.
    el.addEventListener("input", (e) => { const [low, high] = twoInputs(el); if (!high) return; if (e.target === low && +low.value > +high.value) low.value = high.value; if (e.target === high && +high.value < +low.value) high.value = low.value; }, true);
  };
