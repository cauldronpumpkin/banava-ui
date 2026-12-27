  // Code to read and copy, with calm colours and line numbers. The words come from the app's own <pre>.
  const codeBlockStyle = `
ui-code-block{position:relative;display:block;overflow:hidden;color:var(--ui-ink);font:${look.plain} 15px/1.6 var(--ui-font)}
${look.group("ui-code-block")}
ui-code-block{background:var(--ui-surface)}
ui-code-block>[data-ui="bar"]{display:flex;align-items:center;justify-content:space-between;padding:5px 6px 5px 18px;border-bottom:1px solid ${look.line};color:${look.quiet};${STILL}}
ui-code-block [data-ui="copy"]{${HIT};display:flex;align-items:center;gap:8px;height:44px;padding:0 12px}
${look.bare('ui-code-block [data-ui="copy"]')}
ui-code-block [data-ui="copy"]{color:var(--ui-ink)}
ui-code-block [data-ui="copy"]::before{content:"";width:19px;height:19px;${SIGN}}
ui-code-block>pre{margin:0;padding:14px 0 16px;overflow:auto hidden;scrollbar-width:none;counter-reset:line;font:15px/1.65 ui-monospace,"Roboto Mono",Menlo,Consolas,monospace;tab-size:2}
ui-code-block[wrap]>pre{white-space:pre-wrap;overflow-wrap:anywhere}
ui-code-block [data-line]{display:block;min-height:1.65em;padding:0 18px 0 58px;position:relative;width:max-content;min-width:100%;box-sizing:border-box}
ui-code-block[wrap] [data-line]{width:auto}
ui-code-block [data-line]::before{counter-increment:line;content:counter(line);position:absolute;left:0;width:40px;text-align:end;color:${look.quiet};font-size:14px}
ui-code-block [data-mark]{background:color-mix(in srgb,${look.ac} 13%,transparent);box-shadow:inset 3px 0 0 ${look.ac}}
ui-code-block [data-t="note"]{color:${look.quiet};font-style:italic}
ui-code-block [data-t="text"]{color:${look.good}}
ui-code-block [data-t="number"]{color:${look.warn}}
ui-code-block [data-t="word"]{color:${look.ac}}`;

  class SharedCodeBlock extends UI {
    static needs = "pre";
    static observedAttributes = ["language", "marks", "name"];
    get pre() { return this.querySelector(":scope>pre"); }
    build() {
      this.heading = h("span"); this.copy = h("button", "copy", { icon: "copy" }, "Copy"); this.prepend(h("div", "bar", {}, this.heading, this.copy));
      this.copy.addEventListener("click", async () => {
        let ok = true; try { await navigator.clipboard.writeText(this.text); } catch { const a = h("textarea"); a.value = this.text; a.style.cssText = "position:fixed;opacity:0"; doc.body.append(a); a.select(); try { ok = doc.execCommand("copy"); } catch { ok = false; } a.remove(); }
        this.copy.textContent = ok ? "Copied" : "Not copied"; setIcon(this.copy, ok ? "check" : "close"); clearTimeout(this._t); this._t = setTimeout(() => { this.copy.textContent = "Copy"; setIcon(this.copy, "copy"); }, 1600);
        this.tell("copy", { text: this.text, copied: ok });
      });
      new MutationObserver(() => { if (this.pre && !this.pre.querySelector("[data-line]")) this.draw(); }).observe(this, { childList: true, subtree: true });
    }
    get text() { const lines = this.pre.querySelectorAll("[data-line]"); return lines.length ? [...lines].map((l) => l.textContent).join("\n") : this.pre.textContent.replace(/^\n|\s+$/g, ""); }
    set text(text) { this.pre.textContent = text; this.draw(); }
    draw() {
      const text = this.text, marks = new Set((this.marks || "").split(",").flatMap((p) => { const [a, b] = p.split("-").map(Number); return a ? Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i) : []; }));
      this.heading.textContent = this.name || this.language || "Code"; this.pre.tabIndex = 0;
      const WORDS = /^(?:const|let|var|function|return|if|else|for|while|of|in|new|class|extends|import|from|export|default|async|await|try|catch|throw|switch|case|break|continue|true|false|null|undefined|def|elif|lambda|None|True|False|with|as|and|or|not|pass|yield|self|fun|val|when|object|is|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|JOIN|ON|ORDER|BY|GROUP|LIMIT|AND|OR|NOT|echo|cd|sudo|int|float|void|public|private|static|struct|enum|fn|mut|match|use)$/;
      const hash = /^(py|python|sh|bash|shell|ruby|rb|yaml|yml|toml)$/i.test(this.language), RULE = new RegExp(`(${hash ? "#.*" : "\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/|<!--[\\s\\S]*?-->"}${/sql/i.test(this.language) ? "|--.*" : ""})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d[\\d_.]*(?:px|em|rem|s|ms|%)?\\b)|([A-Za-z_$][\\w$]*)`, "g");
      const parts = []; let at = 0; for (const m of text.matchAll(RULE)) { const t = m[1] ? "note" : m[2] ? "text" : m[3] ? "number" : WORDS.test(m[4]) ? "word" : ""; if (m.index > at) parts.push([text.slice(at, m.index), ""]); parts.push([m[0], t]); at = m.index + m[0].length; } parts.push([text.slice(at), ""]);
      const lines = [[]]; for (const [s, t] of parts) s.split("\n").forEach((piece, i) => { if (i) lines.push([]); if (piece) lines.at(-1).push([piece, t]); });
      this.pre.replaceChildren(...lines.map((l, i) => { const el = doc.createElement("span"); el.dataset.line = ""; if (marks.has(i + 1)) el.dataset.mark = ""; el.append(...l.map(([s, t]) => { if (!t) return s; const x = doc.createElement("span"); x.dataset.t = t; x.textContent = s; return x; })); return el; }));
    }
  }
  reflect(SharedCodeBlock, ["language", "marks", "name"], ["wrap"]);
