  // What spec/shared/ asks a set for: its colours by the job they do, its shapes as CSS, and how things arrive.
  const SIGN = "background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat";
  const look = {
    ac: "var(--drape-deep)", pick: "var(--drape-soft)", onPick: "var(--drape-on)", edge: "var(--drape-edge)", line: "var(--ui-line)", quiet: "var(--drape-quiet)",
    slot: "var(--drape-slot)", well: "var(--drape-well)", page: "var(--drape-page)", mid: "var(--drape-mark)", good: "var(--drape-good)", warn: "var(--drape-warn)", bad: "var(--drape-bad)",
    ease: "var(--drape-ease)", time: ".38s", round: "22px", small: "14px", strong: 640, plain: 440,
    title: (px) => `font:480 ${px}px/1.2 var(--ui-font);letter-spacing:-.015em`,
    figure: (px) => `font:400 ${px}px/1 var(--ui-font);letter-spacing:-.035em`,
    focus: "outline:3px solid var(--drape-deep);outline-offset:3px",
    /** Something to tap that can be chosen: a piece of a lower layer that comes up and lies on top. */
    key: (s, on) => `${s}{border-radius:22px;background:var(--drape-slot);box-shadow:inset 0 0 0 0 transparent;color:var(--ui-ink);transition:scale .36s var(--drape-ease),background .24s,box-shadow .24s}${s}${on}{background:var(--drape-top);box-shadow:inset 0 0 0 2px var(--drape-edge),0 3px 9px var(--drape-shade);font-weight:640}${s}:active{scale:.965;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:3px}`,
    /** The main thing to press. */
    solid: (s) => `${s}{border-radius:27px;background:var(--drape-soft);box-shadow:inset 0 0 0 2px var(--drape-rim),0 4px 12px var(--drape-shade);color:var(--drape-on);font-weight:600;transition:scale .36s var(--drape-ease)}${s}:active{scale:.94;transition-duration:.09s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:3px}`,
    /** A small control beside other things: a light disc on top. */
    knob: (s) => `${s}{border-radius:22px;background:var(--drape-top);box-shadow:inset 0 0 0 1.75px var(--drape-edge),0 2px 6px var(--drape-shade);color:var(--ui-ink);transition:scale .36s var(--drape-ease)}${s}:active{scale:.88;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:3px}`,
    /** An icon to tap without a face of its own. */
    bare: (s) => `${s}{border-radius:22px;color:inherit;transition:scale .36s var(--drape-ease)}${s}:active{scale:.82;transition-duration:.08s}${s}:focus-visible{outline:3px solid var(--drape-deep);outline-offset:-2px}`,
    /** The frame of something you write in: an empty part behind it. */
    box: (s, busy, wrong) => `${s}{border-radius:22px;background:var(--drape-well);box-shadow:inset 0 0 0 2px var(--drape-edge);transition:box-shadow .26s}${busy}{box-shadow:inset 0 0 0 2.5px var(--drape-deep),0 6px 18px var(--drape-shade)}${wrong}{box-shadow:inset 0 0 0 2.5px var(--drape-bad)}`,
    /** A surface of its own on the page. */
    group: (s) => `${s}{border-radius:24px;background:var(--ui-surface)}`,
    /** A list that lies over the page for a moment. */
    float: (s) => `${s}{border:0;border-radius:26px;background:var(--drape-top);color:var(--ui-ink);box-shadow:inset 0 0 0 1.75px var(--drape-edge),0 10px 34px var(--drape-shade)}`,
    /** Something new comes in: it glides up and settles. */
    arrive: (el, time = 340, delay = 0) => { if (!calm.matches && el.animate) el.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay, easing: EASE, fill: "backwards" }); },
    /** Rings: the point at t, 0 to 1 clockwise from the top, in a picture of 200 by 200, and how thick the line is. */
    ring: (t) => [100 + 84 * Math.sin(t * 2 * Math.PI), 100 - 84 * Math.cos(t * 2 * Math.PI)], band: 20, thick: 30,
  };
