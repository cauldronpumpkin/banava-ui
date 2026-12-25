  // A month of days. Each week is a band of the fan, and the days follow its curve. One blade marks the chosen day and
  // swings to the next one you pick; today has an outline, and a marked day a small wedge.
  style("fan-month", `
[data-fan-month]:not(#_):not(#_){display:block;color:var(--ui-ink);font:460 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-fan-month]:not(#_):not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;gap:6px;margin:0 0 8px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-name"]{all:unset;flex:1;font:740 20px/1.2 var(--ui-font);letter-spacing:-.012em}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;box-sizing:border-box;width:46px;height:44px;clip-path:${blade("7px", "5px")};background:var(--fan-line);position:relative;isolation:isolate;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:translate .3s var(--fan-ease)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:20px;height:20px;margin-bottom:3px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]::after{all:unset;content:"";position:absolute;z-index:-1;inset:1.75px;clip-path:${blade("7px", "5px")};background:var(--fan-well)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]:active{translate:0 3px;transition-duration:.08s}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]:disabled{opacity:.35;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]:focus-visible::after{inset:4px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-week"],[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-fan-month]:not(#_):not(#_) [data-ui="month-week"]>span{all:unset;padding:8px 0 4px;text-align:center;color:var(--ui-ink-2);font-size:14px;font-weight:640}
[data-fan-month]:not(#_):not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;overflow:clip;isolation:isolate;padding-bottom:12px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]{position:relative;grid-auto-rows:46px;padding-bottom:0}
[data-fan-month]:not(#_):not(#_) [data-ui="month-bands"]{all:unset;position:absolute;z-index:-2;inset:0;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-bands"]>i{all:unset;position:absolute;left:0;right:0;height:58px;clip-path:${blade("", "12px")}}
[data-fan-month]:not(#_):not(#_) [data-ui="month-bands"]>i:nth-child(odd){background:var(--fan-other)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"]{all:unset;position:absolute;z-index:-1;top:0;left:0;width:calc(100%/7);height:46px;pointer-events:none;transition:translate .42s var(--fan-ease),rotate .42s var(--fan-ease),opacity .2s}
[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"]::before{all:unset;content:"";position:absolute;inset:1px max(0px,50% - 23px);clip-path:${blade("5px", "5px")};background:var(--fan-pick)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"][data-none]{opacity:0}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button{all:unset;position:relative;z-index:0;display:grid;place-items:center;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .2s}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+1){translate:0 8.82px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+2){translate:0 3.92px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+3){translate:0 0.98px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+5){translate:0 0.98px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+6){translate:0 3.92px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:nth-child(7n+7){translate:0 8.82px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button::before,[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button::after{all:unset;position:absolute;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-out]{color:var(--ui-ink-2);font-weight:400;font-size:14px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:disabled{opacity:.45;pointer-events:none}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button::before{content:"";z-index:-1;box-sizing:border-box;inset:3px calc(50% - 19px)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:800}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-current="date"]:not([aria-pressed="true"])::before{border:2px solid var(--fan-pick);border-radius:3px}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";bottom:4px;left:calc(50% - 5px);width:10px;height:6px;background:var(--fan-pick);clip-path:polygon(0 0,100% 0,65% 100%,35% 100%)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"]{color:var(--fan-on-pick);font-weight:800}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button[aria-pressed="true"][data-mark]::after{background:currentColor}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:not([aria-pressed="true"]):active::before{background:var(--fan-page)}
[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button:focus-visible::before{outline:3px solid var(--fan-pick);outline-offset:0}
@media (prefers-reduced-motion:reduce){[data-fan-month]:not(#_):not(#_) [data-ui="month-spot"],[data-fan-month]:not(#_):not(#_) [data-ui="month-days"]>button,[data-fan-month]:not(#_):not(#_) [data-ui="month-turn"]{transition:none}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), spotlight = make("span", "month-spot"), bands = make("div", "month-bands");
    box.toggleAttribute("data-fan-month", true);
    setIcon(back, "left", 2.6); setIcon(next, "right", 2.6);
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(bands, spotlight, days); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = "", high = 0;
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
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 46, tall = base + (plan.lines ? plan.lines * 9 + 8 : 0);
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
      if (bands.childElementCount !== rows || high !== tall) bands.replaceChildren(...Array.from({ length: rows }, (_, i) => { const band = doc.createElement("i"); band.style.top = `${i * tall}px`; band.style.height = `${tall + 12}px`; return band; }));
      high = tall;
      dressMonth(days, isos, { range, plan, base, tall, bend: (col) => { const side = col / 3 - 1; return side * side * 8.8; } });
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const jump = !spot || spot === "none" || moved;
      spot = at < 0 ? "none" : value;
      spotlight.toggleAttribute("data-none", at < 0);
      if (at >= 0) {
        const col = at % 7, side = col / 3 - 1; // The blade leans the way the curve does.
        settle(spotlight, { translate: `${col * 100}% ${Math.floor(at / 7) * tall + side * side * 8.8}px`, rotate: `${side * 7}deg` }, jump);
      }
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) {
        const wide = grid.offsetWidth;
        for (const el of [days, spotlight]) el.animate([{ transform: `rotate(${moved * 26}deg)`, transformOrigin: `${wide / 2}px 760px` }, { transform: "none", transformOrigin: `${wide / 2}px 760px` }], { duration: 440, easing: EASE });
      }
    };
  };
