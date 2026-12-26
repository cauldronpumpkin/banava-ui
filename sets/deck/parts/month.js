  // A month of days. One dark plate marks the chosen day and is carried to the next one you pick; today has an
  // outline, and a marked day a dot. The months slide past sideways.
  style("deck-month", `
[data-deck-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:470 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-deck-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:9px;margin:0 0 10px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:660 20px/1.2 var(--ui-font);letter-spacing:-.018em}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;border-radius:11px;background:var(--deck-top);box-shadow:var(--deck-one);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .34s var(--deck-spring),box-shadow .2s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:21px;height:21px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]:active{translate:0 3px;box-shadow:var(--deck-one-down);transition-duration:.05s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible{outline:3px solid var(--deck-deep);outline-offset:4px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-week"],[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-deck-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0;text-align:center;color:var(--deck-quiet);font-size:14px;font-weight:500}
[data-deck-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;overflow:clip;isolation:isolate}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]{grid-auto-rows:46px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"]{all:unset;position:absolute;z-index:-1;top:0;left:0;width:calc(100%/7);height:46px;pointer-events:none;transition:translate .34s var(--deck-ease),opacity .16s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"]::before{all:unset;content:"";position:absolute;inset:2px calc(50% - 20px) 6px;border-radius:10px;background:var(--ui-primary);box-shadow:var(--deck-pick)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"][data-none]{opacity:0}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;z-index:0;display:grid;place-items:center;box-sizing:border-box;padding-bottom:4px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .16s}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--deck-edge)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.4;pointer-events:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";z-index:-1;box-sizing:border-box;inset:2px calc(50% - 20px) 6px;border-radius:10px}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:720}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"])::before{border:1.75px solid var(--deck-edge)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:9px;left:calc(50% - 7px);width:14px;height:3px;border-radius:1px;background:var(--deck-deep)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button:active::before{background:var(--deck-slot)}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--ui-on-primary);font-weight:700}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]:active::before{background:none}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{background:currentColor}
[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:3px solid var(--deck-deep);outline-offset:2px}
@media (prefers-reduced-motion:reduce){[data-deck-month]:not(#_):not(#_) [data-ui="month-spot"],[data-deck-month]:not(#_):not(#_) [data-ui="month-days"]>button,[data-deck-month]:not(#_):not(#_) [data-ui="month-turn"]{transition:none}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), spotlight = make("span", "month-spot");
    box.toggleAttribute("data-deck-month", true);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(spotlight, days); box.append(head, week, grid); host.append(box);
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
      const jump = !spot || spot === "none" || moved;
      spot = at < 0 ? "none" : value;
      spotlight.toggleAttribute("data-none", at < 0);
      if (at >= 0) settle(spotlight, { translate: `${at % 7 * 100}% ${Math.floor(at / 7) * tall}px` }, jump);
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) {
        const wide = grid.offsetWidth;
        for (const el of [days, spotlight]) el.animate([{ transform: `translateX(${moved * wide}px)` }, { transform: "none" }], { duration: 360, easing: EASE });
      }
    };
  };
