  // Reed is drawn with fine upright bars, one every 6 px. At rest they are a row of short ticks; what is chosen or
  // touched makes them rise, and a panel is a field of them that grows and closes up. Only CSS and short animations
  // that end by themselves: nothing runs while nothing moves.
  // --reed-ac is the app's main colour as a bar, a tick or a word: darker on a light page, lighter on a dark one.
  const clear = (limit) => `--reed-ac:oklab(from var(--ui-primary) ${limit} a b)`;
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const SPRING = "linear(0,.09 4%,.31 9%,.62 16%,.86 23%,1.01 31%,1.06 39%,1.065 46%,1.035 57%,1.007 70%,.998 82%,1)";
  style("reed", `
:where(:root){--reed-ease:cubic-bezier(.2,.9,.25,1);--reed-ac:var(--ui-primary);--reed-mid:var(--ui-ink-3);--reed-soft:color-mix(in srgb,var(--ui-ink) 9%,transparent)}
@supports (animation-timing-function:linear(0,1)){:where(:root){--reed-ease:${SPRING}}}
@supports (color:oklab(from red l a b)){:where(:root){${clear("min(l,.47)")}}${nights(clear("max(l,.78)"))}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@property --_p{syntax:"<number>";inherits:false;initial-value:.5}
@property --_k{syntax:"<number>";inherits:false;initial-value:0}
@property --reed-wide{syntax:"<length>";inherits:false;initial-value:3px}
@property --reed-press{syntax:"<number>";inherits:false;initial-value:0}
@keyframes reed-breathe{50%{opacity:.45}}
@keyframes reed-sweep{from{--_p:0}to{--_p:1}}`);
  const EASE = globalThis.CSS?.supports?.("animation-timing-function", "linear(0,1)") ? SPRING : "cubic-bezier(.2,.9,.25,1)";
  /** Titles and large figures: the theme's display font if it has one. */
  const big = "var(--ui-display,var(--ui-font))";
  const SOLID = (colour) => `linear-gradient(${colour} 0 0)`;
  /** A field of bars, as a background: 3 px wide unless you say, one every 6 px. */
  const bars = (colour, wide = "3px") => `repeating-linear-gradient(90deg,${colour} 0 ${wide},transparent 0 6px)`;
  /** A row of short ticks along the lower edge: the sign of something that can be chosen or written in. */
  const ticks = (colour = "var(--reed-mid)", high = "4px") => `${bars(colour)} 0 100%/100% ${high} no-repeat`;
  /** A solid face whose ends come apart into bars, n of them on each side, or only at the left. The colour lies in --_face. */
  const ends = (n = 4, colour = "var(--_face)", both = true) => {
    const at = (way) => {
      let stops = "";
      for (let i = 0; i < n; i++) { const w = 1.4 + (i + .5) / n * 4.2, a = i * 6 + (6 - w) / 2; stops += `,transparent 0 ${a.toFixed(1)}px,${colour} 0 ${(a + w).toFixed(1)}px`; }
      return `linear-gradient(${way}${stops},transparent 0) ${way === "90deg" ? 0 : "100%"} 0/${n * 6}px 100% no-repeat`;
    };
    return both ? `${at("90deg")},${at("270deg")},${SOLID(colour)} 50% 0/calc(100% - ${n * 12 - 1}px) 100% no-repeat` : `${at("90deg")},${SOLID(colour)} 100% 0/calc(100% - ${n * 6 - .5}px) 100% no-repeat`;
  };
  /** Where the bars rise: a swell as wide as `wide`, whose middle lies at --_p (0 to 1) of the row, over ticks of `low`. */
  const HILL = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0 100C24 100 26 0 50 0S76 100 100 100z'/%3E%3C/svg%3E")`;
  const swell = (wide, low = "4px") => ["-webkit-mask", "mask"].map((mask) => `${mask}:${HILL} calc(var(--_p)*100% + (var(--_p) - .5)*${wide}px) 100%/${wide}px 100% no-repeat,${SOLID("#000")} 0 100%/100% ${low} no-repeat`).join(";");
  /** What is chosen fills up: the bars of its face rise, then close. As keyframes, in parts of the box. */
  const RISE = (() => {
    const N = 14, at = (high, wide) => `polygon(0% 101%,${Array.from({ length: N }, (_, i) => { const a = (i + .5 - wide / 2) / N * 100, b = (i + .5 + wide / 2) / N * 100, y = 101 - 102 * Math.max(0, Math.min(1, high(i / (N - 1))))
      ; return `${a.toFixed(1)}% 101%,${a.toFixed(1)}% ${y.toFixed(0)}%,${b.toFixed(1)}% ${y.toFixed(0)}%,${b.toFixed(1)}% 101%`; }).join(",")})`;
    const hill = (x) => 1 - (2 * x - 1) ** 2;
    return `@keyframes reed-rise{0%{clip-path:${at(() => .06, .5)}}40%{clip-path:${at((x) => .3 + .75 * hill(x), .62)}}75%{clip-path:${at(() => 1, .9)}}100%{clip-path:${at(() => 1, 1.06)}}}`;
  })();
  style("reed-rise", RISE);

  // ---- Bars that move one by one: a comb of them as a clip-path, worked out for a few moments of the movement.
  const settle = (t, w = 19, z = .8) => { if (t <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
  /** high(x) is how much of a bar shows, 0 to 1, from the foot (or from the top); gap(x) the room between two, 0 to 6. */
  const comb = (w, h, high, gap, down) => {
    const foot = down ? -2 : h + 60, points = [];
    for (let x = -6; x < w + 6; x += 6) {
      const g = gap(x + 3) / 2 - .4, up = Math.max(0, Math.min(1.02, high(x + 3))), y = (down ? up * (h + 60) : h + 60 - up * (h + 72)).toFixed(1), a = (x + g).toFixed(1), b = (x + 6 - g).toFixed(1);
      points.push(`${a}px ${foot}px,${a}px ${y}px,${b}px ${y}px,${b}px ${foot}px`);
    }
    return `polygon(${points.join(",")})`;
  };
  /** The moments of a comb between open and shut. from: where along the width it starts. */
  const rise = (el, { from, down = false, out = false, time = 340 } = {}) => {
    const w = el.offsetWidth, h = el.offsetHeight, mid = from ?? w / 2, far = Math.max(mid, w - mid, 1), steps = 12, frames = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * time / 1000, late = (x) => (Math.abs(x - mid) / far) ** 1.8 * (out ? .05 : .07), last = i === steps;
      if (out) frames.push(comb(w, h, (x) => last ? 0 : 1 - Math.min(1, Math.max(0, (t - late(x)) / (time / 1000 - .06))) ** 2, (x) => last ? 3 : Math.min(3, Math.max(0, t - late(x)) * 60), down));
      else frames.push(comb(w, h, (x) => last ? 1.02 : settle(t - late(x)), (x) => last ? 0 : Math.max(0, 3 - Math.max(0, t - late(x) - .02) * 42), down));
    }
    return frames.map((clipPath) => ({ clipPath }));
  };
  /** Something comes in as bars that close up; its words follow a moment later. */
  const grow = (el, options = {}) => {
    if (calm.matches || !el.animate || !el.offsetWidth) return null;
    const time = options.time || 340;
    return el.animate(rise(el, options), { duration: time, delay: options.delay || 0, fill: "backwards" });
  };
  const follow = (list, delay = 90) => { if (!calm.matches) [...list].slice(0, 9).forEach((el, i) => el.animate?.([{ opacity: 0, translate: "0 9px" }, { opacity: 1, translate: "0 0" }], { duration: 260, delay: delay + i * 22, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" })); };

  // A finger on a solid face: the bars under it dip, and a ring of dips runs outwards. --reed-press says what does it:
  // 1 for a solid face, 2 for something whose ticks rise where it is touched.
  const pressed = (window.__reed ||= { x: null });
  if (!pressed.on) {
    pressed.on = true;
    addEventListener("pointerdown", (e) => {
      pressed.x = e.clientX;
      for (let el = e.target, i = 0; el?.nodeType === 1 && i < 5; el = el.parentElement, i++) {
        const kind = +getComputedStyle(el).getPropertyValue("--reed-press");
        if (!kind) continue;
        const box = el.getBoundingClientRect(), x = e.clientX - box.left;
        if (kind === 2) { el.style.setProperty("--reed-x", `${x.toFixed(0)}px`); return; }
        if (calm.matches || !el.animate || !box.width) return;
        const w = el.offsetWidth, h = el.offsetHeight, deep = Math.min(9, h * .17), frames = [];
        for (let k = 0; k <= 16; k++) {
          const t = k / 16 * .46, dip = (at) => { const u = t - Math.abs(at - x) * .0011; return u <= 0 || k === 16 ? 0 : Math.max(0, Math.sin(u * 19)) * Math.exp(-u * 6.5 - Math.abs(at - x) / 170); };
          const top = [], foot = [];
          for (let at = -6; at < w + 6; at += 6) { const d = dip(at + 3), y = d * deep * 1.7, g = d * 1.5 - .4; top.push(`${(at + g).toFixed(1)}px ${(y - 1).toFixed(1)}px,${(at + 6 - g).toFixed(1)}px ${(y - 1).toFixed(1)}px`); foot.unshift(`${(at + 6 - g).toFixed(1)}px ${(h + 1 - y * .5).toFixed(1)}px,${(at + g).toFixed(1)}px ${(h + 1 - y * .5).toFixed(1)}px`); }
          frames.push({ clipPath: `polygon(${top.join(",")},${foot.join(",")})` });
        }
        el.animate(frames, { duration: 460 });
        return;
      }
    }, { capture: true, passive: true });
  }
  /** Only the swell, without the ticks beside it. */
  const hill = (wide) => ["-webkit-mask", "mask"].map((mask) => `${mask}:${HILL} calc(var(--_p)*100% + (var(--_p) - .5)*${wide}px) 100%/${wide}px 100% no-repeat`).join(";");
  /** Bars that rise along the lower edge where a finger is. */
  const touch = (s, on = `${s}:active`) => `${s}{--reed-press:2}${s}::after{content:"";position:absolute;inset:auto 0 0;height:15px;pointer-events:none;background:${bars("var(--reed-ac)", "3.5px")};${["-webkit-mask", "mask"].map((mask) => `${mask}:${HILL} calc(var(--reed-x,50%) - 80px) 100%/160px 100% no-repeat`).join(";")};scale:1 0;transform-origin:0 100%;transition:scale .4s var(--reed-ease)}${on}::after{scale:1 1;transition-duration:.14s}@media (prefers-reduced-motion:reduce){${s}::after{transition:none}}`;
