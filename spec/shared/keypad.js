  // Large keys for an amount or a code. The figure stands above them; the phone's keyboard stays away.
  const keypadStyle = `
ui-keypad{position:relative;display:grid;gap:16px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-keypad>[data-ui="show"]{display:grid;justify-items:center;gap:4px;min-height:78px;align-content:center}
ui-keypad [data-ui="figure"]{display:flex;align-items:baseline;${look.figure(54)}}
ui-keypad [data-ui="figure"][data-none]{color:${look.quiet}}
ui-keypad [data-ui="figure"]>small{font-size:.5em;margin:0 6px;letter-spacing:0;color:${look.quiet}}
ui-keypad [data-ui="label"]{color:${look.quiet}}
ui-keypad [data-ui="dots"]{display:flex;gap:16px;padding:12px 0}
ui-keypad [data-ui="dots"]>i{width:16px;height:16px;border-radius:50%;box-sizing:border-box;border:2px solid ${look.edge};transition:scale .3s ${look.ease},background .15s}
ui-keypad [data-ui="dots"]>[data-on]{background:${look.pick};border-color:${look.pick};scale:1.15}
ui-keypad>[data-ui="keys"]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
ui-keypad [data-ui="keys"]>button{${HIT};display:grid;place-items:center;height:58px;font-size:25px}
${look.key('ui-keypad [data-ui="keys"]>button', "[data-press]")}
ui-keypad [data-ui="keys"]>[data-ui="back"]::before{content:"";width:26px;height:26px;${SIGN}}
ui-keypad [data-ui="keys"]>[data-none]{visibility:hidden}
ui-keypad>[data-ui="done"]{${HIT};height:56px;line-height:56px;text-align:center;font-size:17px}
${look.solid('ui-keypad>[data-ui="done"]')}
ui-keypad>[data-ui="done"]:disabled{opacity:.45;pointer-events:none}
ui-keypad>[data-ui="done"][hidden]{display:none}
@media (prefers-reduced-motion:reduce){ui-keypad *{transition:none!important}}`;

  class SharedKeypad extends UI {
    static observedAttributes = ["label", "value", "unit", "decimals", "length", "max", "done"];
    build() {
      this.setAttribute("role", "group");
      this.point = (1.5).toLocaleString().replace(/\d/g, "") || ".";
      this.figure = h("output", "figure", { "aria-live": "polite" }); this.labelText = h("span", "label");
      this.show = h("div", "show", {}, this.figure, this.labelText);
      this.keys = h("div", "keys", {}, ...["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "<"].map((k) => k === "<" ? h("button", "back", { value: k, "aria-label": "Delete", icon: "left" }) : h("button", "key", { value: k, "aria-label": k === "." ? "Decimal point" : k }, k === "." ? this.point : k)));
      this.ok = h("button", "done");
      this.append(this.show, this.keys, this.ok);
      this.keys.addEventListener("click", (e) => { const k = e.target.closest("button"); if (k) this.press(k.value); });
      let hold = 0;
      const end = () => clearTimeout(hold);
      this.keys.lastChild.addEventListener("pointerdown", () => { hold = setTimeout(() => { if (this.value) { this.value = ""; this.tell("change", { value: "" }); } }, 600); });
      this.keys.lastChild.addEventListener("pointerup", end); this.keys.lastChild.addEventListener("pointercancel", end);
      this.ok.addEventListener("click", () => this.tell("done", { value: this.value }));
      this.tabIndex = 0;
      this.addEventListener("keydown", (e) => { const k = e.key === "Backspace" ? "<" : e.key === "," ? "." : e.key; if (/^[\d.<]$/.test(k)) { e.preventDefault(); this.press(k); } });
    }
    press(k) {
      const code = this.num("length", 0), places = this.num("decimals", 0), was = this.value;
      let v = was;
      if (k === "<") v = v.slice(0, -1);
      else if (code) { if (v.length < code && k !== ".") v += k; }
      else if (k === ".") { if (places && !v.includes(".")) v = `${v || "0"}.`; }
      else { v = v === "0" ? k : v + k; if ((v.split(".")[1] || "").length > places || v.length > 12 || this.max && +v > +this.max) v = was; }
      const key = [...this.keys.children].find((b) => b.value === k);
      if (key) { key.toggleAttribute("data-press", true); setTimeout(() => key.toggleAttribute("data-press", false), 110); }
      if (v === was) { if (k !== "<" || was) move(this.show, [{ transform: "none" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 240); return; }
      this.value = v;
      this.tell("change", { value: v });
      if (code && v.length === code && !this.hasAttribute("done")) setTimeout(() => this.tell("done", { value: v }), 160);
    }
    /** After a wrong code: shakes and starts again. */
    wrong() { this.value = ""; move(this.show, [0, -11, 9, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), 380); navigator.vibrate?.(40); }
    draw() {
      const code = this.num("length", 0), v = this.value;
      this.labelText.textContent = this.label;
      this.setAttribute("aria-label", this.label || "Number keys");
      this.keys.children[9].toggleAttribute("data-none", !!code || !this.num("decimals", 0));
      this.ok.hidden = !this.hasAttribute("done"); this.ok.textContent = this.getAttribute("done") || "Done"; this.ok.disabled = code ? v.length < code : !+v;
      if (code) { let dots = this.show.querySelector('[data-ui="dots"]'); if (dots?.childElementCount !== code) { dots?.remove(); this.show.prepend(dots = h("div", "dots", { role: "img" }, ...Array.from({ length: code }, () => h("i")))); } [...dots.children].forEach((d, i) => d.toggleAttribute("data-on", i < v.length)); dots.setAttribute("aria-label", `${v.length} of ${code} entered`); this.figure.hidden = true; this.figure.style.display = "none"; return; }
      const [whole, rest] = v.split("."), text = (+whole || 0).toLocaleString() + (rest === undefined ? "" : this.point + rest), sign = this.unit;
      this.figure.toggleAttribute("data-none", !v);
      this.figure.replaceChildren(...(/^[^\w°%]/.test(sign) ? [h("small", "", {}, sign)] : []), text, ...(sign && !/^[^\w°%]/.test(sign) ? [h("small", "", {}, sign)] : []));
      this.figure.style.fontSize = text.length > 9 ? "38px" : "";
    }
  }
  reflect(SharedKeypad, ["label", "value", "unit", "decimals", "length", "max", "done"]);
