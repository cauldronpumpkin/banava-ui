  // Drape's tones and motion. Layers lie over each other, one calm tone deeper each time. --drape-page is the
  // layer a component lies on, --drape-slot a tone below it, --drape-mark a mid tone that is
  // easy to see on it, --drape-well the inside of a box to write in, --drape-top the light piece that marks what is chosen.
  // --drape-soft is the main colour as a mid tone, --drape-on the dark text on it, --drape-rim its outline.
  // --drape-quiet, -edge, -deep, -good, -warn and -bad are the theme's own colours, kept dark (at night: light)
  // enough to be read on every layer.
  // (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const lab = (from, l, by = "1") => `oklab(from var(${from}) ${l} calc(a*${by}) calc(b*${by}))`;
  const calmed = "min(.7,.06/max(hypot(a,b),.0001))"; // A strong colour gets quieter; a quiet one stays.
  const reads = { quiet: ["--ui-ink-2", ".42", ".83"], edge: ["--ui-ink-3", ".5", ".76"], deep: ["--ui-primary", ".46", ".8"], good: ["--ui-good", ".405", ".84"], warn: ["--ui-warn", ".43", ".84"], bad: ["--ui-bad", ".42", ".85"] };
  const read = (how) => Object.entries(reads).map(([name, from]) => `--drape-${name}:${how(...from)}`).join(";");
  const LAYERS = ":root,ui-card,ui-sheet,ui-dialog,[data-drape-panel],[data-drape-on]";
  style("drape", `
:where(:root){--drape-ease:cubic-bezier(.22,.8,.2,1);--drape-step:-.032;--drape-dip:-.08;--drape-mid:.63;--drape-lay:0;--drape-over:0;--drape-lift:0;--drape-page:var(--ui-bg);--drape-shade:rgb(var(--ui-shade)/.2);--drape-knob:#fcfcfd;--drape-soft:color-mix(in srgb,var(--ui-primary) 45%,#fff);--drape-on:#17202b;--drape-rim:var(--ui-primary);--drape-bar:color-mix(in srgb,var(--ui-ink) 14%,var(--ui-surface));--drape-top:var(--ui-raised);--drape-well:var(--ui-bg);${read((from) => `var(${from})`)}}
${nights("--drape-step:.043;--drape-dip:.09;--drape-mid:.61;--drape-over:1.4;--drape-lift:.13;--drape-shade:rgb(var(--ui-shade)/.5);--drape-soft:var(--ui-primary);--drape-on:var(--ui-on-primary);--drape-rim:transparent;--drape-top:color-mix(in srgb,var(--ui-ink) 17%,var(--ui-raised))")}
:where(ui-card){--drape-page:var(--ui-surface);--drape-lay:0}
:where(ui-sheet,ui-dialog,[data-drape-panel]){--drape-page:var(--ui-raised);--drape-lay:var(--drape-over)}
:where([data-drape-on="1"]){--drape-page:var(--ui-surface);--drape-lay:0}
:where(ui-card[data-deep="2"],[data-drape-on="2"]){--drape-page:color-mix(in srgb,var(--ui-ink) 5%,var(--ui-surface));--drape-lay:1}
:where(ui-card[data-deep="3"],[data-drape-on="3"]){--drape-page:color-mix(in srgb,var(--ui-ink) 10%,var(--ui-surface));--drape-lay:2}
:where(${LAYERS}){--drape-slot:color-mix(in srgb,var(--ui-ink) 12%,var(--drape-page));--drape-mark:var(--drape-edge)}
@supports (color:oklab(from red l calc(a*${calmed}) b)){:where(:root){--drape-soft:${lab("--ui-primary", ".79", calmed)};--drape-on:${lab("--ui-primary", ".235", "min(1,.03/max(hypot(a,b),.0001))")};--drape-rim:${lab("--ui-primary", ".52", "min(1,.07/max(hypot(a,b),.0001))")};--drape-bar:${lab("--ui-surface", "calc(l + 3*var(--drape-step))", "2")};--drape-top:${lab("--ui-raised", "calc(l + var(--drape-lift))", "1.3")};${read((from, day) => lab(from, `min(l,${day})`))}}${nights(`--drape-rim:transparent;${read((from, day, night) => lab(from, `max(l,${night})`))}`)}
:where(ui-card[data-deep="2"],[data-drape-on="2"]){--drape-page:${lab("--ui-surface", "calc(l + var(--drape-step))", "1.4")}}
:where(ui-card[data-deep="3"],[data-drape-on="3"]){--drape-page:${lab("--ui-surface", "calc(l + 2*var(--drape-step))", "1.7")}}
:where(${LAYERS}){--drape-slot:${lab("--ui-surface", "calc(l + var(--drape-dip) + var(--drape-lay)*var(--drape-step))", "2.2")};--drape-mark:${lab("--ui-ink-3", "calc(var(--drape-mid) + var(--drape-lay)*var(--drape-step))")}}}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes drape-breathe{50%{opacity:.45}}
@keyframes drape-rise{0%{transform:translateY(7px);opacity:0}}
@keyframes drape-grow{0%{transform:scale(.4);opacity:0}}`);
  const EASE = "cubic-bezier(.22,.8,.2,1)";
  /** Puts a piece in its place. The first time it is simply there; after that it glides over from where it is. */
  const settle = (el, place, jump) => {
    if (jump) el.style.transition = "none";
    Object.assign(el.style, place);
    if (jump) { el.getBoundingClientRect(); el.style.transition = ""; }
  };
  /** What a layer carries arrives just after it, one thing after the other. It can be tapped meanwhile. */
  const follow = (things, { by = 14, wait = 50, apart = 26, time = 340 } = {}) => {
    if (calm.matches) return;
    things.slice(0, 9).forEach((el, i) => el.animate?.([{ transform: `translateY(${by}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: time, delay: wait + i * apart, easing: EASE, fill: "backwards" }));
  };
