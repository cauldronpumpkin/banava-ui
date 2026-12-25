  /** Writes a figure. The new one lands on the old one's place: from above when it grows, from below when it shrinks. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    el.style.display = "inline-block";
    el.animate([{ transform: `translateY(${up ? -30 : 30}%)` }, { transform: "none" }], { duration: 400, easing: SPRING });
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 110 });
  };
