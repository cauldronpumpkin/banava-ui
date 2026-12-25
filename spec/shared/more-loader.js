  // over: a loader that takes the place of a part of the page, which goes pale and can't be tapped until the loader is gone.
  const overStyle = `
ui-loader[over]{position:absolute;z-index:6;inset:0;display:flex;justify-content:center;box-sizing:border-box;padding:12px;border-radius:inherit}
ui-loader[over][hidden]{display:none}`;
  const coverPart = (el) => {
    const on = el.isConnected && el.hasAttribute("over") && !el.hidden;
    for (const [one, was] of el._under || []) { one.inert = false; one.style.opacity = was; }
    el._under = null;
    if (!on) return;
    const box = el.parentElement;
    if (getComputedStyle(box).position === "static") box.style.position = "relative";
    el._under = [...box.children].filter((one) => one !== el && !one.inert).map((one) => [one, one.style.opacity]);
    for (const [one] of el._under) { one.inert = true; one.style.opacity = .08; }
  };
