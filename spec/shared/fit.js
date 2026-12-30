  // Text that doesn't fit gets smaller, goes to more lines or ends in "…". It is never cut without a sign.
  const buttonFit = `ui-button{flex-shrink:0;max-width:100%;white-space:normal;text-align:center;overflow-wrap:break-word}
/* A wide one makes room for its neighbours; a short label stays on one line however the app sizes it. */
ui-button[wide]{flex-shrink:1}
ui-button[data-short]{min-width:fit-content}
ui-button>[data-words]{min-width:0;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.35;pointer-events:none}
/* In a narrow box the words take the room that balances the side part. */
ui-button[side][wide]{padding-left:clamp(8px,calc(50% - 40px),calc(var(--_side,54px) + 16px))}`;
  const chipFit = `ui-chip{max-width:100%;flex-shrink:0;white-space:normal;overflow-wrap:break-word}
ui-chip>[data-words]{min-width:0;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow-wrap:anywhere;line-height:1.35;pointer-events:none}
ui-chip>[data-ui="remove"]{flex:none}`;
  // A tile's figure, and its unit, shrink to the tile's width; at the smallest size they go on to a next line.
  const statFit = `ui-stat{min-width:0}
ui-stat>[data-ui="figure"]{justify-self:stretch;min-width:0;flex-wrap:wrap}
ui-stat [data-long]{min-width:0;white-space:normal;overflow-wrap:anywhere}`;

  /** Calls again, before the next frame, when what el shows or the room it has may have changed. */
  const refit = (el, again) => {
    let waiting = false;
    const later = () => { if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; again(el); }); };
    new ResizeObserver(later).observe(el);
    new MutationObserver(later).observe(el, { childList: true, characterData: true, subtree: true });
    doc.fonts?.ready.then(later);
  };
  /**
   * Puts the app's words in a box of their own, which can end in "…", once they need more than so many
   * lines. Words that fit are left as they are. A tap still arrives at el itself.
   */
  const clampWords = (el, lines) => {
    if (el.querySelector(":scope>[data-words]")) return;
    const own = [...el.childNodes].filter((node) => !node.dataset?.ui), range = doc.createRange(), rects = [];
    for (const node of own) { if (!node.textContent.trim()) continue; range.selectNodeContents(node); rects.push(...[...range.getClientRects()].filter((r) => r.width)); }
    if (!rects.length) return;
    let count = 0, below = -Infinity;
    for (const r of rects.sort((a, b) => a.top - b.top)) if (r.top > below) { count++; below = r.top + r.height / 2; }
    if (count <= lines) return;
    const box = doc.createElement("span");
    box.setAttribute("data-words", "");
    own[0].before(box);
    box.append(...own);
  };
  const fitFigure = (el) => {
    const figure = el.querySelector(':scope>[data-ui="figure"]');
    for (const one of figure.children) {
      one.style.fontSize = "";
      one.removeAttribute("data-long");
      const room = figure.clientWidth;
      for (let i = 0; room && i < 2 && one.offsetWidth > room; i++) {
        const size = parseFloat(getComputedStyle(one).fontSize);
        one.style.fontSize = `${Math.max(14, Math.floor(size * room / one.offsetWidth * 10) / 10)}px`;
      }
      if (room && one.offsetWidth > room) one.setAttribute("data-long", "");
    }
  };
