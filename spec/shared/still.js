  // A panel at the lower edge holds still while the phone's keyboard comes and goes. The app's view then gets smaller or larger
  // in one step, while the keyboard takes a third of a second, so for a moment there is view where the page no longer reaches.
  // Three things keep that quiet: a panel takes its height from the same box as its lower edge (100%, never vh or dvh, which
  // iPhone updates some frames later), it glides to a new place instead of jumping there, and a skirt under the page hides what
  // would show below it.
  style("ui-still", `[data-ui-still]::backdrop{bottom:-100vh}[data-ui-skirt]{position:absolute;z-index:2147483647;left:0;width:100%;height:0;pointer-events:none}`);
  const still = (el) => {
    let on = false, top = 0, tall = 0, view = 0, glide = null, skirt = null, late = 0, peeked = 0;
    const shift = () => parseFloat(getComputedStyle(el).translate.split(" ")[1]) || 0;
    const typing = () => { const at = doc.activeElement; return on && at !== el && el.contains(at) && at.matches("input,textarea,select,[contenteditable]") ? at : null; };
    const note = () => { if (on && innerHeight === view) { top = el.offsetTop; tall = el.offsetHeight; } };
    const under = () => { if (skirt) skirt.style.top = `calc(100% + ${scrollY}px)`; };
    const bare = () => { skirt?.remove(); skirt = null; };
    const off = () => { on = false; removeEventListener("resize", turn); removeEventListener("scroll", under); };
    const turn = () => {
      if (!on || innerHeight === view) return;
      view = innerHeight;
      const seen = top + shift(), field = typing(), half = el.hasAttribute("data-peek");
      if (half) {
        // Half open it keeps its height while you write in it, and takes its usual one again afterwards.
        el.toggleAttribute("data-held", true);
        if (field) el.style.setProperty("--_high", `${Math.min(view - bar("top") - 28, peeked ||= tall)}px`); else peeked = 0;
        requestAnimationFrame(() => el.toggleAttribute("data-held", false));
      }
      note();
      const by = seen - top;
      glide?.cancel();
      glide = null;
      if (Math.abs(by) >= 1 && !calm.matches && el.animate) glide = el.animate({ translate: [`0 ${by}px`, "0 0"] }, { duration: 280, easing: "cubic-bezier(.22,.8,.2,1)" });
      if (!field) return;
      const box = el.getBoundingClientRect(), at = field.getBoundingClientRect(), high = box.top + 88, low = box.bottom - 16 - bar("bottom");
      if (at.bottom > low) el.scrollTop += Math.min(at.bottom - low, at.top - high); else if (at.top < high) el.scrollTop -= high - at.top;
    };
    if (globalThis.ResizeObserver) new ResizeObserver(note).observe(el);
    el.addEventListener("focusin", () => {
      clearTimeout(late);
      if (!typing() || skirt) return;
      skirt = doc.createElement("div");
      skirt.setAttribute("data-ui-skirt", "");
      // Under a panel that reaches the lower edge its own colour goes on; under any other the dimmed page does.
      const flush = el.offsetTop + el.offsetHeight >= innerHeight - 1, veil = getComputedStyle(el, "::backdrop").backgroundColor;
      skirt.style.boxShadow = (flush ? [getComputedStyle(el).backgroundColor] : [veil, "var(--ui-bg)"]).map((one) => `0 50vh 0 50vh ${one}`).join(); // A shadow makes no room to scroll.
      root.append(skirt);
      under();
    });
    el.addEventListener("focusout", () => { clearTimeout(late); late = setTimeout(() => { if (!typing()) bare(); }, 800); });
    return {
      // Listens from here on, so after a half open sheet has chosen its new height.
      on() { off(); addEventListener("resize", turn); addEventListener("scroll", under, { passive: true }); on = true; view = innerHeight; peeked = 0; el.toggleAttribute("data-ui-still", true); note(); },
      off() { off(); glide?.cancel(); glide = null; clearTimeout(late); late = setTimeout(bare, 500); },
    };
  };
