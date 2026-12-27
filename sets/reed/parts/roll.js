  // A figure changes like a counter: the old one leaves its window as the new one comes in, never one over the other.
  style("reed-roll", `[data-reed-roll]:not(#_)::after{all:unset;content:attr(data-reed-roll)/"";position:absolute;left:0;top:calc(var(--_way)*-104%);white-space:nowrap}`);
  /** Writes a figure. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    const way = up ? 1 : -1, id = el._roll = {};
    el.dataset.reedRoll = was;
    el.style.setProperty("--_way", way);
    el.style.display = "inline-block";
    el.style.position = "relative";
    const seen = (t) => { const y = t * way * 104; return { transform: `translateY(${y}%)`, clipPath: `inset(${-y - 2}% -40% ${y - 2}% -4%)` }; };
    const move = el.animate(Array.from({ length: 13 }, (_, i) => seen(i === 12 ? 0 : 1 - settle(i / 12 * .34, 17, .82))), { duration: 340 });
    move.onfinish = move.oncancel = () => { if (el._roll === id) delete el.dataset.reedRoll; };
  };
