  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--inlay-ac)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--ui-ink-3)", line: "var(--ui-line)", quiet: "var(--ui-ink-2)",
    slot: "var(--inlay-slot)", well: "var(--inlay-page)", page: "var(--inlay-page)", mid: "var(--ui-ink-3)", good: "var(--ui-good)", warn: "var(--ui-warn)", bad: "var(--ui-bad)",
    ease: "var(--inlay-ease)", time: ".28s", round: "14px", small: "9px", strong: 700, plain: 450,
    title: (px) => `font:700 ${px}px/1.2 var(--ui-font);letter-spacing:-.015em`,
    figure: (px) => `font:700 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: "outline:3px solid var(--inlay-ac);outline-offset:2px",
    /** Something to tap that can be chosen: a tile in the page that turns solid. */
    key: (s, on) => `${s}{border-radius:12px;background:var(--inlay-slot);color:var(--ui-ink)}${s}${on}{background:var(--ui-primary);color:var(--ui-on-primary);font-weight:700}${s}:active{box-shadow:inset 0 0 0 3px color-mix(in srgb,currentColor 45%,transparent)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:12px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650}${s}:active{box-shadow:inset 0 0 0 4px color-mix(in srgb,currentColor 45%,transparent)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** A small control beside other things: a tile. */
    knob: (s) => `${s}{border-radius:10px;background:var(--inlay-slot);color:var(--ui-ink)}${s}:active{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:2px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:10px;color:inherit}${s}:active{background:var(--ui-primary);color:var(--ui-on-primary)}${s}:focus-visible{outline:3px solid var(--inlay-ac);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:12px;box-shadow:inset 0 0 0 2px var(--ui-ink-3)}${busy}{box-shadow:inset 0 0 0 2.5px var(--ui-primary)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--ui-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:14px;background:var(--ui-surface)}`,
    /** A list that lies over the page for a moment: a piece of the frame. */
    float: (s) => `${s}{border:0;border-radius:14px;background:var(--inlay-frame);color:var(--inlay-on)}`,
    /** Something new comes in: it slides out of its groove. */
    arrive: (el, time = 260, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(18px)", clipPath: "inset(0 -4px 18px -4px)" }, { transform: "none", clipPath: "inset(-4px)" }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings are squares with round corners: the point at t, 0 to 1 clockwise from the middle of the top, in a picture of 200 by 200. */
    ring: (t) => {
      const R = 56, flat = 176 - 2 * R, turn = R * Math.PI / 2, side = flat + turn;
      let d = t * 4 * side + flat / 2, i = Math.floor(d / side + 1e-9);
      d -= i * side;
      const a = Math.max(0, d - flat) / R, x = -flat / 2 + Math.min(d, flat) + R * Math.sin(a), y = -flat / 2 - R * Math.cos(a), k = (i % 4) * Math.PI / 2;
      return [100 + x * Math.cos(k) - y * Math.sin(k), 100 + x * Math.sin(k) + y * Math.cos(k)];
    }, band: 20, thick: 28,
  };
