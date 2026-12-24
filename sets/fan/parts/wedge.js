  // Blades drawn in a picture. Angles are in degrees from straight up, to the right; c is the point they turn about.
  const onFan = (c, r, a) => [c[0] + r * Math.sin(a * Math.PI / 180), c[1] - r * Math.cos(a * Math.PI / 180)];
  /** The outline of a blade from `inner` to `outer`, with `gap` px of air shared with its neighbours. */
  const wedge = (c, inner, outer, from, to, gap = 0) => {
    const f = (r, a) => onFan(c, r, a).map((v) => v.toFixed(2)).join(" "), air = (r) => Math.min(gap / 2 / r * 180 / Math.PI, (to - from) * .3);
    outer = Math.max(outer, inner + .5);
    const big = to - from > 180 ? 1 : 0, a = air(outer), b = air(inner);
    return `M${f(outer, from + a)}A${outer.toFixed(2)} ${outer.toFixed(2)} 0 ${big} 1 ${f(outer, to - a)}L${f(inner, to - b)}A${inner.toFixed(2)} ${inner.toFixed(2)} 0 ${big} 0 ${f(inner, from + b)}Z`;
  };
  /** Roughly how wide some text is, in px. */
  const wide = (text, size) => [...text].reduce((sum, one) => sum + (/[.,:;' ilI|!]/.test(one) ? .3 : /[mwMW%]/.test(one) ? .88 : .59), 0) * size;
  /** The size at which a figure whose foot is `up` above the middle of a circle still fits under its arch. */
  const fit = (text, r, up) => {
    const half = Math.max(.6, wide(text, 1)) / 2, a = half * half + .53, b = 1.46 * up;
    return (Math.sqrt(b * b + 4 * a * (r * r - up * up)) - b) / (2 * a);
  };
