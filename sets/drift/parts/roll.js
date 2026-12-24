  /** Writes text a character at a time and rolls the ones that changed, up for more and down for less. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.replaceChildren(...[...text].map((char, i) => {
      const old = was[was.length - text.length + i];
      const cell = doc.createElement("span");
      cell.textContent = char;
      if (!was || old === char || calm.matches || !cell.animate) return cell;
      cell.style.display = "inline-block";
      cell.animate([{ transform: `translateY(${up ? 55 : -55}%) scale(.8)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, delay: i * 25, fill: "backwards", easing: "cubic-bezier(.2,1.25,.4,1)" });
      return cell;
    }));
  };
