  // How something is or was, on a few steps: five faces, or numbers from low to high.
  const scaleStyle = `
ui-scale{display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font)}
ui-scale>[data-ui="label"]{margin:0 3px 8px;font-weight:600}
ui-scale>[data-ui="label"]:empty{display:none}
ui-scale>[data-ui="steps"]{display:grid;grid-template-columns:repeat(var(--_n),minmax(0,1fr));gap:var(--_gap,5px)}
ui-scale [data-ui="step"]{all:unset;position:relative;box-sizing:border-box;display:grid;place-items:center;min-width:0;height:54px;font-size:18px;font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-scale[type="faces"] [data-ui="step"]{height:auto;aspect-ratio:1;max-height:76px}
ui-scale [data-ui="step"]>svg{width:min(42px,72%);height:auto;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:${look.round === "3px" ? "butt" : "round"};stroke-linejoin:${look.round === "3px" ? "miter" : "round"}}
ui-scale [data-ui="step"][data-tight]{font-size:16px}
${look.key('ui-scale [data-ui="step"]', '[aria-checked="true"]')}
ui-scale>[data-ui="ends"]{display:flex;justify-content:space-between;gap:20px;margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-scale>[data-ui="ends"]>:last-child{text-align:right}
ui-scale>[data-ui="ends"][hidden]{display:none}
@media (prefers-reduced-motion:reduce){ui-scale *,ui-scale *::after{transition:none!important}}`;

  class SharedScale extends UI {
    static observedAttributes = ["label", "type", "value", "min", "max", "low", "high"];
    /** A face from 0, sad, to 1, glad, in a picture of 40 by 40. */
    face(mood) {
      const bend = (mood - .5) * 13, straight = look.round === "3px";
      const mouth = straight ? `M12 ${26 - bend * .35}L16.5 ${26 + bend * .4}H23.5L28 ${26 - bend * .35}` : `M12.5 ${26 - bend * .4}Q20 ${26 + bend * .75} 27.5 ${26 - bend * .4}`;
      return `<svg viewBox="4 6 32 28" aria-hidden="true"><path d="${mouth}"/><path stroke-width="${straight ? 3.4 : 3.6}" d="M14 ${straight ? 13.6 : 15}v${straight ? 3.4 : .01}M26 ${straight ? 13.6 : 15}v${straight ? 3.4 : .01}"/></svg>`;
    }
    build() {
      this.labelText = this.part("div", "label", { id: `ui-${Math.random().toString(36).slice(2, 9)}` });
      this.steps = this.part("div", "steps", { role: "radiogroup", "aria-labelledby": this.labelText.id });
      this.ends = this.part("div", "ends", { "aria-hidden": "true" });
      this.ends.append(doc.createElement("span"), doc.createElement("span"));
      this.append(this.labelText, this.steps, this.ends);
      this.steps.addEventListener("click", (e) => { const step = e.target.closest("button"); if (step) this.pick(+step.value); });
      this.steps.addEventListener("keydown", (e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], all = [...this.steps.children], to = all[all.indexOf(e.target) + by];
        if (!by) return;
        e.preventDefault();
        if (to) { this.pick(+to.value); to.focus(); }
      });
    }
    pick(value) {
      if (String(value) === this.value) return;
      this.value = value;
      this.tell("change", { value });
    }
    draw() {
      const faces = this.type === "faces", min = this.num("min", 1), max = Math.min(min + 10, Math.max(min + 1, this.num("max", faces ? 5 : 10))), n = Math.round(max - min) + 1;
      const words = ["Very bad", "Bad", "Neither good nor bad", "Good", "Very good"], key = `${faces} ${min} ${n}`;
      this.labelText.textContent = this.label;
      if (key !== this._key) {
        this._key = key;
        this.steps.style.setProperty("--_n", n > 7 && !faces ? Math.ceil(n / 2) : n);
        this.steps.replaceChildren(...Array.from({ length: n }, (_, i) => {
          const step = this.part("button", "step", { role: "radio" }), value = min + i;
          step.value = value;
          if (faces) { step.innerHTML = this.face(i / (n - 1)); step.setAttribute("aria-label", words[Math.round(i / (n - 1) * 4)]); } else step.textContent = value;
          return step;
        }));
      }
      const at = this.value === "" ? NaN : +this.value;
      [...this.steps.children].forEach((step, i) => {
        const on = +step.value === at;
        step.setAttribute("aria-checked", on);
        step.tabIndex = on || Number.isNaN(at) && !i ? 0 : -1;
      });
      const [low, high] = this.ends.children;
      low.textContent = this.low; high.textContent = this.high;
      this.ends.hidden = !this.low && !this.high;
    }
  }
  reflect(SharedScale, ["label", "type", "value", "min", "max", "low", "high"]);
