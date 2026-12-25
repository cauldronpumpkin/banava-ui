  // A second, smaller thing to press at the end of a button: side="down", and its own event.
  const sideStyle = `
ui-button[side]{padding-right:calc(var(--_side,54px) + 16px)}
ui-button[side][wide]{padding-left:calc(var(--_side,54px) + 16px)}
ui-button>[data-ui="side"]{all:unset;position:absolute;z-index:1;top:0;right:0;bottom:0;box-sizing:border-box;display:grid;place-items:center;width:var(--_side,54px);color:var(--_text);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-button>[data-ui="side"]::before{content:"";width:22px;height:22px;${SIGN}}
ui-button>[data-ui="side"]::after{content:"";position:absolute;left:0;top:11px;bottom:11px;width:2px;background:currentColor;opacity:.5}
ui-button>[data-ui="side"]:active::before{translate:0 3px}
ui-button>[data-ui="side"]:focus-visible{outline:3px solid currentColor;outline-offset:-7px}
ui-button[loading]>[data-ui="side"]{visibility:hidden}`;
  const drawSide = (el) => {
    let side = el.querySelector(':scope>[data-ui="side"]');
    if (!el.side) return side?.remove();
    if (!side) {
      side = el._side ||= el.part("button", "side");
      if (!side._heard) {
        side._heard = true;
        side.addEventListener("click", (e) => { e.stopPropagation(); if (!el.disabled && !el.loading) el.tell("side"); });
        // New words from the app take it out; put it back.
        new MutationObserver(() => { if (el.side && side.parentNode !== el) el.append(side); }).observe(el, { childList: true });
      }
      el.append(side);
    }
    setIcon(side, el.side, 2.2);
    side.setAttribute("aria-label", el.more || "More");
    side.tabIndex = el.disabled || el.loading ? -1 : 0;
  };
