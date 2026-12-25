  // Two or three goals as rings, one inside the other: values="80,45,9", with what they are called beside them.
  const ringsStyle = `
ui-ring[values]{display:inline-flex;align-items:center;gap:20px;width:auto;max-width:100%;aspect-ratio:auto;container-type:normal;text-align:left}
ui-ring[values]>:not([data-ui="rings"],[data-ui="names"]){display:none}
ui-ring>svg[data-ui="rings"]{position:static;flex:0 1 auto;width:var(--_wide,156px);height:auto;min-width:0;rotate:none;overflow:visible}
ui-ring>svg[data-ui="rings"] path{fill:none;opacity:1;scale:none;stroke:${look.slot};stroke-width:${look.band > 12 ? 17 : 12};stroke-dasharray:none;stroke-dashoffset:0;stroke-linejoin:round;stroke-linecap:butt}
ui-ring>svg[data-ui="rings"] path[data-part="done"]{stroke:var(--_tone);stroke-dasharray:100 200;stroke-dashoffset:var(--_left,100);transition:stroke-dashoffset .8s ${look.ease}}
ui-ring>svg[data-ui="rings"] path[data-none]{opacity:0}
ui-ring>[data-ui="names"]{display:grid;gap:10px;min-width:0;font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.25}
ui-ring [data-ui="names"]>span{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:9px;align-items:center}
ui-ring [data-ui="names"]>span::before{content:"";width:13px;height:13px;border-radius:${look.small === "3px" ? "0" : "4px"};background:var(--_tone);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 45%,transparent)}
ui-ring [data-ui="names"] b{font-size:calc(var(--ui-text)*1.0625);font-weight:${look.strong}}
ui-ring [data-ui="names"] small{grid-column:2;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){ui-ring>svg[data-ui="rings"] path{transition:none!important}}`;
  const drawRings = (el, band) => {
    if (!el.hasAttribute("values")) { el._rings?.remove(); el._names?.remove(); return false; }
    const list = (name) => (el.getAttribute(name) || "").split(",").map((one) => one.trim()), values = list("values").map((one) => parseFloat(one) || 0).slice(0, 3), maxes = list("maxes").map(parseFloat), names = list("names"), key = values.length;
    if (el._rings?.childElementCount !== key * 2 || !el._rings.isConnected) {
      el._rings?.remove(); el._names?.remove();
      // A ring of the set, made smaller for each one inside.
      const path = (i) => { const small = 1 - i * .25, last = look.corners || 96; return `M${Array.from({ length: last }, (_, n) => look.ring(n / last).map((v) => (100 + (v - 100) * small).toFixed(2)).join(" ")).join("L")}Z`; };
      el.insertAdjacentHTML("afterbegin", `<svg data-ui="rings" viewBox="${band ? "0 0 200 104" : "0 0 200 200"}" aria-hidden="true">${values.map((_, i) => `<path ${band ? "" : `d="${path(i)}" `}data-part="way"/><path ${band ? "" : `d="${path(i)}" pathLength="100" `}data-part="done"/>`).join("")}</svg>`);
      el._rings = el.firstElementChild;
      el._names = el.part("span", "names");
      el._names.append(...values.map(() => { const one = doc.createElement("span"); one.append(doc.createElement("b"), doc.createElement("small")); return one; }));
      el.append(el._names);
      el._rings.getBoundingClientRect(); // They start empty, then fill.
    }
    const words = values.map((value, i) => {
      const max = maxes[i] || 100, share = !maxes[i], part = Math.min(1, Math.max(0, value / max)), tone = `color-mix(in oklab,${look.ac} ${[100, 64, 36][i]}%,${look.page})`, [way, done] = [el._rings.children[i * 2], el._rings.children[i * 2 + 1]], name = el._names.children[i];
      done.style.setProperty("--_tone", tone);
      name.style.setProperty("--_tone", tone);
      if (band) band(way, done, i, part);
      else { done.style.setProperty("--_left", 100 - part * 100); done.toggleAttribute("data-none", !part); }
      name.firstChild.textContent = names[i] || "";
      name.lastChild.textContent = share ? `${value.toLocaleString()}%` : `${value.toLocaleString()} of ${max.toLocaleString()}`;
      return `${names[i] || ""} ${name.lastChild.textContent}`.trim();
    });
    el.setAttribute("aria-label", `${el.label ? `${el.label}: ` : ""}${words.join(", ")}`);
    return true;
  };
