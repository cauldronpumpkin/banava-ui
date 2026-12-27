  // Free and taken times, sorted into parts of the day.
  const slotsStyle = `
ui-slots{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.2 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-slots>[data-ui="part"]{grid-column:1/-1;display:flex;justify-content:space-between;margin:8px 3px 0}
ui-slots>[data-ui="part"]:first-of-type{margin-top:0}
ui-slots>[data-ui="part"]>span{color:${look.quiet};font-size:15px}
ui-slots>button{${HIT};position:relative;display:grid;place-items:center;align-content:center;gap:2px;min-height:50px;text-align:center}
${look.key("ui-slots>button", '[aria-checked="true"]')}
ui-slots>button>small{font-size:14px}
ui-slots>button:disabled{background:none;box-shadow:inset 0 0 0 1px ${look.line};color:${look.quiet};text-decoration:line-through;pointer-events:none}
ui-slots>[data-ui="none"]{grid-column:1/-1;padding:26px;text-align:center;color:${look.quiet}}`;

  class SharedSlots extends UI {
    static observedAttributes = ["label", "value"];
    build() {
      this.setAttribute("role", "radiogroup");
      this.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && b.parentNode === this && b.value !== this.value) { this.value = b.value; this.tell("change", { value: b.value }); } });
      this.addEventListener("keydown", (e) => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], all = own(this).filter((b) => !b.disabled), i = all.indexOf(e.target); if (by && i >= 0) { e.preventDefault(); all[(i + by + all.length) % all.length].focus(); } });
      watch(this);
    }
    draw() {
      const all = own(this), groups = { Morning: [], Afternoon: [], Evening: [] };
      this.setAttribute("aria-label", this.label || "Times");
      all.forEach((b, i) => {
        const time = /(\d\d):(\d\d)/.exec(b.value), hour = time ? +time[1] : 12;
        groups[hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening"].push(b);
        if (!b.textContent.trim() && time) b.textContent = new Date(2027, 0, 1, hour, +time[2]).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        b.type = "button"; b.setAttribute("role", "radio"); b.disabled = b.hasAttribute("data-taken"); b.setAttribute("aria-checked", b.value === this.value && !!this.value); b.style.order = 0;
        b.tabIndex = 0;
      });
      let order = 0; const heads = [];
      for (const name in groups) if (groups[name].length) { const free = groups[name].filter((b) => !b.disabled).length, head = h("div", "part", {}, h("b", "", {}, name), h("span", "", {}, free ? `${free} free` : "Full")); head.firstChild.style.fontWeight = look.strong; head.style.order = ++order; heads.push(head); order++; groups[name].forEach((b) => { b.style.order = order; }); }
      this.querySelectorAll(':scope>[data-ui="part"],:scope>[data-ui="none"]').forEach((el) => el.remove());
      this.append(...(heads.length ? heads : [h("div", "none", {}, "No times on this day")]));
    }
  }
  reflect(SharedSlots, ["label", "value"]);
