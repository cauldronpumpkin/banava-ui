  // A message that stays on the page until it no longer matters: offline, not saved, something to know.
  const noticeStyle = `
ui-notice{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:start;column-gap:13px;box-sizing:border-box;padding:14px 14px 14px 16px;color:var(--ui-ink);font:400 var(--ui-text)/1.4 var(--ui-font);--_tone:${look.ac}}
ui-notice[tone="good"]{--_tone:${look.good}}
ui-notice[tone="warn"]{--_tone:${look.warn}}
ui-notice[tone="bad"]{--_tone:${look.bad}}
${look.group("ui-notice")}
ui-notice>[data-ui="sign"]{grid-row:1/span 3;width:25px;height:25px;margin-top:-1px;color:var(--_tone);${SIGN}}
ui-notice>[data-ui="text"]{grid-column:2;display:grid;gap:2px;min-width:0;overflow-wrap:anywhere}
ui-notice [data-ui="label"]{font-weight:${look.strong};font-size:calc(var(--ui-text)*1.0625);line-height:1.35}
ui-notice [data-ui="note"]{color:${look.quiet}}
ui-notice [data-ui="note"]:empty,ui-notice [data-ui="label"]:empty{display:none}
ui-notice>[data-ui="shut"]{all:unset;grid-column:3;grid-row:1;position:relative;box-sizing:border-box;display:grid;place-items:center;width:44px;height:44px;margin:-9px -7px -11px -4px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-notice>[data-ui="shut"]::before{content:"";width:20px;height:20px;${SIGN}}
${look.bare('ui-notice>[data-ui="shut"]')}
ui-notice>button:not([data-ui]){all:unset;position:relative;grid-column:2;justify-self:start;box-sizing:border-box;min-height:44px;margin:4px 0 -10px;padding:10px 2px;font-weight:700;text-decoration:underline 2px;text-underline-offset:5px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-notice>button:not([data-ui]):active{opacity:.6}
ui-notice>button:not([data-ui]):focus-visible{${look.focus}}
ui-notice[hidden]{display:none}`;

  class SharedNotice extends UI {
    static observedAttributes = ["label", "note", "tone", "icon", "closable"];
    build() {
      this.sign = this.part("span", "sign", { "aria-hidden": "true" });
      this.text = this.part("div", "text");
      this.labelText = this.part("div", "label");
      this.noteText = this.part("div", "note");
      this.text.append(this.labelText, this.noteText);
      this.shut = this.part("button", "shut", { "aria-label": "Close" });
      setIcon(this.shut, "close");
      this.shut.addEventListener("click", () => this.close("button"));
      this.prepend(this.sign, this.text);
      this.append(this.shut);
      look.arrive(this);
    }
    /** Folds away and is gone from the page. */
    close(why = "app") {
      if (this._gone) return;
      this._gone = true;
      this.tell("close", { why });
      const done = () => { this._gone = false; this.remove(); };
      if (calm.matches || !this.animate) return done();
      const h = this.offsetHeight;
      this.style.overflow = "hidden";
      this.animate([{ height: `${h}px`, opacity: 1 }, { height: `${h}px`, opacity: 0, offset: .45 }, { height: 0, paddingBlock: 0, opacity: 0 }], { duration: 300, easing: "ease-out" }).onfinish = () => { this.style.overflow = ""; done(); };
    }
    draw() {
      this.labelText.textContent = this.label;
      this.noteText.textContent = this.note;
      setIcon(this.sign, this.icon || { good: "check", warn: "warn", bad: "warn" }[this.tone] || "info", 2);
      this.setAttribute("role", this.tone === "bad" ? "alert" : "status");
      this.shut.style.display = this.closable ? "" : "none";
    }
  }
  reflect(SharedNotice, ["label", "note", "tone", "icon"], ["closable"]);
