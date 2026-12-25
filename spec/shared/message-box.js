  // A box to write a message in, that grows with it. The app's own <textarea> holds the text.
  const messageBoxStyle = `
ui-message-box{position:relative;z-index:0;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:end;box-sizing:border-box;padding:6px;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-message-box[fixed]{position:sticky;z-index:20;bottom:calc(var(--safe-bottom,env(safe-area-inset-bottom,0px)) + 8px)}
ui-message-box>[data-ui="box"]{position:absolute;z-index:-1;inset:0}
ui-message-box[fixed]::before{content:"";position:absolute;z-index:-2;inset:-10px calc(var(--ui-gap)*-1) calc((var(--safe-bottom,env(safe-area-inset-bottom,0px)) + 8px)*-1);background:var(--ui-bg)}
ui-message-box>textarea{all:unset;grid-area:1/2;box-sizing:border-box;width:100%;min-width:0;min-height:48px;max-height:172px;padding:13px 6px 11px;color:var(--ui-ink);caret-color:${look.ac};font:400 max(16px,calc(var(--ui-text)*1.0625))/1.4 var(--ui-font);white-space:pre-wrap;overflow-wrap:break-word;overflow:hidden auto;field-sizing:content;scrollbar-width:none}
ui-message-box:not([attach])>textarea{padding-left:13px}
ui-message-box>textarea::placeholder{color:${look.quiet};opacity:1}
ui-message-box>textarea:disabled{opacity:.45}
ui-message-box button{all:unset;position:relative;box-sizing:border-box;display:grid;place-items:center;width:48px;height:48px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-message-box button::before{content:"";width:24px;height:24px;${SIGN}}
ui-message-box>[data-ui="attach"]{grid-area:1/1}
ui-message-box>[data-ui="end"]{grid-area:1/3;display:flex}
${look.bare('ui-message-box [data-ui="attach"]')}
${look.bare('ui-message-box [data-ui="mic"]')}
${look.solid('ui-message-box [data-ui="send"]')}
ui-message-box [data-ui="send"][hidden],ui-message-box [data-ui="mic"][hidden],ui-message-box>[data-ui="attach"][hidden]{display:none}
ui-message-box [data-ui="send"]:disabled{opacity:.42;pointer-events:none}
${look.box('ui-message-box>[data-ui="box"]', 'ui-message-box:focus-within>[data-ui="box"]', "ui-message-box[data-never]>i")}
@media (prefers-reduced-motion:reduce){ui-message-box *,ui-message-box *::after{transition:none!important}}`;

  class SharedMessageBox extends UI {
    static needs = "textarea";
    static observedAttributes = ["label", "attach", "mic", "busy", "disabled"];
    get input() { return this.querySelector(":scope>textarea"); }
    build() {
      this.box = this.part("span", "box", { "aria-hidden": "true" });
      const key = (name, sign, words) => { const el = this.part("button", name, { "aria-label": words }); setIcon(el, sign); return el; };
      this.clip = key("attach", "plus", "Attach");
      this.voice = key("mic", "mic", "Speak");
      this.go = key("send", "send", "Send");
      const end = this.part("span", "end");
      end.append(this.voice, this.go);
      this.prepend(this.box);
      this.append(this.clip, end);
      // The keyboard stays up: the text box keeps the focus while these are tapped.
      for (const el of [this.clip, this.voice, this.go]) el.addEventListener("pointerdown", (e) => { if (doc.activeElement === this.input) e.preventDefault(); });
      this.clip.addEventListener("click", () => this.tell("attach"));
      this.voice.addEventListener("click", () => this.tell("mic"));
      this.go.addEventListener("click", () => { if (this.busy) this.tell("stop"); else this.send(); });
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      input.rows = 1;
      input.addEventListener("input", () => this.draw());
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); if (!this.go.disabled && !this.busy) this.send(); } });
      // A text set by the app's code shows at once.
      const own = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
      Object.defineProperty(input, "value", { configurable: true, get() { return own.get.call(this); }, set: (value) => { own.set.call(input, value); this.draw(); } });
    }
    /** Hands the text over and empties the box. */
    send() {
      const text = this.input.value.trim();
      if (!text) return;
      this.input.value = "";
      this.tell("send", { text });
    }
    focus() { this.input?.focus(); }
    draw() {
      const input = this.input;
      if (!input) return;
      input.placeholder = this.label || "Message";
      input.setAttribute("aria-label", this.label || "Message");
      input.disabled = this.disabled;
      const text = !!input.value.trim(), speak = this.mic && !text && !this.busy;
      this.clip.hidden = !this.attach;
      this.voice.hidden = !speak;
      this.go.hidden = speak;
      this.go.disabled = this.disabled || (!text && !this.busy);
      this.clip.disabled = this.voice.disabled = this.disabled;
      setIcon(this.go, this.busy ? "stop" : "send", 2, true);
      this.go.setAttribute("aria-label", this.busy ? "Stop" : "Send");
      if (!CSS.supports("field-sizing", "content")) { input.style.height = "0"; input.style.height = `${input.scrollHeight}px`; }
    }
  }
  reflect(SharedMessageBox, ["label"], ["attach", "mic", "busy", "disabled", "fixed"]);
