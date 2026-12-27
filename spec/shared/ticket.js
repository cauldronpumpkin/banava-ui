  // A ticket or pass: what it is for, its facts, and under the tear line its code.
  const ticketStyle = `
ui-ticket{position:relative;display:grid;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);filter:drop-shadow(0 8px 10px rgb(var(--ui-shade)/.13))}
ui-ticket>[data-ui="back"]{position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) var(--_low,0px);pointer-events:none}
ui-ticket [data-ui="back"]>i{background:var(--ui-surface);--_n:11px}
ui-ticket [data-ui="back"]>i:first-child{border-radius:${look.round} ${look.round} 0 0;-webkit-mask:radial-gradient(circle at 0 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle at 0 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 100%,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat}
ui-ticket [data-ui="back"]>i:last-child{border-radius:0 0 ${look.round} ${look.round};-webkit-mask:radial-gradient(circle at 0 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle at 0 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 0,#0000 var(--_n),#000 calc(var(--_n) + .5px)) 100% 0/51% 100% no-repeat}
ui-ticket>*{position:relative}
ui-ticket>[data-ui="head"]{padding:20px 22px 4px}
ui-ticket [data-ui="head"]>b{display:block;${look.title(26)}}
ui-ticket [data-ui="head"]>span{color:${look.quiet}}
ui-ticket>[data-ui="facts"]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px;padding:14px 22px 20px}
ui-ticket [data-ui="facts"]>div>small{display:block;color:${look.quiet};font-size:15px}
ui-ticket [data-ui="facts"]>div>b{font-weight:${look.plain};font-size:19px}
ui-ticket>:not([data-ui]){display:none}
ui-ticket>[data-ui="low"]{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:18px;margin:0 16px;padding:18px 6px 20px;border-top:2px dashed ${look.mid}}
ui-ticket>[data-ui="low"][hidden]{display:none}
ui-ticket [data-ui="code"]{width:112px;height:112px;padding:9px;box-sizing:border-box;border-radius:${look.small};background:#fff;color:#101211}
ui-ticket [data-ui="code"] svg{display:block;width:100%;height:100%}
ui-ticket [data-ui="low"] b{display:block;font-weight:${look.plain};font-size:19px;letter-spacing:.04em;overflow-wrap:anywhere}
ui-ticket [data-ui="low"] span{color:${look.quiet}}
ui-ticket[used]>:not([data-ui="back"]){opacity:.5}
ui-ticket[used] [data-ui="low"] span{color:var(--ui-ink)}`;

  class SharedTicket extends UI {
    static observedAttributes = ["label", "note", "code", "used", "hint"];
    build() {
      this.setAttribute("role", "group");
      this.back = h("div", "back", { "aria-hidden": "true" }, h("i"), h("i")); this.head = h("div", "head", {}, h("b"), h("span")); this.facts = h("div", "facts");
      this.square = h("div", "code", { role: "img" }); this.low = h("div", "low", {}, this.square, h("div", "", {}, h("b"), h("span")));
      this.append(this.back, this.head, this.facts, this.low);
      new ResizeObserver(() => this.style.setProperty("--_low", `${this.low.offsetHeight}px`)).observe(this.low);
      watch(this);
    }
    draw() {
      this.head.firstChild.textContent = this.label; this.head.lastChild.textContent = this.note; this.setAttribute("aria-label", this.label || "Ticket");
      this.facts.replaceChildren(...own(this).map((el) => h("div", "", {}, h("small", "", {}, el.dataset.name || ""), h("b", "", {}, el.textContent.trim()))));
      this.low.hidden = !this.code;
      if (this.code && this._code !== this.code) { this._code = this.code; const p = qrPicture(this.code); this.square.replaceChildren(...(p ? [p] : [])); this.square.setAttribute("aria-label", `Code ${this.code}`); }
      const words = this.low.lastChild; words.firstChild.textContent = this.code.length < 26 ? this.code : ""; words.lastChild.textContent = this.used ? "Used" : this.hint || "Show this at the door";
    }
  }
  reflect(SharedTicket, ["label", "note", "code", "hint"], ["used"]);
