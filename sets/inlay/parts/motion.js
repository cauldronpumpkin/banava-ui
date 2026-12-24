  // Inlay's own colours and motion. --inlay-frame is the frame: the primary colour, never lighter than white
  // text can stand on, and a deeper shade of it on a dark page. --inlay-on is what is written on the frame.
  // --inlay-out is the page around the frame, also inside the header, which turns the other colours round.
  // --inlay-page is what lies behind a component, so an opening can join it; --inlay-slot is a groove in that.
  // --inlay-ac is the accent as a tick on the page, dark or light enough to be seen there.
  // (Mixed in OKLab: in OKLCH a nearly grey colour has no hue, and would turn red.)
  const nights = (text) => `@media (prefers-color-scheme:dark){:where(:root:not([data-theme="light"])){${text}}}:where(:root[data-theme="dark"]){${text}}`;
  const lab = (from, l, by = "1") => `oklab(from var(${from}) ${l} calc(a*${by}) calc(b*${by}))`;
  const strong = "min(3.4,.052/max(hypot(a,b),.0001))"; // The pale primary colour of a dark page, back at full strength.
  style("inlay", `
:where(:root){--inlay-ease:cubic-bezier(.25,.8,.25,1);--inlay-out:var(--ui-bg);--inlay-dip:-.062;--inlay-frame:var(--ui-primary);--inlay-on:var(--ui-on-primary);--inlay-ac:var(--ui-accent);--inlay-page:var(--ui-bg)}
${nights("--inlay-dip:.075")}
:where(ui-card){--inlay-page:var(--ui-surface)}
:where(ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-page:var(--ui-raised)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:color-mix(in srgb,var(--ui-ink) 9%,var(--inlay-page))}
@supports (color:oklab(from red l calc(a*${strong}) b)){:where(:root){--inlay-on:#fff;--inlay-frame:${lab("--ui-primary", "min(l,.45)")};--inlay-ac:${lab("--ui-accent", "min(l,.48)")}}${nights(`--inlay-frame:${lab("--ui-primary", ".38", strong)};--inlay-ac:${lab("--ui-accent", "max(l,.78)")}`)}
:where(:root,ui-card,ui-sheet,ui-dialog,[data-inlay-panel]){--inlay-slot:${lab("--inlay-page", "calc(l + var(--inlay-dip))", "1.35")}}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}
@property --_tall{syntax:"<number>";inherits:true;initial-value:0}
@keyframes inlay-turn{to{rotate:1turn}}
@keyframes inlay-breathe{50%{opacity:.4}}`);
  const EASE = "cubic-bezier(.25,.8,.25,1)";
