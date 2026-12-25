  // More than five: they get their full width and the row scrolls sideways.
  const manyStyle = `
ui-segments[data-many]{display:flex;gap:7px;height:auto;padding:4px 0;overflow:auto hidden;overscroll-behavior-x:contain;scrollbar-width:none;border-radius:0;background:none;box-shadow:none;clip-path:none;container-type:normal;isolation:auto;color:var(--ui-ink);touch-action:pan-x pan-y}
ui-segments[data-many]::-webkit-scrollbar{display:none}
ui-segments[data-many]::before{content:none}
ui-segments[data-many]>[data-ui]{display:none!important}
ui-segments[data-many]>button{all:unset;position:relative;flex:none;box-sizing:border-box;display:grid;place-items:center;height:48px;padding:0 17px;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-segments[data-many]>button::before{content:none!important}
${look.key("ui-segments[data-many]>button", '[aria-checked="true"]')}
ui-segments[data-many]>button:focus-visible{outline-offset:-3px}`;
  /** Says whether there are that many, and brings the chosen one into view. */
  const manySegments = (el, all, at, first) => {
    const many = all.length > 5;
    el.toggleAttribute("data-many", many);
    if (many) requestAnimationFrame(() => { const one = all[at], to = one.offsetLeft - el.offsetLeft - (el.clientWidth - one.offsetWidth) / 2; el.scrollTo({ left: to, behavior: first || calm.matches ? "instant" : "smooth" }); });
    return many;
  };
