  /** Writes a figure. It slides into its window like a number on a counter: up when it grows, down when it shrinks. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || calm.matches || !el.animate) return;
    el.style.display = "inline-block";
    el.animate([{ transform: `translateY(${up ? 80 : -80}%)`, clipPath: up ? "inset(0 -10% 80% -10%)" : "inset(80% -10% 0 -10%)" }, { transform: "none", clipPath: "inset(0 -10%)" }], { duration: 240, easing: EASE });
  };
