  // A month of days. The chosen day sits on a dark pill that stretches to the next one you pick.
  style("drift-month", `
[data-ui="month"]:not(#_){display:block;color:var(--ui-ink);font:500 15px/1 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;touch-action:pan-y}
[data-ui="month-head"]:not(#_){display:flex;align-items:center;gap:4px;margin:0 0 10px 12px}
[data-ui="month-name"]:not(#_){flex:1;font:650 18px/1.2 var(--ui-font);letter-spacing:-.02em}
[data-ui="month-turn"]:not(#_){all:unset;display:grid;place-items:center;width:44px;height:44px;border-radius:15px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .5s var(--drift-spring),background .2s}
[data-ui="month-turn"]:not(#_)::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
[data-ui="month-turn"]:not(#_):active{scale:.88;background:var(--ui-fill);transition-duration:.12s}
[data-ui="month-turn"]:not(#_):disabled{opacity:.25;pointer-events:none}
[data-ui="month-week"]:not(#_),[data-ui="month-days"]:not(#_),[data-ui="month-pill"]:not(#_){display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
[data-ui="month-week"]:not(#_)>span{padding:4px 0 8px;text-align:center;color:var(--ui-ink-2);font-size:12px;font-weight:600}
[data-ui="month-grid"]:not(#_){position:relative}
[data-ui="month-days"]:not(#_){grid-auto-rows:44px}
[data-ui="month-days"]:not(#_)>button{all:unset;position:relative;display:grid;place-items:center;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-ui="month-days"]:not(#_)>button[data-out]{color:var(--ui-ink-2);opacity:.45}
[data-ui="month-days"]:not(#_)>button:disabled{opacity:.22;pointer-events:none}
[data-ui="month-days"]:not(#_)>button[aria-current]{font-weight:700;color:var(--ui-ink)}
[data-ui="month-days"]:not(#_)>button[aria-current]::before{content:"";position:absolute;inset:4px calc(50% - 18px);border:1.5px solid var(--ui-ink-3);border-radius:13px}
[data-ui="month-days"]:not(#_)>button:focus-visible{outline:3px solid var(--ui-accent);outline-offset:-1px;border-radius:14px}
[data-ui="month-days"]:not(#_)>button[data-mark]::after,[data-ui="month-pill"]:not(#_)>i[data-mark]::after{content:"";position:absolute;bottom:7px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--ui-accent)}
[data-ui="month-pill"]:not(#_){position:absolute;inset:0;grid-auto-rows:44px;background:var(--ui-primary);color:var(--ui-on-primary);font-weight:650;pointer-events:none;clip-path:inset(var(--_t) var(--_r) var(--_b) var(--_l) round 14px);transition:--_l .34s var(--drift-glide),--_r .34s var(--drift-glide),--_t .34s var(--drift-glide),--_b .34s var(--drift-glide),opacity .2s}
[data-ui="month-pill"]:not(#_)[data-x="right"]{transition-duration:.52s,.3s,.34s,.34s,.2s}
[data-ui="month-pill"]:not(#_)[data-x="left"]{transition-duration:.3s,.52s,.34s,.34s,.2s}
[data-ui="month-pill"]:not(#_)>i{position:relative;display:grid;place-items:center;font-style:normal}
[data-ui="month-pill"]:not(#_)>i::before{content:attr(data-text)}
@media (prefers-reduced-motion:reduce){[data-ui="month-pill"]:not(#_),[data-ui="month-turn"]:not(#_){transition:none!important}}`);

  const isoDay = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const readDay = (text) => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(text || ""); return m ? new Date(+m[1], m[2] - 1, +(m[3] || 1)) : null; };
  const firstWeekday = () => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return /-(US|CA|IN|JP|BR|MX|IL)\b/.test(navigator.language) ? 0 : 1; } };

  /** Draws into host. state() gives { value, month, min, max, marks }; pick(day) and turn(month) report. */
  const monthView = (host, state, pick, turn) => {
    const make = (tag, name) => { const el = doc.createElement(tag); el.dataset.ui = name; if (tag === "button") el.type = "button"; return el; };
    const box = make("div", "month"), head = make("div", "month-head"), name = make("span", "month-name");
    const back = make("button", "month-turn"), next = make("button", "month-turn"), week = make("div", "month-week"), grid = make("div", "month-grid"), days = make("div", "month-days"), pill = make("div", "month-pill");
    setIcon(back, "left"); setIcon(next, "right");
    back.setAttribute("aria-label", "Month before"); next.setAttribute("aria-label", "Month after");
    name.setAttribute("aria-live", "polite"); pill.setAttribute("aria-hidden", "true"); week.setAttribute("aria-hidden", "true");
    head.append(name, back, next); grid.append(days, pill); box.append(head, week, grid); host.append(box);
    const start = firstWeekday();
    const narrow = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
    for (let i = 0; i < 7; i++) { const el = doc.createElement("span"); el.textContent = narrow.format(new Date(2023, 0, 1 + start + i)); week.append(el); }
    let shown = "", spot = null;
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
      const { value = "", month, min = "", max = "", marks = [] } = state();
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
      const focus = days.contains(doc.activeElement) ? doc.activeElement.dataset.day : "";
      const at = list.findIndex((d) => isoDay(d) === value);
      const rest = at >= 0 ? at : Math.max(lead, list.findIndex((d) => isoDay(d) === today));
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
      pill.replaceChildren(...list.map((d) => { const i = doc.createElement("i"); i.dataset.text = d.getDate(); i.toggleAttribute("data-mark", marks.includes(isoDay(d))); return i; }));
      if (focus) days.querySelector(`[data-day="${focus}"]`)?.focus();
      const place = () => {
        const col = at % 7, row = Math.floor(at / 7);
        pill.dataset.x = !spot || spot.col === col ? "" : col > spot.col ? "right" : "left";
        pill.style.setProperty("--_l", `calc(${(col + .5) / 7 * 100}% - 20px)`);
        pill.style.setProperty("--_r", `calc(${(6.5 - col) / 7 * 100}% - 20px)`);
        pill.style.setProperty("--_t", `${row * 44 + 2}px`);
        pill.style.setProperty("--_b", `${(rows - 1 - row) * 44 + 2}px`);
        spot = { col, row };
      };
      if (at < 0) { pill.style.opacity = 0; spot = null; }
      else {
        // Appear in place on a new month; travel only within one that was already showing.
        if (!spot || !same) { pill.style.transition = "none"; place(); pill.getBoundingClientRect(); pill.style.transition = ""; } else place();
        pill.style.opacity = 1;
      }
      back.disabled = !!min && now <= min.slice(0, 7);
      next.disabled = !!max && now >= max.slice(0, 7);
      if (moved && !calm.matches && grid.animate) grid.animate([{ transform: `translateX(${moved * 28}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.25,1)" });
    };
  };
