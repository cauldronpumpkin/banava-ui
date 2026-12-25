  // Several parts in one bar: values="42,18,9", with what they are called under it.
  const sharesStyle = `
ui-progress[values]>[data-ui="track"]{display:none}
ui-progress[values]:not([label])>[data-ui="value"]{display:none}
ui-progress[values]>[data-ui="value"]{visibility:visible}
ui-progress>[data-ui="shares"]{grid-column:1/3;display:flex;gap:3px;height:var(--_high,18px);overflow:hidden;border-radius:var(--_round,0px);background:var(--_rest,${look.slot})}
ui-progress [data-ui="shares"]>i{flex:none;width:calc(var(--_part)*100% - 3px);min-width:3px;background:var(--_tone);transition:width .5s ${look.ease}}
ui-progress>[data-ui="names"]{grid-column:1/3;display:flex;flex-wrap:wrap;gap:7px 18px;font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:500;line-height:1.3}
ui-progress [data-ui="names"]>span{display:inline-flex;align-items:center;gap:8px}
ui-progress [data-ui="names"]>span::before{content:"";flex:none;width:13px;height:13px;border-radius:${look.small === "3px" ? "0" : "4px"};background:var(--_tone);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ui-ink) 45%,transparent)}
ui-progress [data-ui="names"] b{font-weight:${look.strong};font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){ui-progress [data-ui="shares"]>i{transition:none}}`;
  const drawShares = (el) => {
    const values = (el.getAttribute("values") || "").split(",").map(parseFloat).filter((one) => one >= 0);
    if (!el.hasAttribute("values")) { el._shares?.remove(); el._names?.remove(); return false; }
    const names = el.names.split(",").map((one) => one.trim()), sum = values.reduce((a, b) => a + b, 0), max = Math.max(sum, el.num("max", 0)) || 1, unit = el.unit, tell = (one) => `${one.toLocaleString()}${unit ? ` ${unit}` : ""}`;
    el._shares ||= el.part("span", "shares", { "aria-hidden": "true" });
    el._names ||= el.part("span", "names");
    if (!el._shares.isConnected) el.append(el._shares, el._names);
    const tone = (i) => `color-mix(in oklab,${look.ac} ${Math.round(values.length < 2 ? 100 : 100 - i * 50 / (values.length - 1))}%,${look.page})`;
    while (el._shares.childElementCount > values.length) { el._shares.lastChild.remove(); el._names.lastChild.remove(); }
    while (el._shares.childElementCount < values.length) { el._shares.append(doc.createElement("i")); const name = doc.createElement("span"); name.append(doc.createElement("span"), doc.createElement("b")); el._names.append(name); }
    values.forEach((value, i) => {
      const share = el._shares.children[i], name = el._names.children[i];
      for (const one of [share, name]) one.style.setProperty("--_tone", tone(i));
      share.style.setProperty("--_part", value / max);
      share.style.display = value ? "" : "none";
      name.firstChild.textContent = names[i] || "";
      name.lastChild.textContent = tell(value);
    });
    el.figure.textContent = el.hasAttribute("max") ? `${sum.toLocaleString()} of ${tell(max)}` : tell(sum);
    el.setAttribute("aria-valuenow", Math.round(sum / max * 100));
    el.setAttribute("aria-valuetext", `${el.figure.textContent}: ${values.map((value, i) => `${names[i] || ""} ${tell(value)}`.trim()).join(", ")}`);
    return true;
  };
