  // Messages as bubbles by sender, with the day, the time and what became of each. The app's own messages stay as they are;
  // the names, days and times between them are the component's.
  const chatStyle = `
ui-chat{display:flex;flex-direction:column;align-items:flex-start;gap:4px;color:var(--ui-ink);font:400 calc(var(--ui-text)*1.0625)/1.4 var(--ui-font);overflow-wrap:anywhere}
ui-chat>:not([data-ui]){--_face:${look.slot};position:relative;box-sizing:border-box;max-width:84%;min-height:44px;margin:0;padding:11px 16px;color:var(--ui-ink)}
ui-chat>:not([data-ui]) img{display:block;max-width:100%;height:auto;border-radius:${look.small}}
ui-chat>:not([data-ui]) :first-child{margin-top:0}
ui-chat>:not([data-ui]) :last-child{margin-bottom:0}
ui-chat>[data-from="me"]{align-self:flex-end}
ui-chat>[data-state="sending"]{opacity:.62}
ui-chat>[data-ui="day"]{align-self:center;margin:14px 0 8px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-chat>[data-ui="day"]:first-child{margin-top:0}
ui-chat>[data-ui="who"]{margin:10px 4px 1px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-chat>[data-ui="when"]{margin:1px 5px 9px;color:${look.quiet};font-size:14px;font-variant-numeric:tabular-nums}
ui-chat>[data-ui="when"][data-mine]{align-self:flex-end}
ui-chat>[data-ui="retry"]{all:unset;align-self:flex-end;position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;min-height:44px;margin:-4px 5px 3px;color:${look.bad};font:600 max(15px,calc(var(--ui-text)*.9375))/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-chat>[data-ui="retry"]::before{content:"";width:20px;height:20px;${SIGN}}
ui-chat>[data-ui="retry"]>u{text-decoration:underline 2px;text-underline-offset:4px}
ui-chat>[data-ui="retry"]:focus-visible{${look.focus};border-radius:${look.small}}
ui-chat>[data-ui="typing"]{--_face:${look.slot};position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:11px 18px}
ui-chat>[data-ui="typing"]>i{width:8px;height:8px;border-radius:50%;background:${look.quiet};animation:ui-chat-wait 1.2s calc(var(--_i)*.16s) infinite ease-in-out}
@keyframes ui-chat-wait{0%,60%,100%{transform:none;opacity:.45}30%{transform:translateY(-4px);opacity:1}}
@media (prefers-reduced-motion:reduce){ui-chat>[data-ui="typing"]>i{animation:none;opacity:.7}}`;

  class SharedChat extends UI {
    static observedAttributes = ["label", "typing"];
    get messages() { return [...this.children].filter((el) => !el.dataset.ui); }
    build() {
      this.setAttribute("role", "log");
      this._watch = new MutationObserver(() => this.draw());
      this.wait = this.part("span", "typing", { role: "status" });
      for (let i = 0; i < 3; i++) { const dot = doc.createElement("i"); dot.style.setProperty("--_i", i); this.wait.append(dot); }
      this.addEventListener("click", (e) => {
        const again = e.target.closest?.('[data-ui="retry"]');
        if (again) this.tell("retry", { message: again._for });
      });
    }
    /** Adds a message at the end and moves there, unless the person has scrolled up to read. */
    add({ from = "", text = "", time = "", state = "", name = "" } = {}) {
      const near = this.near, el = doc.createElement("p");
      el.textContent = text;
      Object.assign(el.dataset, { from }, time && { time }, state && { state }, name && { name });
      this.append(el);
      this.draw();
      look.arrive(el);
      if (near || from === "me") this.end();
      return el;
    }
    /** What scrolls these messages: this element, a panel, or the page. */
    get scroller() {
      for (let el = this; el && el !== doc.body; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
      return doc.scrollingElement || root;
    }
    /** Where that stands when the newest message is in view: at its end, unless a good deal more follows the chat. */
    get goal() {
      const box = this.scroller, most = box.scrollHeight - box.clientHeight;
      if (box === this) return most;
      const top = box === doc.scrollingElement ? 0 : box.getBoundingClientRect().top, end = this.getBoundingClientRect().bottom - top + box.scrollTop;
      return box.scrollHeight - end < box.clientHeight * .4 ? most : Math.min(most, Math.max(0, end - box.clientHeight + 170));
    }
    get near() { const box = this.scroller, off = this.goal - box.scrollTop; return off < 160 && off > box.clientHeight * -.6; }
    end(smooth = true) { this.scroller.scrollTo({ top: this.goal, behavior: smooth && !calm.matches ? "smooth" : "instant" }); }
    draw(name) {
      if (name === "label") { this.setAttribute("aria-label", this.label || "Messages"); return; }
      this._watch.disconnect();
      for (const el of [...this.children]) if (/^(day|who|when|retry)$/.test(el.dataset.ui)) el.remove();
      const put = (tag, kind, text, spot) => { const el = this.part(tag, kind); el.textContent = text; spot(el); return el; };
      const at = (el) => { const d = el.dataset.time ? new Date(el.dataset.time) : null; return d && !Number.isNaN(+d) ? d : null; }, date = (d) => dayText(d), today = date(new Date());
      let day = "", all = this.messages;
      const others = new Set(all.map((el) => el.dataset.from).filter((from) => from && from !== "me"));
      all.forEach((el, i) => {
        const time = at(el), before = all[i - 1], after = all[i + 1], from = el.dataset.from || "";
        const mine = time ? date(time) : day, turned = mine !== day;
        if (turned) put("span", "day", mine === today ? "Today" : mine === dayPlus(today, -1) ? "Yesterday" : dayName(mine, { weekday: "long", day: "numeric", month: "long" }), (part) => el.before(part));
        day = mine;
        const next = after && at(after), close = (a, b) => !a || !b || Math.abs(b - a) < 300000, first = turned || !before || before.dataset.from !== el.dataset.from || !close(at(before), time);
        const last = !after || after.dataset.from !== el.dataset.from || (next && date(next) !== day) || !close(time, next);
        el.toggleAttribute("data-first", first);
        el.toggleAttribute("data-last", last);
        if (first && from !== "me" && (el.dataset.name || others.size > 1)) put("span", "who", el.dataset.name || from, (part) => el.before(part));
        const state = el.dataset.state || "";
        if (state === "failed") {
          const again = put("button", "retry", "", (part) => el.after(part));
          again.innerHTML = "<span></span><u></u>";
          again.children[0].textContent = "Not sent.";
          again.children[1].textContent = "Try again";
          setIcon(again, "warn");
          again._for = el;
        } else if (last && (time || state)) {
          const clock = time ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(time) : "", said = { sending: "Sending", sent: "Sent", read: "Read" }[state] || "";
          const when = put("span", "when", from === "me" ? [said, clock].filter(Boolean).join(" ") : clock, (part) => el.after(part));
          when.toggleAttribute("data-mine", from === "me");
        }
      });
      const typing = this.typing;
      if (typing) {
        const near = this.near, fresh = !this.wait.isConnected;
        this.wait.setAttribute("aria-label", typing === "true" ? "Typing" : `${typing} is typing`);
        this.append(this.wait);
        if (fresh && this._drawn) { look.arrive(this.wait); if (near) this.end(); }
      } else this.wait.remove();
      this._drawn = true;
      this._watch.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ["data-state", "data-time", "data-from", "data-name"] });
    }
    mended() { this.draw(); }
  }
  reflect(SharedChat, ["label", "typing"]);
