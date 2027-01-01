  // Counted beads: how much one bead stands for, and how large it is, so that an amount can be counted and still fits.
  /** Numbers that are easy to count in: 1, 2, 5, 10, 20, 25, 50 and so on. Whole amounts never get parts of one. */
  const beadSteps = function* (from) { for (let k = Math.floor(Math.log10(from) + 1e-9); k < 16; k++) for (const m of k > 0 ? [1, 2, 2.5, 5] : [1, 2, 5]) yield Number((m * 10 ** k).toPrecision(3)); };
  /** The smallest such number with which `top` takes at most `most` beads. */
  const beadUnit = (top, most, whole = true) => { for (const per of beadSteps(whole ? 1 : 10 ** Math.floor(Math.log10(top / most) - 1))) if (top / per <= most + 1e-9) return per; return top; };
  /** What a bead stands for, in words: a bead and "= 50 steps". Nothing where there is nothing to say. */
  const beadKey = (per, unit, tight = "") => per === 1 && !unit ? "" : `= ${per.toLocaleString()}${tight}${unit ? ` ${per === 1 ? unit.replace(/^([a-z]{2,}[^s\W])s$/, "$1") : unit}` : ""}`;
  // A row of beads as a mask. "round" makes them fit, so none is ever cut at the end.
  const STRING = (size, high = size) => `-webkit-mask:radial-gradient(circle closest-side,#000 calc(80% - .5px),#0000 80%) 0 50%/${size}px ${high}px round no-repeat;mask:radial-gradient(circle closest-side,#000 calc(80% - .5px),#0000 80%) 0 50%/${size}px ${high}px round no-repeat`;
  /** A ring of beads as a mask, in a picture of 200 by 200: [radius, how many] for each ring. */
  const beadRing = (...rings) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${rings.map(([r, n, size = 4.7]) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * Math.PI; return `<circle cx="${(100 + r * Math.sin(a)).toFixed(1)}" cy="${(100 - r * Math.cos(a)).toFixed(1)}" r="${size}"/>`; }).join("")).join("")}</svg>`)}") center/100% no-repeat`;
