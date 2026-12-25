  // Suggestions while somebody types. The app's own <input> holds the text; the suggestions come from a <datalist> in it or from code.
  const suggestStyle = `
ui-suggest{position:relative;display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-suggest>[data-ui="label"]{display:block;margin:0 3px 5px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-suggest>[data-ui="label"]:empty{display:none}
ui-suggest>[data-ui="room"]{position:relative;z-index:0;display:flex;flex-wrap:wrap;align-items:center;gap:7px;box-sizing:border-box;min-height:56px;padding:6px 9px;cursor:text}
ui-suggest [data-ui="box"]{position:absolute;z-index:-1;inset:0}
ui-suggest>input{all:unset;position:absolute;z-index:1;left:var(--_x,9px);top:var(--_y,6px);box-sizing:border-box;width:var(--_w,calc(100% - 18px));height:44px;padding:0 8px;color:var(--ui-ink);caret-color:${look.ac};font:${look.plain} max(16px,calc(var(--ui-text)*1.0625))/1.35 var(--ui-font);overflow:hidden;text-overflow:ellipsis}
ui-suggest>input::placeholder{color:${look.quiet};opacity:1}
ui-suggest>input:disabled{opacity:.45}
ui-suggest>input::-webkit-calendar-picker-indicator,ui-suggest>input::-webkit-search-cancel-button{display:none!important}
ui-suggest [data-ui="hold"]{flex:1 1 110px;height:44px}
ui-suggest [data-ui="tag"]{all:unset;position:relative;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;max-width:100%;height:44px;padding:0 9px 0 14px;font-size:max(15px,calc(var(--ui-text)*.9375));font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-suggest [data-ui="tag"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-suggest [data-ui="tag"]::before{content:"";order:1;flex:none;width:17px;height:17px;${SIGN}}
${look.key('ui-suggest [data-ui="tag"]', "[data-never]")}
${look.box('ui-suggest [data-ui="box"]', 'ui-suggest:focus-within [data-ui="box"]', 'ui-suggest[error]:not([error=""]) [data-ui="box"]')}
ui-suggest>[data-ui="help"]{margin:7px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-suggest>[data-ui="help"]:empty{display:none}
ui-suggest[error]:not([error=""])>[data-ui="help"]{color:${look.bad};font-weight:600}
ui-suggest[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;${SIGN}}
ui-suggest>[data-ui="list"]{display:none;position:fixed;z-index:75;inset:auto;margin:0;box-sizing:border-box;padding:6px;overflow:hidden auto;overscroll-behavior:contain;font:500 calc(var(--ui-text)*1.0625)/1.25 var(--ui-font);outline:0}
ui-suggest>[data-ui="list"][data-shown]{display:block}
ui-suggest>[data-ui="list"]::backdrop{background:transparent}
${look.float('ui-suggest>[data-ui="list"]')}
ui-suggest [data-ui="list"]>button{all:unset;position:relative;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:12px;width:100%;min-height:50px;padding:7px 14px;border-radius:${look.small};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-suggest [data-ui="list"]>button>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-suggest [data-ui="list"]>button b{font-weight:800;text-decoration:underline 1.5px;text-underline-offset:3px}
ui-suggest [data-ui="list"]>button>small{font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:400;opacity:.86}
ui-suggest [data-ui="list"]>button[aria-selected="true"],ui-suggest [data-ui="list"]>button:active{background:color-mix(in srgb,currentColor 14%,transparent)}
@media (prefers-reduced-motion:reduce){ui-suggest *,ui-suggest *::after{transition:none!important}}`;

  class SharedSuggest extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error", "multiple", "free"];
    get input() { return this.querySelector(":scope>input"); }
    build() {
      this._values = this._values || [];
      this.labelText = this.part("label", "label");
      this.room = this.part("div", "room");
      this.hold = this.part("span", "hold");
      this.room.append(this.part("span", "box", { "aria-hidden": "true" }), this.hold);
      this.help = this.part("div", "help", { "aria-live": "polite" });
      this.list = this.part("div", "list", { role: "listbox" });
      if (this.list.showPopover) this.list.popover = "manual";
      this.prepend(this.labelText, this.room);
      this.append(this.help, this.list);
      this.room.addEventListener("click", (e) => {
        const tag = e.target.closest('[data-ui="tag"]');
        if (!tag) return this.input.focus();
        this.values = this._values.filter((value) => value !== tag.dataset.value);
        this.tell("change", { values: this.values });
      });
      // The keyboard stays up while a suggestion is tapped.
      this.list.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); });
      this.list.addEventListener("click", (e) => { const item = e.target.closest("button"); if (item) this.pick(item._option); });
      // With several, the text is only a search: its own change says nothing.
      this.addEventListener("change", (e) => { if (this.multiple && e.target === this.input) e.stopImmediatePropagation(); });
      const follow = () => { if (this.shown) this.place(); };
      addEventListener("scroll", follow, { capture: true, passive: true });
      addEventListener("resize", follow);
      globalThis.visualViewport?.addEventListener("resize", follow);
      doc.addEventListener("pointerdown", (e) => { if (this.shown && !this.contains(e.target)) this.hide(); }, true);
      if (globalThis.ResizeObserver) new ResizeObserver(() => this.fit()).observe(this.room);
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const input = this.input;
      if (!input || input === this._wired) return;
      this._wired = input;
      const words = this.querySelector(":scope>datalist");
      if (words && input.getAttribute("list") === words.id) input.removeAttribute("list"); // Or the browser shows a list of its own.
      input.autocomplete = "off";
      input.id ||= `ui-${Math.random().toString(36).slice(2, 9)}`;
      this.labelText.htmlFor = input.id;
      input.setAttribute("role", "combobox");
      input.setAttribute("aria-autocomplete", "list");
      input.addEventListener("input", () => this.look());
      input.addEventListener("focus", () => this.look());
      input.addEventListener("click", () => { if (!this.shown) this.look(); });
      input.addEventListener("blur", () => setTimeout(() => { if (!this.contains(doc.activeElement)) this.hide(); }, 120));
      input.addEventListener("keydown", (e) => {
        const all = [...this.list.children], at = all.findIndex((el) => el.getAttribute("aria-selected") === "true"), by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (by && all.length) {
          e.preventDefault();
          if (!this.shown) return this.look();
          const next = all[(at + by + all.length) % all.length];
          all.forEach((el) => el.setAttribute("aria-selected", el === next));
          next.scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter" && this.shown && all.length) {
          e.preventDefault();
          this.pick((all[at] || all[0])._option);
        } else if (e.key === "Enter" && this.multiple && this.free && input.value.trim()) {
          e.preventDefault();
          this.pick({ value: input.value.trim(), label: input.value.trim() });
        } else if (e.key === "Escape" && this.shown) { e.stopPropagation(); this.hide(); }
        else if (e.key === "Backspace" && !input.value && this._values.length) { this.values = this._values.slice(0, -1); this.tell("change", { values: this.values }); }
      });
    }
    /** The suggestions: texts, or { value, label, note }. Without any set by code, the <option>s of the datalist. */
    get options() { return this._options || [...this.querySelectorAll(":scope>datalist>option")].map((one) => ({ value: one.value, label: one.label || one.value, note: one.dataset.note || "" })); }
    set options(list) {
      this._options = [...(list || [])].map((one) => typeof one === "object" ? { ...one, value: String(one.value ?? one.label), label: String(one.label ?? one.value) } : { value: String(one), label: String(one) });
      if (this._ready) { this.draw(); if (doc.activeElement === this.input) this.look(); }
    }
    get values() { return [...(this._values || [])]; }
    set values(list) { this._values = [...new Set([...(list || [])].map(String))]; if (this._ready) this.draw(); }
    static plain(text) { return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(); }
    /** What fits the text so far: first what begins with it, then what has it at the start of a word, then anywhere. */
    look() {
      const typed = this.input.value.trim(), plain = SharedSuggest.plain(typed), taken = new Set(this.multiple ? this._values : []), exact = this.options.some((one) => one.label === typed && !this.multiple);
      const found = this.options.filter((one) => !taken.has(one.value)).map((one) => { const text = SharedSuggest.plain(one.label), at = text.indexOf(plain); return { one, at, rank: at === 0 ? 0 : at > 0 && /[\s\-(]/.test(text[at - 1]) ? 1 : 2 }; }).filter(({ at }) => at >= 0);
      if (typed) found.sort((a, b) => a.rank - b.rank);
      const items = (exact ? [] : found.slice(0, 40)).map(({ one, at }) => this.item(one, at, typed.length));
      if (this.multiple && this.free && typed && !taken.has(typed) && !found.some(({ one }) => SharedSuggest.plain(one.label) === plain)) { const own = this.item({ value: typed, label: typed }, -1, 0); own.firstElementChild.textContent = `Add "${typed}"`; items.push(own); }
      this.list.replaceChildren(...items);
      if (items.length && doc.activeElement === this.input) this.show(); else this.hide();
    }
    item(option, at, long) {
      const el = this.part("button", "option", { role: "option", tabindex: "-1", "aria-selected": "false" }), text = doc.createElement("span");
      el._option = option;
      el.value = option.value;
      if (at >= 0 && long) { const on = doc.createElement("b"); on.textContent = option.label.slice(at, at + long); text.append(option.label.slice(0, at), on, option.label.slice(at + long)); } else text.textContent = option.label;
      el.append(text);
      if (option.note) { const note = doc.createElement("small"); note.textContent = option.note; el.append(note); }
      return el;
    }
    get shown() { return this.list.hasAttribute("data-shown"); }
    show() {
      const fresh = !this.shown;
      this.list.toggleAttribute("data-shown", true);
      try { if (!this.list.matches(":popover-open")) this.list.showPopover?.(); } catch { /* already in front */ }
      this.input.setAttribute("aria-expanded", true);
      this.place();
      if (fresh) look.arrive(this.list, 240);
    }
    hide() {
      if (!this.shown) return;
      try { this.list.hidePopover?.(); } catch { /* already hidden */ }
      this.list.toggleAttribute("data-shown", false);
      this.input?.setAttribute("aria-expanded", false);
    }
    /** Under the box, or over it when the keyboard leaves more room there. */
    place() {
      const at = this.room.getBoundingClientRect(), view = globalThis.visualViewport, top = bar("top") + 10, end = (view ? view.offsetTop + view.height : innerHeight) - Math.max(10, bar("bottom") + 8);
      const under = end - at.bottom - 6, above = at.top - 6 - top, up = under < 160 && above > under, high = Math.min(320, Math.max(110, up ? above : under));
      Object.assign(this.list.style, { left: `${at.left}px`, width: `${at.width}px`, maxHeight: `${high}px`, top: up ? "auto" : `${at.bottom + 6}px`, bottom: up ? `${innerHeight - at.top + 6}px` : "auto" });
    }
    pick(option) {
      const input = this.input;
      if (this.multiple) {
        this.values = [...this._values, option.value];
        input.value = "";
        this.look();
        this.tell("change", { values: this.values });
      } else {
        input.value = option.label;
        this.hide();
        for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
        this.hide();
        this.tell("pick", { value: option.value, option });
      }
    }
    /** The input lies over the free end of the row of tags. */
    fit() {
      const at = this.hold, box = this.room;
      this.style.setProperty("--_x", `${box.offsetLeft + at.offsetLeft}px`);
      this.style.setProperty("--_y", `${box.offsetTop + at.offsetTop}px`);
      this.style.setProperty("--_w", `${at.offsetWidth}px`);
    }
    draw() {
      const input = this.input;
      if (!input) return;
      this.labelText.textContent = this.label;
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn");
      input.setAttribute("aria-invalid", !!this.error);
      for (const tag of [...this.room.querySelectorAll('[data-ui="tag"]')]) if (!this.multiple || !this._values.includes(tag.dataset.value)) tag.remove();
      if (this.multiple) for (const value of this._values) {
        if ([...this.room.children].some((el) => el.dataset.value === value)) continue;
        const tag = this.part("button", "tag"), text = doc.createElement("span");
        text.textContent = this.options.find((one) => one.value === value)?.label || value;
        tag.dataset.value = value;
        tag.setAttribute("aria-label", `Remove ${text.textContent}`);
        setIcon(tag, "close");
        tag.append(text);
        this.hold.before(tag);
      }
      this.fit();
    }
  }
  reflect(SharedSuggest, ["label", "hint", "error"], ["multiple", "free"]);
