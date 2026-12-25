  // A month of days, printed like a tear-off calendar. The chosen day is a flap that turns over to the
  // next one you pick, and another month swings down from the top edge.
  style("fold-month", `
[data-fold-month]:not(#_){display:block;color:var(--ui-ink);font:600 16px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-fold-month]:not(#_) [data-ui="month-head"]{all:unset;display:flex;align-items:center;margin:0 0 6px}
[data-fold-month]:not(#_) [data-ui="month-name"]{all:unset;flex:1;padding-left:10px;font:700 27px/1.1 ${big}}
[data-fold-month]:not(#_) [data-ui="month-turn"]{all:unset;display:grid;place-items:center;width:44px;height:44px;background:color-mix(in srgb,var(--ui-ink) 8%,transparent);cursor:pointer;transform-origin:100% 50%;-webkit-tap-highlight-color:transparent;transition:transform .4s var(--fold-spring)}
[data-fold-month]:not(#_) [data-ui="month-turn"]:last-child{background:color-mix(in srgb,var(--ui-ink) 13%,transparent);transform-origin:0 50%}
[data-fold-month]:not(#_) [data-ui="month-turn"]::before{all:unset;content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-fold-month]:not(#_) [data-ui="month-turn"]:active{transform:perspective(200px) rotateY(-28deg);transition-duration:.1s}
[data-fold-month]:not(#_) [data-ui="month-turn"]:last-child:active{transform:perspective(200px) rotateY(28deg)}
[data-fold-month]:not(#_) [data-ui="month-turn"]:disabled{opacity:.3;pointer-events:none}
[data-fold-month]:not(#_) [data-ui="month-turn"]:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-3px}
[data-fold-month]:not(#_) [data-ui="month-week"],[data-fold-month]:not(#_) [data-ui="month-days"]{all:unset;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-fold-month]:not(#_) [data-ui="month-week"]{border-bottom:2px solid var(--ui-ink)}
[data-fold-month]:not(#_) [data-ui="month-week"]>span{all:unset;padding:9px 0 7px;text-align:center;color:var(--ui-ink-2);font-size:12.5px;font-weight:650}
[data-fold-month]:not(#_) [data-ui="month-grid"]{all:unset;position:relative;display:block;transform-origin:50% 0}
[data-fold-month]:not(#_) [data-ui="month-days"]{grid-auto-rows:44px}
[data-fold-month]:not(#_) [data-ui="month-days"]>button{all:unset;position:relative;display:grid;place-items:center;text-align:center;box-shadow:0 1px 0 var(--ui-line);cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[data-out]{color:var(--ui-ink-2);opacity:.86;font-weight:450}
[data-fold-month]:not(#_) [data-ui="month-days"]>button:disabled{opacity:.25;pointer-events:none}
[data-fold-month]:not(#_) [data-ui="month-days"]>button::before,[data-fold-month]:not(#_) [data-ui="month-days"]>button::after{all:unset}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[aria-current]{font-weight:800}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[aria-current]::before{content:"";position:absolute;bottom:8px;left:calc(50% - 9px);width:18px;height:2.5px;background:var(--ui-ink)}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[data-mark]::after{content:"";position:absolute;top:3px;right:3px;width:10px;height:10px;background:linear-gradient(to bottom left,var(--ui-accent) calc(50% - .5px),transparent calc(50% + .5px))}
[data-fold-month]:not(#_) [data-ui="month-days"]>button:active{background:color-mix(in srgb,var(--ui-ink) 9%,transparent)}
[data-fold-month]:not(#_) [data-ui="month-days"]>button:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-2px;z-index:3}
[data-fold-month]:not(#_) [data-ui="month-days"]>button[aria-pressed="true"]:focus-visible{color:transparent;outline-color:var(--ui-accent)}
[data-fold-month]:not(#_) [data-fold-flaps]>span>i{font-weight:750;--_f:13px}
@media (prefers-reduced-motion:reduce){[data-fold-month]:not(#_) [data-ui="month-turn"]{transition:none!important;transform:none!important}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks, events, range }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month-sheet"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days");
    box.toggleAttribute("data-fold-month", true);
    const flap = flaps(grid);
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(days, flap.box); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "";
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
      const same = shown === now;
      shown = now;
      name.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(first);
      const lead = (first.getDay() - start + 7) % 7;
      const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const rows = Math.ceil((lead + count) / 7);
      const spoken = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
      const list = Array.from({ length: rows * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i));
      const isos = list.map(isoDay), plan = planBars(isos, events), base = 44, tall = base + (plan.lines ? plan.lines * 9 + 5 : 0);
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
      // Appear in place on a new month; turn over only within one that was already showing.
      if (at < 0) flap.clear();
      else {
        const col = at % 7, row = Math.floor(at / 7);
        flap.lay({ left: `calc(${col / 7 * 100}% + 2px)`, top: `${row * tall + 1}px`, width: `calc(${100 / 7}% - 4px)`, height: "42px" }, (face) => word(face, list[at].getDate()), same);
      }
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) grid.animate([{ transform: `perspective(700px) rotateX(${moved > 0 ? -84 : 62}deg)`, opacity: moved > 0 ? 1 : 0 }, { transform: "perspective(700px) rotateX(0deg)", opacity: 1 }], { duration: 460, easing: curve("spring") });
    };
  };
