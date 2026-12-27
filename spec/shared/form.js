  // Round the app's own <form>: checks every field when it is sent, says what is missing and leads there.
  const formStyle = `
ui-form{position:relative;display:grid;gap:14px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.4 var(--ui-font)}
ui-form>form{display:grid;gap:14px;margin:0}
ui-form>[data-ui="sum"]{display:grid;gap:2px;padding:15px 18px 9px;border-radius:${look.round};background:${look.slot};box-shadow:inset 0 0 0 2px ${look.bad}}
ui-form>[data-ui="sum"][hidden]{display:none}
ui-form [data-ui="sum"]>b{font-weight:${look.strong};font-size:17px}
ui-form [data-ui="sum"]>button{${HIT};display:flex;align-items:center;gap:8px;min-height:44px;text-decoration:underline 1px ${look.edge};text-underline-offset:4px}
ui-form [data-ui="sum"]>button::after{content:"";width:17px;height:17px;${SIGN}}
ui-form [data-ui="sum"]>button:focus-visible{${look.focus};border-radius:8px}
ui-form [data-ui="error"]{margin:-8px 4px 0;color:${look.bad};font-size:15px}
ui-form>[data-ui="count"]{display:flex;align-items:center;gap:12px;color:${look.quiet};font-variant-numeric:tabular-nums}
ui-form>[data-ui="count"][hidden]{display:none}
ui-form [data-ui="count"]>i{flex:1;height:6px;border-radius:3px;background:linear-gradient(${look.ac} 0 0) 0 0/calc(var(--_part)*100%) 100% no-repeat ${look.slot};transition:background-size .5s ${look.ease}}`;

  class SharedForm extends UI {
    static needs = "form";
    static observedAttributes = ["count", "label"];
    get form() { return this.querySelector(":scope>form"); }
    build() {
      this.sum = h("div", "sum", { role: "alert", tabindex: "-1", hidden: true });
      this.counter = h("div", "count", { hidden: true }, h("i"), h("span"));
      this.prepend(this.sum, this.counter);
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const form = this.form;
      if (!form || form === this._wired) return;
      this._wired = form;
      form.noValidate = true;
      form.addEventListener("submit", (e) => { e.preventDefault(); if (this.check()) this.tell("send", { values: Object.fromEntries(new FormData(form)) }); });
      const again = (e) => { this.much(); if (this._tried && e.target.name !== undefined) { this.mark(e.target); this.write(); } };
      form.addEventListener("input", again); form.addEventListener("change", again);
      form.addEventListener("click", (e) => { if (e.target.closest?.("ui-button")?.getAttribute("type") === "submit" && !e.defaultPrevented) { e.preventDefault(); form.requestSubmit(); } });
    }
    get fields() { return [...this.form.elements].filter((el) => el.willValidate && el.type !== "submit" && el.type !== "button" && !el.closest("[data-ui]")); }
    name(el) { return el.closest("[label]")?.getAttribute("label") || el.labels?.[0]?.textContent.trim() || el.getAttribute("aria-label") || el.name; }
    words(el) {
      const v = el.validity;
      if (v.valid) return "";
      if (v.customError) return el.validationMessage;
      const own = el.dataset.error; if (own) return own;
      return v.valueMissing ? el.type === "checkbox" ? "Needs a tick" : "Still empty" : v.typeMismatch ? el.type === "email" ? "Not a full e-mail address" : "Not a full address" : v.tooShort ? `At least ${el.minLength} characters` : v.rangeUnderflow ? `At least ${el.min}` : v.rangeOverflow ? `At most ${el.max}` : v.patternMismatch ? el.title || "Not in the right form" : "Doesn't fit here";
    }
    mark(el) {
      const words = this.words(el), host = el.closest("ui-field,ui-select,ui-date,ui-suggest");
      if (host) { if (words) host.setAttribute("error", words); else host.removeAttribute("error"); return !words; }
      let note = el._note;
      if (words) { if (!note) (el.closest("label") || el).after(note = el._note = h("div", "error")); note.textContent = words; el.setAttribute("aria-invalid", "true"); } else { note?.remove(); el._note = null; el.removeAttribute("aria-invalid"); }
      return !words;
    }
    /** Checks everything, as sending does. True when nothing is missing. */
    check() {
      this._tried = true;
      const ok = this.fields.filter((el) => !this.mark(el)).length === 0;
      this.write(true);
      if (!ok) { this.tell("missing", { fields: this.fields.filter((el) => !el.validity.valid) }); this.sum.scrollIntoView({ block: "center", behavior: calm.matches ? "instant" : "smooth" }); this.sum.focus({ preventScroll: true }); }
      return ok;
    }
    write(fresh) {
      const wrong = this.fields.filter((el) => !el.validity.valid), was = this.sum.hidden;
      this.sum.hidden = !wrong.length;
      if (!wrong.length) return;
      this.sum.replaceChildren(h("b", "", {}, wrong.length === 1 ? "One thing is missing" : `${wrong.length} things are missing`), ...wrong.map((el) => { const b = h("button", "to", { icon: "down" }, this.name(el)); b.addEventListener("click", () => { el.closest("[label]")?.scrollIntoView({ block: "center", behavior: calm.matches ? "instant" : "smooth" }); el.focus({ preventScroll: true }); }); return b; }));
      if (fresh && was) look.arrive(this.sum);
    }
    much() {
      const all = this.fields.filter((el) => el.required), full = all.filter((el) => el.validity.valid).length;
      this.counter.hidden = !this.count || !all.length;
      this.counter.style.setProperty("--_part", all.length ? full / all.length : 0);
      this.counter.lastChild.textContent = `${full} of ${all.length}`;
    }
    draw() { if (this.label) this.form.setAttribute("aria-label", this.label); this.much(); }
  }
  reflect(SharedForm, ["label"], ["count"]);
