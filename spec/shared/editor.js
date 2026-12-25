  // Writing with bold, headings and lists. The app's own <div contenteditable> holds the text.
  const editorStyle = `
ui-editor{position:relative;z-index:0;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.5 var(--ui-font)}
ui-editor>[data-ui="label"]{display:block;margin:0 3px 5px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600;line-height:1.35}
ui-editor>[data-ui="label"]:empty{display:none}
ui-editor>[data-ui="tools"]{position:sticky;z-index:2;top:calc(var(--safe-top,env(safe-area-inset-top,0px)) + 4px);display:flex;gap:4px;margin-bottom:8px;padding:5px;overflow:auto hidden;scrollbar-width:none;background:var(--ui-bg)}
ui-editor>[data-ui="tools"]::-webkit-scrollbar{display:none}
ui-editor [data-ui="tool"]{all:unset;position:relative;box-sizing:border-box;flex:1 0 44px;display:grid;place-items:center;height:46px;max-width:76px;font:700 20px/1 var(--ui-font);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-editor [data-ui="tool"][data-icon]::before{content:"";width:23px;height:23px;${SIGN}}
ui-editor [data-ui="tool"][data-do="italic"]{font-style:italic;font-weight:600}
ui-editor [data-ui="tool"][data-do="italic"]>span{padding-right:2px}
${look.key('ui-editor [data-ui="tool"]', '[aria-pressed="true"]')}
ui-editor>[contenteditable]{position:relative;z-index:1;display:block;box-sizing:border-box;min-height:calc(var(--_lines,5)*1.5em + 33px);margin:0;padding:15px 16px 18px;outline:0;caret-color:${look.ac};font:${look.plain} max(16px,calc(var(--ui-text)*1.0625))/1.5 var(--ui-font);overflow-wrap:anywhere;white-space:pre-wrap;-webkit-user-select:text;user-select:text}
ui-editor>[contenteditable][data-empty]::before{content:attr(data-_hint);position:absolute;color:${look.quiet};pointer-events:none}
ui-editor>[contenteditable]>*{margin:0 0 .55em}
ui-editor>[contenteditable]>:last-child{margin-bottom:0}
ui-editor>[contenteditable] h3{${look.title(22)};margin-top:.3em}
ui-editor>[contenteditable] :is(ul,ol){padding:0 0 0 26px;list-style:none}
ui-editor>[contenteditable] li{position:relative;margin:.22em 0;min-height:1.5em}
ui-editor>[contenteditable] ul>li::before{content:"";position:absolute;left:-19px;top:.62em;width:7px;height:7px;border-radius:50%;background:${look.ac}}
ui-editor>[contenteditable] ul[data-check]{padding-left:36px}
ui-editor>[contenteditable] ul[data-check]>li{min-height:34px;padding-top:4px;margin:2px 0}
ui-editor>[contenteditable] ul[data-check]>li::before{left:-36px;top:4px;box-sizing:border-box;width:25px;height:25px;border:2px solid ${look.mid};border-radius:${look.small};background:none;cursor:pointer}
ui-editor>[contenteditable] ul[data-check]>li[data-done]::before{border-color:${look.pick};background:${look.pick}}
ui-editor>[contenteditable] ul[data-check]>li[data-done]::after{content:"";position:absolute;left:-29px;top:9px;width:11px;height:7px;border:solid ${look.onPick};border-width:0 0 2.5px 2.5px;rotate:-45deg;pointer-events:none}
ui-editor>[contenteditable] ul[data-check]>li[data-done]{color:${look.quiet};text-decoration:line-through 1.5px}
ui-editor>[data-ui="box"]{position:absolute;z-index:0;inset:var(--_top,0) 0 var(--_low,0);pointer-events:none}
${look.box('ui-editor>[data-ui="box"]', 'ui-editor:has(>[contenteditable]:focus)>[data-ui="box"]', "ui-editor[data-never]>i")}
ui-editor>[data-ui="help"]{margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));line-height:1.35}
ui-editor>[data-ui="help"]:empty{display:none}`;

  class SharedEditor extends UI {
    static needs = "[contenteditable]";
    static observedAttributes = ["label", "hint", "placeholder", "tools", "lines"];
    get area() { return this.querySelector(":scope>[contenteditable]"); }
    build() {
      this.name = this.part("span", "label");
      this.bar = this.part("div", "tools", { role: "toolbar" });
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      this.help = this.part("div", "help");
      this.prepend(this.name, this.bar);
      this.append(this.box, this.help);
      // A press on a tool must not take the caret away.
      this.bar.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); });
      this.bar.addEventListener("mousedown", (e) => e.preventDefault());
      this.bar.addEventListener("click", (e) => { const tool = e.target.closest("button"); if (tool) this.do(tool.dataset.do); });
      doc.addEventListener("selectionchange", () => { if (this.isConnected && this.area?.contains(getSelection().anchorNode)) { this._range = getSelection().getRangeAt(0).cloneRange(); this.state(); } });
      if (globalThis.ResizeObserver) this.sizes = new ResizeObserver(() => this.fit());
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const area = this.area;
      if (!area || area === this._wired) return;
      this._wired = area;
      this.sizes?.disconnect();
      this.sizes?.observe(area);
      area.setAttribute("role", "textbox");
      area.setAttribute("aria-multiline", "true");
      doc.execCommand?.("defaultParagraphSeparator", false, "p");
      area.addEventListener("input", () => { this.tidy(); this.state(); });
      // Only the words come along from elsewhere, not their looks.
      area.addEventListener("paste", (e) => { e.preventDefault(); doc.execCommand("insertText", false, e.clipboardData?.getData("text/plain") || ""); });
      area.addEventListener("drop", (e) => e.preventDefault());
      area.addEventListener("click", (e) => {
        const li = e.target.closest?.("ul[data-check]>li");
        if (!li || e.clientX > li.getBoundingClientRect().left - 2) return;
        li.toggleAttribute("data-done");
        this.said();
      });
      area.addEventListener("keydown", (e) => {
        // Enter in a heading goes on with normal text.
        if (e.key === "Enter" && !e.shiftKey && this.block("h3") && this.atEnd()) { e.preventDefault(); doc.execCommand("insertParagraph"); doc.execCommand("formatBlock", false, "p"); }
      });
      this.tidy();
    }
    said() { this.area.dispatchEvent(new Event("input", { bubbles: true })); }
    block(tag) { const at = getSelection().anchorNode, el = at?.nodeType === 1 ? at : at?.parentElement, found = el?.closest?.(tag); return this.area.contains(found) && found !== this.area ? found : null; }
    atEnd() { const now = getSelection().getRangeAt(0), rest = now.cloneRange(), h = this.block("h3"); rest.selectNodeContents(h); rest.setStart(now.endContainer, now.endOffset); return !rest.toString(); }
    /** What a tool does, also for buttons of the app: bold, italic, heading, list, check, undo. */
    do(what) {
      const area = this.area;
      if (!area?.isContentEditable) return;
      if (doc.activeElement !== area) {
        area.focus({ preventScroll: true });
        const at = getSelection();
        if (this._range && area.contains(this._range.startContainer)) { at.removeAllRanges(); at.addRange(this._range); } else { at.selectAllChildren(area); at.collapseToEnd(); }
      }
      if (what === "heading") doc.execCommand("formatBlock", false, this.block("h3") ? "p" : "h3");
      else if (what === "list" || what === "check") {
        const list = this.block("ul"), check = !!list?.hasAttribute("data-check");
        if (list && check !== (what === "check")) list.toggleAttribute("data-check", !check);
        else {
          if (!list && this.block("h3")) doc.execCommand("formatBlock", false, "p");
          doc.execCommand("insertUnorderedList");
          const made = this.block("ul");
          if (made) {
            made.toggleAttribute("data-check", what === "check");
            // Chrome leaves the list inside the paragraph it was made from.
            const p = made.parentElement;
            if (p !== area && p.matches("p,div") && p.childNodes.length === 1) { const now = getSelection().getRangeAt(0), keep = [now.startContainer, now.startOffset, now.endContainer, now.endOffset]; p.replaceWith(made); getSelection().setBaseAndExtent(...keep); }
          }
        }
        if (!this.block("ul")) this.area.querySelectorAll("p li,p p").forEach((el) => el.replaceWith(...el.childNodes));
      } else doc.execCommand(what);
      this.said();
    }
    /** Keeps the text in paragraphs, headings and lists. */
    tidy() {
      const area = this.area;
      area.querySelectorAll("li[data-done]").forEach((li) => { if (!li.parentElement.matches("[data-check]")) li.removeAttribute("data-done"); });
      // A new line under a done thing isn't done.
      const li = this._ready && doc.activeElement === area && this.block("li");
      if (li && !li.textContent && li.previousElementSibling) li.removeAttribute("data-done");
      area.toggleAttribute("data-empty", !area.textContent.trim() && !area.querySelector("li,h3"));
    }
    state() {
      const on = (what) => { try { return doc.queryCommandState(what); } catch { return false; } }, list = this.block("ul"), title = !!this.block("h3");
      const now = { bold: !title && on("bold"), italic: on("italic"), heading: title, list: !!list && !list.hasAttribute("data-check"), check: !!list?.hasAttribute("data-check") };
      for (const tool of this.bar.children) if (tool.dataset.do in now) tool.setAttribute("aria-pressed", now[tool.dataset.do]);
    }
    /** Copies only what the tools can make, so the text is safe to save and to show again. */
    static clean(from, to) {
      const kinds = { B: "strong", STRONG: "strong", I: "em", EM: "em", H1: "h3", H2: "h3", H3: "h3", H4: "h3", UL: "ul", OL: "ul", LI: "li", P: "p", DIV: "p", BR: "br" };
      for (const node of from.childNodes) {
        if (node.nodeType === 3) { to.append(node.data); continue; }
        if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG)$/i.test(node.nodeName)) continue;
        const heavy = node.nodeName === "SPAN" && +node.style?.fontWeight >= 600, slanted = node.nodeName === "SPAN" && node.style?.fontStyle === "italic", kind = heavy ? "strong" : slanted ? "em" : kinds[node.nodeName];
        const out = kind ? doc.createElement(kind) : to;
        if (kind === "ul" && node.hasAttribute("data-check")) out.setAttribute("data-check", "");
        if (kind === "li" && node.hasAttribute("data-done")) out.setAttribute("data-done", "");
        SharedEditor.clean(node, out);
        if (kind) to.append(out);
      }
      return to;
    }
    /** The text as plain HTML: p, h3, ul, li, strong, em. */
    get value() { return !this.area || this.area.hasAttribute("data-empty") ? "" : SharedEditor.clean(this.area, doc.createElement("div")).innerHTML; }
    set value(html) {
      if (!this._ready) { this.setAttribute("data-_value", html); return; }
      const page = new DOMParser().parseFromString(String(html ?? ""), "text/html");
      this.area.replaceChildren(...SharedEditor.clean(page.body, doc.createElement("div")).childNodes);
      this._range = null;
      this.tidy();
    }
    /** Only the words, for a preview or a search. */
    get text() { return this.area?.innerText.trim() || ""; }
    fit() {
      const area = this.area;
      if (!area) return;
      this.style.setProperty("--_top", `${area.offsetTop}px`);
      this.style.setProperty("--_low", `${this.offsetHeight - area.offsetTop - area.offsetHeight}px`);
    }
    draw(name) {
      const area = this.area;
      if (!area) return;
      if (this.hasAttribute("data-_value")) { const html = this.getAttribute("data-_value"); this.removeAttribute("data-_value"); this.value = html; }
      this.name.textContent = this.label;
      this.help.textContent = this.hint;
      this.style.setProperty("--_lines", Math.max(1, this.num("lines", 5)));
      area.setAttribute("aria-label", this.label || "Text");
      area.setAttribute("data-_hint", this.placeholder);
      this.bar.setAttribute("aria-label", "Style of the text");
      const all = { bold: ["Bold", "B"], italic: ["Italic", "I"], heading: ["Heading", "H"], list: ["List", "", "list"], check: ["Checklist", "", "check"], undo: ["Undo", "", "undo"] }, wanted = (this.tools || Object.keys(all).join(" ")).split(/\s+/).filter((one) => all[one]);
      if (name === "tools" || !this.bar.childElementCount) this.bar.replaceChildren(...wanted.map((one) => {
        const [label, letter, sign] = all[one], tool = this.part("button", "tool", { "aria-label": label, "data-do": one });
        if (sign) { tool.dataset.icon = sign; setIcon(tool, sign, 2); } else { const text = doc.createElement("span"); text.textContent = letter; tool.append(text); }
        if (one !== "undo") tool.setAttribute("aria-pressed", "false");
        return tool;
      }));
      this.tidy();
      this.fit();
    }
  }
  reflect(SharedEditor, ["label", "hint", "placeholder", "tools", "lines"]);
