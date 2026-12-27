  // A question to vote on. After the vote the answers fill up to their share.
  const pollStyle = `
ui-poll{position:relative;display:grid;gap:8px;color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-poll>[data-ui="ask"]{margin:0 3px 6px;${look.title(21)}}
ui-poll>button{${HIT};position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 16px}
${look.key("ui-poll>button", "[data-none]")}
ui-poll>button>[data-ui="fill"]{position:absolute;z-index:-1;inset:0;transform-origin:0 0;transform:scaleX(0);background:${look.mid};opacity:.42;transition:transform .8s ${look.ease}}
ui-poll>[aria-pressed="true"]>[data-ui="fill"]{background:${look.ac};opacity:.24}
ui-poll[data-open]>button>[data-ui="fill"]{transform:scaleX(var(--_part))}
ui-poll>button>[data-ui="much"]{margin-left:auto;opacity:0;transition:opacity .3s}
ui-poll[data-open]>button>[data-ui="much"]{opacity:1}
ui-poll>button>[data-ui="tick"]{display:none;width:20px;height:20px;order:-1;${SIGN}}
ui-poll>[aria-pressed="true"]>[data-ui="tick"]{display:block}
ui-poll[closed]>button{pointer-events:none}
ui-poll>[data-ui="foot"]{margin:2px 3px 0;color:${look.quiet};font-size:15px}
@media (prefers-reduced-motion:reduce){ui-poll *{transition:none!important}}`;

  class SharedPoll extends UI {
    static observedAttributes = ["label", "value", "closed"];
    get options() { return own(this).filter((el) => el.localName === "button"); }
    build() {
      this.setAttribute("role", "group");
      this.ask = h("div", "ask", { role: "heading", "aria-level": 3 }); this.foot = h("div", "foot", { "aria-live": "polite" });
      this.prepend(this.ask); this.append(this.foot);
      this.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b || b.parentNode !== this || this.closed) return;
        const was = this.options.find((o) => o.value === this.value), off = was === b;
        if (was) was.dataset.votes = Math.max(0, (+was.dataset.votes || 0) - 1);
        if (!off) b.dataset.votes = (+b.dataset.votes || 0) + 1;
        this.value = off ? "" : b.value;
        this.tell("change", { value: this.value });
      });
      watch(this);
    }
    draw() {
      const all = this.options, sum = all.reduce((s, b) => s + (+b.dataset.votes || 0), 0), open = !!this.value || this.closed;
      this.ask.textContent = this.label;
      this.flag("data-open", open);
      all.forEach((b, i) => {
        if (!b.value) b.value = i + 1; b.type = "button";
        if (!b.querySelector('[data-ui="fill"]')) b.append(h("span", "fill"), h("span", "tick", { icon: "check" }), h("span", "much"));
        const part = sum ? (+b.dataset.votes || 0) / sum : 0;
        b.style.setProperty("--_part", part); b.setAttribute("aria-pressed", b.value === this.value && !!this.value);
        const much = b.querySelector('[data-ui="much"]'); if (open) roll(much, `${Math.round(part * 100)} %`); else much.textContent = "";
      });
      this.foot.textContent = `${sum.toLocaleString()} ${sum === 1 ? "vote" : "votes"}${this.closed ? ", closed" : open ? "" : ", tap to vote"}`;
    }
  }
  reflect(SharedPoll, ["label", "value"], ["closed"]);
