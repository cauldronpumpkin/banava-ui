  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const GIVE = "transition:scale .213s var(--bead-ease),box-shadow .133s,color .107s", SHOWN = "outline:3px solid var(--bead-live);outline-offset:3px";
  const look = {
    ac: "var(--bead-live)", pick: "var(--ui-primary)", onPick: "var(--ui-on-primary)", edge: "var(--bead-edge)", line: "var(--ui-line)", quiet: "var(--bead-quiet)",
    slot: "var(--bead-slot)", well: "var(--bead-top)", page: "var(--bead-page)", mid: "var(--bead-edge)", good: "var(--bead-good)", warn: "var(--bead-warn)", bad: "var(--bead-bad)",
    ease: "var(--bead-ease)", time: ".5s", round: "20px", small: "14px", strong: 650, plain: 500,
    title: (px) => `font:560 ${px}px/1.14 var(--ui-display,var(--ui-font));letter-spacing:-.016em`,
    figure: (px) => `font:600 ${px}px/1 var(--ui-font);letter-spacing:-.022em`,
    focus: SHOWN,
    /** Something to tap that can be chosen: a plain piece; chosen, it is the dark bead. */
    key: (s, on) => `${s}{border-radius:20px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}${on}{background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary)}${s}:active{scale:.95;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:28px;background:var(--bead-key);box-shadow:var(--bead-ksh);color:var(--ui-on-primary);font-weight:600;${GIVE}}${s}:active{scale:.965;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** A small control beside other things: a round piece. */
    knob: (s) => `${s}{border-radius:22px;background:var(--bead-top);box-shadow:var(--bead-sh);color:var(--ui-ink);${GIVE}}${s}:active{scale:.92;transition-duration:.053s}${s}:focus-visible{${SHOWN}}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:22px;color:inherit;${GIVE}}${s}:active{scale:.85;transition-duration:.053s}${s}:focus-visible{outline:3px solid var(--bead-live);outline-offset:-2px}`,
    /** The frame of something you write in: white on the page, grey in a card. While you write, a line of the accent goes round it. */
    box: (s, busy, wrong) => `${s}{border-radius:20px;background:var(--bead-top);box-shadow:inset 0 0 0 0 var(--bead-live),var(--bead-sh);transition:box-shadow .16s var(--bead-ease)}${busy}{box-shadow:inset 0 0 0 2px var(--bead-live),var(--bead-sh)}${wrong}{box-shadow:inset 0 0 0 2px var(--bead-bad),var(--bead-sh)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:26px;background:var(--bead-top);box-shadow:var(--bead-sh)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:22px;background:var(--ui-raised);color:var(--ui-ink);box-shadow:var(--bead-high)}`,
    /** Something new comes in: it grows a little as it rises. */
    arrive: (el, time = 280, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(14px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 88 * Math.sin(t * 2 * Math.PI), 100 - 88 * Math.cos(t * 2 * Math.PI)], band: 17, thick: 23,
  };
