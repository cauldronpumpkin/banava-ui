  // Text from an AI with headings, lists, links, tables and code, shown as it arrives. Everything goes in as text, never as HTML.
  const answerStyle = `
ui-answer{position:relative;display:block;color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.55 var(--ui-font);overflow-wrap:break-word}
ui-answer>[data-ui="body"]>*{margin:0 0 12px}
ui-answer>[data-ui="body"]>:last-child{margin-bottom:0}
ui-answer [data-ui="body"] :is(h3,h4){${look.title(22)};margin:20px 0 8px}
ui-answer [data-ui="body"] h4{font-size:18px}
ui-answer [data-ui="body"]>:first-child{margin-top:0}
ui-answer :is(ul,ol){padding-left:1.35em}
ui-answer li+li{margin-top:5px}
ui-answer li::marker{color:${look.quiet}}
ui-answer strong{font-weight:600}
ui-answer code{padding:2px 6px;border-radius:7px;background:${look.slot};font:.9em/1.4 ui-monospace,Menlo,Consolas,monospace}
ui-answer pre{padding:14px 16px;border-radius:${look.small};background:${look.slot};overflow:auto hidden;scrollbar-width:none}
ui-answer pre>code{padding:0;background:none;font-size:15px;line-height:1.55}
ui-answer blockquote{padding:2px 0 2px 16px;border-left:3px solid ${look.mid};color:${look.quiet}}
ui-answer [data-ui="link"]{${HIT};color:${look.ac};text-decoration:underline 1px;text-underline-offset:4px}
ui-answer [data-ui="link"]:focus-visible{${look.focus};border-radius:4px}
ui-answer hr{border:0;border-top:1px solid ${look.line}}
ui-answer [data-ui="wide"]{overflow:auto hidden;scrollbar-width:none}
ui-answer table{border-collapse:collapse;font-size:16px}
ui-answer :is(th,td){padding:9px 18px 9px 0;border-bottom:1px solid ${look.line};text-align:start;font-weight:400;white-space:nowrap}
ui-answer th{color:${look.quiet}}
ui-answer>[data-ui="wait"]{display:none;width:11px;height:11px;margin:8px 2px;border-radius:50%;background:${look.ac};animation:ui-answer-wait 1.1s infinite alternate}
ui-answer[busy]>[data-ui="wait"]{display:block}
@keyframes ui-answer-wait{to{opacity:.3}}
@media (prefers-reduced-motion:reduce){ui-answer>[data-ui="wait"]{animation:none}}`;

  class SharedAnswer extends UI {
    static observedAttributes = ["busy"];
    build() {
      // Text the app wrote between the tags counts as the first answer.
      if (this._text === undefined) this._text = this.textContent.trim() ? this.textContent.replace(/^\n+|\s+$/g, "") : "";
      this.replaceChildren();
      this.body = h("div", "body"); this.append(this.body, h("span", "wait", { role: "status", "aria-label": "Still writing" }));
      this.addEventListener("click", (e) => { const link = e.target.closest('[data-ui="link"]'); if (link) this.tell("link", { href: link.dataset.href }); });
    }
    get text() { return this._text || ""; }
    set text(text) { this._text = String(text); if (this._ready && !this._due) { this._due = true; requestAnimationFrame(() => { this._due = false; this.write(); }); } }
    /** Adds a piece as it comes in. */
    add(piece) { this.text = this.text + piece; }
    inline(to, text) {
      const RULE = /`([^`]+)`|\*\*(.+?)\*\*|__(.+?)__|\*([^*\s][^*]*?)\*|(?<![\w])_([^_]+)_(?![\w])|\[([^\]]+)\]\(([^)\s]+)\)/;
      for (let m; (m = RULE.exec(text)); text = text.slice(m.index + m[0].length)) {
        if (m.index) to.append(text.slice(0, m.index));
        if (m[1]) to.append(h("code", "", {}, m[1]));
        else if (m[6]) { const link = h("a", "link", { role: "link", tabindex: 0, "data-href": m[7] }); this.inline(link, m[6]); to.append(link); }
        else { const el = h(m[2] || m[3] ? "strong" : "em"); this.inline(el, m[2] || m[3] || m[4] || m[5]); to.append(el); }
      }
      if (text) to.append(text);
      return to;
    }
    blocks(text) {
      const out = [], lines = text.split("\n");
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i], t = line.trim();
        let m;
        if (!t) continue;
        if ((m = /^```/.exec(t))) { const code = []; while (++i < lines.length && !/^```/.test(lines[i].trim())) code.push(lines[i]); out.push(h("pre", "", { tabindex: 0 }, h("code", "", {}, code.join("\n")))); }
        else if ((m = /^(#{1,6})\s+(.*)$/.exec(t))) out.push(this.inline(h(m[1].length < 3 ? "h3" : "h4"), m[2]));
        else if (/^(-{3,}|\*{3,})$/.test(t)) out.push(h("hr"));
        else if (/^>/.test(t)) { const q = [t]; while (/^\s*>/.test(lines[i + 1] || "")) q.push(lines[++i].trim()); out.push(this.inline(h("blockquote"), q.map((x) => x.replace(/^>\s?/, "")).join(" "))); }
        else if (/^([-*+•]|\d+[.)])\s/.test(t)) {
          const list = h(/^\d/.test(t) ? "ol" : "ul"); if (/^\d/.test(t)) list.start = parseInt(t, 10);
          for (; i < lines.length; i++) { const it = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/.exec(lines[i]); if (it) { const li = this.inline(h("li"), it[3]); if (it[1].length > 1 && list.lastChild) { let sub = list.lastChild.querySelector("ul,ol"); if (!sub) list.lastChild.append(sub = h(/\d/.test(it[2]) ? "ol" : "ul")); sub.append(li); } else list.append(li); } else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && list.lastChild) this.inline(list.lastChild, ` ${lines[i].trim()}`); else { i--; break; } }
          out.push(list);
        }
        else if (/^\|.*\|$/.test(t) && /^\|?[\s:|-]+\|?$/.test((lines[i + 1] || "").trim()) && lines[i + 1].includes("-")) { const cells = (row, tag) => h("tr", "", {}, ...row.trim().replace(/^\||\|$/g, "").split("|").map((c) => this.inline(h(tag), c.trim()))), table = h("table", "", {}, h("thead", "", {}, cells(t, "th"))), body = h("tbody"); i++; while (/^\s*\|/.test(lines[i + 1] || "")) body.append(cells(lines[++i], "td")); table.append(body); out.push(h("div", "wide", {}, table)); }
        else { const p = [t]; while (lines[i + 1]?.trim() && !/^\s*(#{1,6}\s|```|>|([-*+•]|\d+[.)])\s|\|)/.test(lines[i + 1])) p.push(lines[++i].trim()); out.push(this.inline(h("p"), p.join(" "))); }
      }
      return out;
    }
    write() {
      // Only what changed is put in again, so a long answer stays quick and a selection survives.
      const now = this.blocks(this.text), body = this.body;
      now.forEach((el, i) => { const was = body.children[i]; if (!was) { body.append(el); if (this.busy) move(el, [{ opacity: 0 }, { opacity: 1 }], 260); } else if (!was.isEqualNode(el)) was.replaceWith(el); });
      while (body.childElementCount > now.length) body.lastChild.remove();
    }
    draw() { this.write(); this.setAttribute("aria-busy", this.busy); }
  }
  reflect(SharedAnswer, [], ["busy"]);
