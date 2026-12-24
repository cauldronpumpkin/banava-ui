  // Panels that open like a concertina, each hinged to the one before.
  /** Returns the animations. up: the first panel is the lowest and the others stand on it. */
  const pleat = (panels, { open = true, up = false, time = open ? 460 : 200 } = {}) => {
    if (calm.matches || !panels[0]?.animate) return [];
    const size = panels.map((el) => el.offsetHeight), n = panels.length, lag = open ? .3 / n : 0, far = 900, steps = 20;
    const frames = panels.map(() => []), shades = panels.map(() => []);
    for (let s = 0; s <= steps; s++) {
      let y = 0, z = 0, rest = 0;
      panels.forEach((_, i) => {
        const t = open ? Math.min(1, Math.max(0, (s / steps - i * lag) / (1 - n * lag))) : s / steps;
        const flat = open ? 1 - Math.exp(-6.5 * t) * Math.cos(7.5 * t) * (1 - t) : 1 - t * t;
        const a = Math.abs(1 - flat) * 88 * Math.PI / 180, away = i % 2 ? 1 : -1, deep = size[i] * Math.sin(a) * away;
        const sign = up ? -1 : 1;
        frames[i].push({ transform: `translateY(${(sign * (y - rest)).toFixed(2)}px) perspective(${far}px) translateZ(${z.toFixed(2)}px) rotateX(${(sign * away * a * 180 / Math.PI).toFixed(2)}deg)` });
        shades[i].push(Math.sin(a) * (i % 2 ? .12 : .34));
        y += size[i] * Math.cos(a) * far / (far - z - deep);
        rest += size[i];
        z = Math.min(0, z + deep);
      });
    }
    return panels.flatMap((el, i) => {
      el.style.transformOrigin = up ? "50% 100%" : "50% 0";
      const options = { duration: time, fill: open ? "backwards" : "forwards" };
      return [el.animate(frames[i], options), el.animate({ opacity: shades[i] }, { ...options, pseudoElement: "::after" })];
    });
  };
