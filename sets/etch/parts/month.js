  // A month of days. The chosen day has a heavy ring that closes around it; today is underlined.
  style("etch-month", `
[data-etch-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:400 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-etch-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:8px;margin:0 0 8px}
[data-etch-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:450 23px/1.2 ${big};letter-spacing:-.01em}
[data-etch-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ui-ink-3);cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-etch-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-etch-month]:not(#_):not(#_) [data-ui="month-turn"]:active{box-shadow:inset 0 0 0 2.5px var(--etch-ac);color:var(--etch-ac)}
[data-etch-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-etch-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible{outline:3px solid var(--etch-ac);outline-offset:2px}
[data-etch-month]:not(#_):not(#_) [data-ui="month-week"],[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-etch-month]:not(#_):not(#_) [data-ui="month-week"]{border-bottom:1px solid var(--ui-ink-3);margin-bottom:4px}
[data-etch-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0;text-align:center;color:var(--ui-ink-2);font-size:14px;font-weight:500}
[data-etch-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]{grid-auto-rows:46px}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;display:grid;place-items:center;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--ui-ink-3)}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.35;pointer-events:none}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:700}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"]){text-decoration:underline 2px;text-underline-offset:5px}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:5px;left:calc(50% - 3px);width:6px;height:6px;border-radius:50%;background:var(--etch-ac)}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";box-sizing:border-box;inset:1px calc(50% - 22px);border-radius:50%}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button:active::before{background:var(--ui-fill)}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--etch-ac);font-weight:700}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]::before{border:2.5px solid var(--etch-ac)}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{bottom:7px}
[data-etch-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:3px solid var(--etch-ac);outline-offset:-1px}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days");
    box.toggleAttribute("data-etch-month", true);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(days); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = "";
    const shift = (by) => { const d = readDay(shown); d.setMonth(d.getMonth() + by); turn(isoDay(d).slice(0, 7)); };
    back.addEventListener("click", () => shift(-1));
    next.addEventListener("click", () => shift(1));
    days.addEventListener("click", (e) => { const day = e.target.closest("button"); if (day) pick(day.dataset.day); });
    days.addEventListener("keydown", (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
      const on = e.target.dataset.day;
      if (!by || !on) return;
      e.preventDefault();
      const d = readDay(on);
      d.setDate(d.getDate() + by);
      if (isoDay(d).slice(0, 7) !== shown) turn(isoDay(d).slice(0, 7));
      const to = days.querySelector(`[data-day="${isoDay(d)}"]:not(:disabled)`);
      if (to) { days.querySelector('[tabindex="0"]')?.setAttribute("tabindex", -1); to.tabIndex = 0; to.focus(); }
    });
    let from = null;
    days.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; });
    days.addEventListener("pointerup", (e) => {
      if (!from) return;
      const x = e.clientX - from.x, y = e.clientY - from.y;
      from = null;
      if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y) * 1.5) return;
      const eat = (c) => c.stopImmediatePropagation();
      days.addEventListener("click", eat, { capture: true, once: true });
      setTimeout(() => days.removeEventListener("click", eat, true), 60);
      const button = x < 0 ? next : back;
      if (!button.disabled) shift(x < 0 ? 1 : -1);
    });
    return () => {
      const { value = "", month, min = "", max = "", marks = [], events, range } = state();
      const today = isoDay(new Date());
      const now = (month || value || today).slice(0, 7);
      const first = readDay(now);
      const moved = shown && shown !== now ? (now > shown ? 1 : -1) : 0;
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 46, tall = base + (plan.lines ? plan.lines * 9 + 5 : 0);
      const focus = days.contains(doc.activeElement) ? doc.activeElement.dataset.day : "";
      const at = list.findIndex((d) => isoDay(d) === value);
      const rest = at >= 0 ? at : isos.includes(range?.from) ? isos.indexOf(range.from) : Math.max(lead, list.findIndex((d) => isoDay(d) === today));
      days.replaceChildren(...list.map((d, i) => {
        const day = doc.createElement("button"), iso = isoDay(d);
        day.type = "button"; day.dataset.day = iso; day.textContent = d.getDate();
        day.setAttribute("aria-label", spoken.format(d));
        day.toggleAttribute("data-out", d.getMonth() !== first.getMonth());
        day.toggleAttribute("data-mark", marks.includes(iso));
        if (iso === today) day.setAttribute("aria-current", "date");
        day.setAttribute("aria-pressed", i === at);
        day.disabled = (min && iso < min.slice(0, 10)) || (max && iso > max.slice(0, 10));
        day.tabIndex = i === rest ? 0 : -1;
        return day;
      }));
      dressMonth(days, isos, { range, plan, base, tall });
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const on = days.children[at];
      if (on && spot && spot !== value && !calm.matches && on.animate) on.animate([{ clipPath: "circle(30%)" }, { clipPath: "circle(75%)" }], { duration: 200, easing: EASE, pseudoElement: "::before" });
      spot = value || "none";
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) days.animate([{ clipPath: moved > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 260, easing: EASE });
    };
  };
