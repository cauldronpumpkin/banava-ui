  /** Writes a figure. A number counts to its new value; the element has the new one at once, for whoever reads it, and shows the count over it. */
  const roll = (el, text, up = true) => {
    text = String(text);
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    cancelAnimationFrame(el._count);
    delete el.dataset.beadCount;
    el.style.minWidth = "";
    if (!was || calm.matches || !el.animate) return;
    const NUMBER = /\d[\d.,\s\u00a0\u202f]*\d|\d/, a = NUMBER.exec(was), b = NUMBER.exec(text), of = (m) => Number(m[0].replace(/[\s\u00a0\u202f]/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));
    const same = a && b && was.replace(a[0], "") === text.replace(b[0], "");
    if (!same || !(Math.abs(of(a) - of(b)) > 1)) {
      el.style.display = "inline-block";
      el.animate([{ transform: `translateY(${up ? 32 : -32}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: EASE });
      return;
    }
    const from = of(a), to = of(b), places = (/[.,](\d{1,2})$/.exec(b[0]) || ["", ""])[1].length, start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 620);
      if (k >= 1) { delete el.dataset.beadCount; el.style.minWidth = ""; return; }
      const shown = el.dataset.beadCount = text.replace(b[0], (from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places }));
      el.style.minWidth = `${shown.length * .98}ch`; // what stands beside it keeps clear of a longer count
      el._count = requestAnimationFrame(step);
    };
    step(start);
  };
