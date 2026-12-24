// Makes a set's colours from one or two that somebody picked, light and dark, so that text on them stays
// readable. Every palette in a pack is made here, and so is a colour of your own in the gallery. It has no
// dependencies and touches nothing, so Banava can take it over as it is.
//   coloursFrom(pack.colours, "#1f4fd8")              -> { light: { "--ui-primary": … }, dark: { … } }
//   coloursFrom(pack.colours, "#1f4fd8", "#d08a3e")   the second one is the accent

const toLinear = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
const parts = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

/** How far apart two colours are to the eye, 1 to 21. Text needs 4.5, better 7. */
export const contrast = (a, b) => {
  const light = (hex) => { const [r, g, b] = parts(hex).map(toLinear); return .2126 * r + .7152 * g + .0722 * b; };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + .05) / (low + .05);
};

/** "#rrggbb" as lightness (0 to 1), strength and hue (OKLCH). */
export const read = (hex) => {
  const [r, g, b] = parts(hex).map(toLinear);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, y = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return { l: .2104542553 * l + .793617785 * m - .0040720468 * s, c: Math.hypot(x, y), h: Math.atan2(y, x) };
};
/** And back. A colour no screen can show gets weaker until it can. */
export const write = ({ l, c, h }) => {
  for (; ; c -= .004) {
    const x = Math.max(0, c) * Math.cos(h), y = Math.max(0, c) * Math.sin(h);
    const L = (l + .3963377774 * x + .2158037573 * y) ** 3, M = (l - .1055613458 * x - .0638541728 * y) ** 3, S = (l - .0894841775 * x - 1.291485548 * y) ** 3;
    const rgb = [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, -.0041960863 * L - .7034186147 * M + 1.707614701 * S];
    if (c <= 0 || rgb.every((v) => v > -.0005 && v < 1.0005)) return "#" + rgb.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("");
  }
};

/** The colours of a theme.css: { light, dark }, each name -> "#rrggbb" or what stands there. */
export const themeOf = (css) => {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const vars = (text) => Object.fromEntries([...text.matchAll(/(--ui-[\w-]+):\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
  const light = vars(/:root\s*\{([^}]*)\}/.exec(bare)[1]), dark = { ...light, ...vars(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/.exec(bare)[1]) };
  for (const one of [light, dark]) for (const key in one) for (let ref; (ref = /^var\((--ui-[\w-]+)\)$/.exec(one[key]));) one[key] = one[ref[1]];
  for (const one of [light, dark]) for (const key in one) if (/^#[0-9a-f]{3}$/i.test(one[key])) one[key] = "#" + [...one[key].slice(1)].map((x) => x + x).join("");
  return { light, dark };
};

const TINTED = ["--ui-bg", "--ui-surface", "--ui-raised", "--ui-ink", "--ui-ink-2", "--ui-ink-3"];
const SHEER = ["--ui-fill", "--ui-line", "--ui-shade"]; // written as red green blue, with or without a strength

export const coloursFrom = (theme, colour, second = colour) => {
  const main = read(colour), other = read(second);
  // A set whose accent is also its main button draws words and lines in it (Etch): there it has to be as strong as text.
  const drawn = theme.light["--ui-accent"] === theme.light["--ui-primary"];
  // Does this set give its paper and text a hue (Fold), or leave them grey?
  const tinted = read(theme.light["--ui-ink"]).c > .012;
  const until = (from, by, enough) => { let to = from; while (!enough(write(to)) && to.l > .05 && to.l < .98) to = { ...to, l: to.l + by }; return write(to); };
  const make = (own, night) => {
    const out = {};
    // Then they follow the new one. Their lightness stays, so they read as before.
    if (tinted) for (const key of TINTED) { const was = read(own[key]); out[key] = write({ l: was.l, c: was.c * Math.min(1, main.c / .05), h: main.h }); }
    if (tinted) for (const key of SHEER) {
      const [, r, g, b] = /(\d+) (\d+) (\d+)/.exec(own[key]);
      out[key] = r === g && g === b ? own[key] : own[key].replace(`${r} ${g} ${b}`, parts(out["--ui-ink"]).map((v) => Math.round(v * 255)).join(" "));
    }
    const page = out["--ui-bg"] || own["--ui-bg"], ink = out["--ui-ink"] || own["--ui-ink"];
    const deep = (h, c) => write({ l: .21, c: Math.min(c, .035), h });
    const strong = (from) => night
      ? until({ l: Math.max(from.l, .8), c: drawn ? Math.min(from.c * .75, .085) : Math.min(from.c * .55, .05), h: from.h }, .01, (hex) => contrast(hex, page) >= 8 && contrast(hex, deep(from.h, from.c)) >= 7)
      : until({ l: Math.min(from.l, .5), c: Math.min(from.c, .15), h: from.h }, -.01, (hex) => contrast(hex, "#ffffff") >= 7 && contrast(hex, page) >= 5.5);
    const spot = (from) => until({ l: Math.min(.8, Math.max(from.l, night ? .74 : .66)), c: Math.min(from.c, .13), h: from.h }, .01, (hex) => contrast(hex, deep(from.h, from.c)) >= 6);
    const near = drawn && own["--ui-primary"] === own["--ui-ink"]; // Etch at night: a near-white button, whatever the colour.
    out["--ui-primary"] = near ? ink : strong(main);
    out["--ui-on-primary"] = near ? page : night ? deep(main.h, main.c) : "#ffffff";
    out["--ui-accent"] = drawn ? strong(other) : spot(other);
    out["--ui-on-accent"] = drawn && !night ? "#ffffff" : deep(other.h, other.c);
    return out;
  };
  return { light: make(theme.light, false), dark: make(theme.dark, true) };
};

/** A set's palettes, whole: palettes.json names them, the first being the set's own colours. */
export const palettesOf = (theme, list) => {
  const all = list.map(({ name, main, accent }) => ({ name, ...(main ? coloursFrom(theme, main, accent) : theme) }));
  // Each one sets the same names, so nothing of the last choice stays behind.
  const keys = Object.keys(coloursFrom(theme, "#808080").light);
  const only = (vars) => Object.fromEntries(keys.map((key) => [key, vars[key]]));
  return all.map(({ name, light, dark }) => ({ name, light: only(light), dark: only(dark) }));
};

/** The lines an app's own CSS needs for such colours. */
export const cssFor = ({ light, dark }) => {
  const lines = (vars) => Object.entries(vars).map(([key, value]) => `${key}: ${value};`).join(" ");
  return `:root { ${lines(light)} }\n@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${lines(dark)} } }\n:root[data-theme="dark"] { ${lines(dark)} }\n`;
};
