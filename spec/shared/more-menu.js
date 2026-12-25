  // hold: a menu that opens by a long press on the thing in it, where the finger is. A tap still does what it did.
  const holdStyle = `
ui-menu[hold]>:not([data-ui]){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
ui-menu[hold][data-press]>:not([data-ui]){scale:.98;transition:scale .4s}`;
  const holdMenu = (el) => {
    let timer = 0, from = null;
    const stop = () => { clearTimeout(timer); timer = 0; from = null; el.toggleAttribute("data-press", false); };
    const open = (x, y) => {
      stop();
      if (el.open) return;
      el._finger = { left: x, right: x, top: y, bottom: y, width: 0, height: 0 };
      el.open = true;
      // Letting go is not a tap, neither on the thing nor beside the menu.
      const eat = (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, free = () => setTimeout(() => removeEventListener("click", eat, true), 60);
      addEventListener("click", eat, true);
      addEventListener("pointerup", free, { once: true, capture: true });
      addEventListener("pointercancel", free, { once: true, capture: true });
    };
    el.addEventListener("pointerdown", (e) => {
      if (!el.hold || el.open || e.button || !el.opener?.contains(e.target)) return;
      stop();
      from = { x: e.clientX, y: e.clientY };
      el.toggleAttribute("data-press", true);
      timer = setTimeout(() => { if (from) open(from.x, from.y); }, 480);
    });
    el.addEventListener("pointermove", (e) => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) stop(); });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, stop);
    addEventListener("scroll", stop, { capture: true, passive: true });
    // The phone's own long press, a mouse's other button, and the keyboard's menu key.
    el.addEventListener("contextmenu", (e) => {
      if (!el.hold || !el.opener?.contains(e.target)) return;
      e.preventDefault();
      if (from) return; // The finger is still down: the timer opens it.
      const box = el.opener.getBoundingClientRect();
      open(e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height / 2);
      if (e.pointerType !== "touch") dispatchEvent(new Event("pointercancel"));
    });
  };
