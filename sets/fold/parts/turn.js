  // What is chosen is a flap of paper. To choose something else, the flap turns over onto it: one 3D
  // turn around the line halfway between the two places.
  style("fold-turn", `
[data-fold-flaps]:not(#_){position:absolute;inset:0;z-index:2;display:block;pointer-events:none}
[data-fold-flaps]:not(#_)>span{position:absolute;display:block;-webkit-transform-style:preserve-3d;transform-style:preserve-3d}
[data-fold-flaps]:not(#_)>span>i{--_f:12px;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:3px;background:${paper("var(--ui-primary)", "var(--ui-accent)")};color:var(--ui-on-primary);font-style:normal;white-space:nowrap;-webkit-backface-visibility:hidden;backface-visibility:hidden}
[data-fold-flaps]:not(#_)>span>i::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--ui-accent);opacity:0}
[data-fold-flaps]:not(#_)>span>i>*{position:relative}`);

  const flaps = (host) => {
    const box = doc.createElement("span");
    box.dataset.ui = "flaps";
    box.toggleAttribute("data-fold-flaps", true);
    box.setAttribute("aria-hidden", "true");
    host.append(box);
    let now = null, key = "";
    const middle = (el) => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2];
    return {
      box,
      clear() { box.replaceChildren(); now = null; key = ""; },
      /** at: where it lies, as styles. write(face) puts words on it. */
      lay(at, write, move = true) {
        if (box.parentNode !== host) host.append(box);
        const next = Object.values(at).join();
        if (now && key === next) { now.lastChild.replaceChildren(); write(now.lastChild); return; }
        const el = doc.createElement("span"), front = doc.createElement("i"), old = now;
        Object.assign(el.style, at);
        write(front);
        el.append(front);
        now = el; key = next;
        if (!old || !move || calm.matches || !el.animate) { box.replaceChildren(el); return; }
        box.append(el);
        const [x, y] = middle(old), [x2, y2] = middle(el), dx = x2 - x, dy = y2 - y;
        if (!dx && !dy) { box.replaceChildren(el); return; }
        const axis = `${-dy},${dx},0`, back = old.lastChild.cloneNode(true);
        back.style.transform = `rotate3d(${axis},180deg)`;
        el.prepend(back);
        // One still in the air when the next takes off fades where it is.
        for (const other of [...box.children]) {
          if (other === el) continue;
          if (!other.getAnimations().length) { other.remove(); continue; }
          for (const side of other.children) side.animate({ opacity: 0 }, { duration: 120, fill: "forwards" });
          setTimeout(() => other.remove(), 120);
        }
        el.style.transformOrigin = `calc(50% - ${dx / 2}px) calc(50% - ${dy / 2}px)`;
        const far = Math.max(520, 1.9 * (Math.hypot(dx, dy) + Math.max(el.offsetWidth, el.offsetHeight)));
        const turn = el.animate([{ transform: `perspective(${far}px) rotate3d(${axis},-180deg)` }, { transform: `perspective(${far}px) rotate3d(${axis},0deg)` }], { duration: 500, easing: curve("land") });
        // It lands accent side up, and the accent folds away into its corner.
        const full = el.offsetWidth + el.offsetHeight, corner = (px) => `polygon(calc(100% - ${px}px) 0,100% 0,100% ${px}px)`;
        front.animate([{ opacity: 1, clipPath: corner(full) }, { opacity: 1, clipPath: corner(full), offset: .45, easing: "cubic-bezier(.5,0,.3,1)" }, { opacity: 1, clipPath: corner(0) }], { duration: 640, pseudoElement: "::before" });
        front.animate([{ color: "var(--ui-on-accent)" }, { color: "var(--ui-on-accent)", offset: .62 }, { color: getComputedStyle(front).color, offset: .74 }, { color: getComputedStyle(front).color }], 640);
        turn.onfinish = () => { back.remove(); if (el !== now) el.remove(); };
      },
    };
  };
  const word = (face, text) => { const el = doc.createElement("span"); el.textContent = text; face.append(el); return el; };
