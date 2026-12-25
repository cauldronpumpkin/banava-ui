  // One day from morning to evening, with the app's own buttons at their times.
  const dayPlanStyle = `
ui-day-plan{position:relative;display:block;height:calc(var(--_hours)*var(--_hour) + 24px);--_hour:72px;--_side:62px;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}
ui-day-plan>[data-ui="hours"]{position:absolute;inset:0;pointer-events:none}
ui-day-plan [data-ui="hours"]>span{position:absolute;left:0;right:0;top:calc(var(--_i)*var(--_hour) + 12px);height:0}
ui-day-plan [data-ui="hours"]>span::before{content:"";position:absolute;left:var(--_side);right:0;top:0;border-top:1px solid ${look.line}}
ui-day-plan [data-ui="hours"]>span>b{position:absolute;left:0;top:-10px;width:calc(var(--_side) - 10px);color:${look.quiet};font-size:14px;font-weight:500;line-height:20px;text-align:right;white-space:nowrap}
ui-day-plan>button{all:unset;display:flex;flex-direction:column;justify-content:flex-start;position:absolute;z-index:1;box-sizing:border-box;left:calc(var(--_side) + (100% - var(--_side))*var(--_col)/var(--_of) + 1px);width:calc((100% - var(--_side))/var(--_of) - 3px);top:calc(var(--_at)*var(--_hour) + 13px);height:calc(var(--_long)*var(--_hour) - 3px);min-height:26px;padding:7px 10px 4px 16px;overflow:hidden;background:var(--_face,${look.slot});color:var(--_on,var(--ui-ink));font-weight:650;line-height:1.22;overflow-wrap:anywhere;cursor:pointer;touch-action:manipulation}
ui-day-plan>button::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--_bar,${look.ac})}
ui-day-plan>button::after{content:attr(data-when);display:block;margin-top:2px;font-size:14px;font-weight:400;opacity:.9}
ui-day-plan>button[data-note]::after{content:attr(data-when) "\\a" attr(data-note);white-space:pre-line}
ui-day-plan>button[data-brief]::after{content:attr(data-when)}
ui-day-plan>button[data-short]{flex-direction:row;align-items:center;gap:10px;padding-block:0;white-space:nowrap}
ui-day-plan>button[data-short]::after{content:attr(data-when);margin:0}
ui-day-plan>button[data-thin]::after{display:none}
ui-day-plan>button[data-tone="good"]{--_bar:${look.good}}
ui-day-plan>button[data-tone="warn"]{--_bar:${look.warn}}
ui-day-plan>button[data-tone="bad"]{--_bar:${look.bad}}
ui-day-plan>button[data-tone="strong"]{--_face:${look.pick};--_on:${look.onPick};--_bar:transparent}
ui-day-plan>button:active{opacity:.82}
ui-day-plan>button:focus-visible{${look.focus};outline-offset:-3px}
ui-day-plan>[data-ui="now"]{position:absolute;z-index:2;left:calc(var(--_side) - 6px);right:0;top:calc(var(--_at)*var(--_hour) + 12px);height:0;border-top:2.5px solid var(--ui-ink);pointer-events:none}
ui-day-plan>[data-ui="now"]::before{content:"";position:absolute;left:-1px;top:-7px;width:12px;height:12px;border-radius:50%;background:var(--ui-ink)}
ui-day-plan>[data-ui="now"][hidden]{display:none}`;

  class SharedDayPlan extends UI {
    static observedAttributes = ["label", "date", "from", "to"];
    static at(text) { const m = /(?:^|T)(\d{1,2}):(\d\d)/.exec(text || ""); return m ? +m[1] + m[2] / 60 : NaN; }
    static clock(from, to) {
      const [a, b] = [from, to].map((at) => new Date(2027, 0, 1, 0, Math.round(at * 60))), text = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
      return text.formatRange && to < 24 ? text.formatRange(a, b) : `${text.format(a)} to ${text.format(b)}`;
    }
    get events() { return [...this.children].filter((el) => el.localName === "button" && !el.dataset.ui); }
    build() {
      this.setAttribute("role", "group");
      this.hours = this.part("div", "hours", { "aria-hidden": "true" });
      this.line = this.part("div", "now", { "aria-hidden": "true" });
      this.prepend(this.hours);
      this.append(this.line);
      new MutationObserver((list) => { if (list.some((one) => one.type === "childList" && one.target === this || /^data-(start|end)$/.test(one.attributeName))) this.draw(); }).observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-start", "data-end"] });
      this.addEventListener("click", (e) => {
        if (e.target !== this) return;
        const at = this._from + (e.clientY - this.getBoundingClientRect().top - 12) / this.high, half = Math.floor(at * 2) / 2;
        if (half < this._from || half >= this._to) return;
        this.tell("slot", { time: `${String(Math.floor(half)).padStart(2, "0")}:${half % 1 ? "30" : "00"}`, date: this.day });
      });
      const tick = () => { if (this.isConnected && !doc.hidden) this.now(); setTimeout(tick, 30000); };
      setTimeout(tick, 30000);
      doc.addEventListener("visibilitychange", () => { if (!doc.hidden) this.now(); });
    }
    get day() { return this.date.slice(0, 10) || dayText(new Date()); }
    get high() { return parseFloat(getComputedStyle(this).getPropertyValue("--_hour")) || 72; }
    now() {
      const d = new Date(), at = d.getHours() + d.getMinutes() / 60;
      this.line.hidden = this.day !== dayText(d) || at < this._from || at > this._to;
      this.line.style.setProperty("--_at", at - this._from);
    }
    /** Brings a time to the upper part of the screen: "14:30", or the present. */
    show(time) {
      const d = new Date(), at = time ? SharedDayPlan.at(time) : d.getHours() + d.getMinutes() / 60, y = this.getBoundingClientRect().top + (Math.max(this._from, at) - this._from) * this.high;
      let box = this.parentElement;
      while (box && box !== doc.body && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
      if (!box || box === doc.body) box = doc.scrollingElement;
      box.scrollBy({ top: y - innerHeight * .3, behavior: calm.matches ? "instant" : "smooth" });
    }
    draw() {
      const all = this.events.map((el) => { const start = SharedDayPlan.at(el.dataset.start), end = SharedDayPlan.at(el.dataset.end); return { el, start, end: end > start ? end : end === 0 || end < start ? 24 : start + 1 }; });
      for (const { el, start } of all) el.style.display = Number.isNaN(start) ? "none" : "";
      const good = all.filter(({ start }) => !Number.isNaN(start)).sort((a, b) => a.start - b.start || b.end - a.end);
      const hour = (name, or) => { const text = this.getAttribute(name), at = SharedDayPlan.at(text); return Number.isNaN(at) ? parseFloat(text) >= 0 ? parseFloat(text) : or : at; };
      this._from = Math.max(0, Math.floor(Math.min(hour("from", 8), ...good.map((one) => one.start))));
      this._to = Math.min(24, Math.ceil(Math.max(hour("to", 18), this._from + 1, ...good.map((one) => one.end))));
      const n = this._to - this._from;
      this.style.setProperty("--_hours", n);
      this.setAttribute("aria-label", this.label || dayName(this.day, { weekday: "long", day: "numeric", month: "long" }));
      const name = new Intl.DateTimeFormat(undefined, { hour: "numeric" });
      this.hours.replaceChildren(...Array.from({ length: n + 1 }, (_, i) => { const row = doc.createElement("span"), text = doc.createElement("b"); row.style.setProperty("--_i", i); text.textContent = name.format(new Date(2027, 0, 1, this._from + i)).replace(/^\d\d$/, "$&:00"); row.append(text); return row; }));
      // Those that overlap stand side by side.
      let group = [], until = -1;
      const close = () => { const of = Math.max(1, ...group.map((one) => one.col + 1)); group.forEach(({ el }) => el.style.setProperty("--_of", of)); group = []; };
      for (const one of good) {
        if (one.start >= until) { close(); until = -1; }
        const taken = new Set(group.filter((other) => other.end > one.start).map((other) => other.col));
        one.col = 0;
        while (taken.has(one.col)) one.col++;
        group.push(one);
        until = Math.max(until, one.end);
        const { el, start, end } = one, long = end - start;
        el.type ||= "button";
        el.style.setProperty("--_col", one.col);
        el.style.setProperty("--_at", start - this._from);
        el.style.setProperty("--_long", long);
        el.dataset.when = SharedDayPlan.clock(start, end);
        el.toggleAttribute("data-short", long < .75);
        el.toggleAttribute("data-brief", long < 1);
        el.toggleAttribute("data-thin", long < .4 || long < .75 && taken.size > 0);
      }
      close();
      this.now();
    }
  }
  reflect(SharedDayPlan, ["label", "date", "from", "to"]);
