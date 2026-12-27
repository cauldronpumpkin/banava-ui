  // A shelf of badges, and a calm moment when one is reached: its ring closes, its name comes up, a tap goes on.
  style("award-moment", `
[data-ui-award]:not(#_){display:none;position:fixed;z-index:75;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:var(--safe-top,0px) 32px var(--safe-bottom,0px);box-sizing:border-box;border:0;background:var(--ui-bg);color:var(--ui-ink);font:400 17px/1.45 var(--ui-font);text-align:center;outline:0}
[data-ui-award]:not(#_)[data-shown]{display:grid;align-content:center;justify-items:center;gap:8px}
[data-ui-award]:not(#_) svg{display:block;width:210px;height:210px;margin-bottom:22px;overflow:visible}`);
  const awardStyle = `
ui-award{position:relative;display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:18px 8px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.25 var(--ui-font);${STILL}}
ui-award>[data-ui="label"]{grid-column:1/-1;display:flex;justify-content:space-between;gap:12px}
ui-award>[data-ui="label"]>b{${look.title(20)}}
ui-award>[data-ui="label"]>span{color:${look.quiet};font-variant-numeric:tabular-nums}
ui-award>button:not([data-ui]){${HIT};display:grid;justify-items:center;align-content:start;gap:10px;text-align:center;border-radius:${look.small};transition:scale .3s ${look.ease}}
ui-award>button:not([data-ui]):active{scale:.96}
ui-award>button:not([data-ui]):focus-visible{${look.focus}}
ui-award>button:not([data-done]):not([data-ui]){color:${look.quiet}}
ui-award [data-ui="medal"]{position:relative;display:grid;place-items:center;width:84px;height:84px}
ui-award [data-ui="medal"]>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
ui-award [data-ui="medal"]>i{position:relative;width:32px;height:32px;${SIGN}}
ui-award [data-done] [data-ui="medal"]>i{color:${look.onPick}}
ui-award svg path{fill:none;stroke-width:12}
ui-award svg [data-part="way"]{stroke:${look.slot}}
ui-award svg [data-part="part"]{stroke:${look.ac};stroke-dasharray:var(--_part,0) 2}
ui-award svg [data-part="disc"]{fill:${look.pick};stroke:none}
ui-award button:not([data-done]) [data-part="disc"]{fill:none}
ui-award [data-ui="note"]{display:block;margin-top:-5px;color:${look.quiet};font-size:15px}`;

  class SharedAward extends UI {
    static observedAttributes = ["label"];
    get badges() { return own(this).filter((el) => el.localName === "button"); }
    build() {
      this.setAttribute("role", "group");
      this.head = h("div", "label", {}, h("b"), h("span"));
      this.prepend(this.head);
      watch(this);
    }
    ringPath() { return `M${Array.from({ length: 91 }, (_, i) => look.ring(i / 90).map((v) => v.toFixed(1)).join(" ")).join("L")}`; }
    /** The badge itself, in a picture of 200 by 200: ring, disc. */
    picture() { const d = this.ringPath(); return art("", "0 0 200 200", `<path data-part="disc" d="${d}Z" transform="translate(100 100) scale(.8) translate(-100 -100)"/><path data-part="way" d="${d}"/><path data-part="part" pathLength="1" d="${d}"/>`); }
    /** Marks a badge as reached and shows it. */
    celebrate(value, words = "") {
      const badge = this.badges.find((b) => b.value === value || b === value);
      if (!badge) return;
      badge.toggleAttribute("data-done", true);
      this.draw();
      const name = badge._name, moment = h("div", "moment", { "data-ui-award": "", role: "dialog", "aria-modal": "true", "aria-label": name, tabindex: "-1" });
      const svg = this.picture(), sign = h("i");
      setIcon(sign, badge.dataset.icon || "star", 1.5);
      const go = h("button", "go", { "data-ui-exit": "" }, "Go on"), text = h("b", "", {}, name), note = h("span", "", {}, words || badge.dataset.note || "");
      const medal = h("div", "", {}, svg, sign); medal.style.cssText = "position:relative;display:grid;place-items:center";
      sign.style.cssText += `;position:absolute;top:65px;width:80px;height:80px;color:${look.onPick};background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat`;
      svg.querySelector('[data-part="disc"]').style.fill = look.pick;
      svg.querySelectorAll("path:not([data-part=disc])").forEach((p) => { p.style.cssText = `fill:none;stroke-width:9;stroke:${p.dataset.part === "way" ? look.slot : look.ac}`; });
      const part = svg.querySelector('[data-part="part"]'); part.style.strokeDasharray = "1 2";
      text.style.cssText = look.title(32); note.style.cssText = `max-width:22em;color:${look.quiet}`;
      go.style.cssText = `${HIT};margin-top:26px;min-width:180px;height:56px;line-height:56px;border-radius:${look.round};background:${look.pick};color:${look.onPick}`;
      moment.append(medal, text, note, go);
      if (moment.showPopover) moment.popover = "manual";
      this.append(moment);
      let end = null;
      const shut = (why) => { if (!end) return; end(why === "back"); end = null; const off = () => { moment.remove(); this.tell("close", { value: badge.value }); }, m = move(moment, [{ opacity: 1 }, { opacity: 0 }], 220); if (m) m.onfinish = off; else off(); };
      moment.toggleAttribute("data-shown", true);
      try { moment.showPopover?.(); } catch { /* shown */ }
      end = layer(moment, shut);
      go.addEventListener("click", () => shut("button"));
      go.focus({ preventScroll: true });
      move(moment, [{ opacity: 0 }, { opacity: 1 }], 300);
      move(part, [{ strokeDasharray: "0 2" }, { strokeDasharray: "1 2" }], 1100, { easing: "cubic-bezier(.4,0,.2,1)", delay: 120, fill: "backwards" });
      move(svg.querySelector('[data-part="disc"]'), [{ opacity: 0, transform: "translate(100px,100px) scale(.2) translate(-100px,-100px)" }, { opacity: 1, transform: "translate(100px,100px) scale(.8) translate(-100px,-100px)" }], 620, { delay: 700, fill: "backwards" });
      move(sign, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], 460, { delay: 980, fill: "backwards" });
      [text, note, go].forEach((el, i) => move(el, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], 460, { delay: 1150 + i * 90, fill: "backwards" }));
      this.tell("open", { value: badge.value });
    }
    draw() {
      const all = this.badges, done = all.filter((b) => b.hasAttribute("data-done")).length;
      this.head.hidden = !this.label; this.head.style.display = this.label ? "" : "none";
      this.head.firstChild.textContent = this.label; this.head.lastChild.textContent = `${done} of ${all.length}`;
      this.setAttribute("aria-label", this.label || "Awards");
      all.forEach((b) => {
        b.type = "button";
        const name = b._name = [...b.childNodes].filter((n) => !n.dataset?.ui).map((n) => n.textContent).join("").trim(), part = b.hasAttribute("data-done") ? 1 : clamp(+b.dataset.part || 0, 0, 1);
        let medal = b.querySelector(':scope>[data-ui="medal"]');
        if (!medal) { medal = h("span", "medal", {}, this.picture(), h("i")); b.prepend(medal); b.append(h("span", "note")); }
        setIcon(medal.lastChild, b.dataset.icon || "star", 1.8);
        b.style.setProperty("--_part", part);
        const note = b.querySelector(':scope>[data-ui="note"]'); note.textContent = b.dataset.note || ""; note.style.display = b.dataset.note ? "" : "none";
        b.setAttribute("aria-label", `${name}, ${part === 1 ? "reached" : `${Math.round(part * 100)} percent`}`);
      });
    }
  }
  reflect(SharedAward, ["label"]);
