  // Tiles for pictures or files somebody adds. The app's own <input type="file"> lies over the last tile and opens the phone's picker.
  const photoPickerStyle = `
ui-photo-picker{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font)}
ui-photo-picker>[data-ui="label"]{grid-column:1/-1;margin:0 3px -4px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-photo-picker>[data-ui="label"]:empty,ui-photo-picker>[data-ui="help"]:empty{display:none}
ui-photo-picker>[data-ui="help"]{grid-column:1/-1;order:9;margin:-3px 3px 0;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}
ui-photo-picker[error]:not([error=""])>[data-ui="help"]{color:${look.bad};font-weight:600}
ui-photo-picker[error]:not([error=""])>[data-ui="help"]::before{content:"";display:inline-block;width:1.25em;height:1.25em;margin-right:6px;vertical-align:-.27em;${SIGN}}
ui-photo-picker>[data-ui="item"],ui-photo-picker>[data-ui="add"]{position:relative;box-sizing:border-box;min-width:0;aspect-ratio:1}
ui-photo-picker [data-ui="face"]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:7px;box-sizing:border-box;padding:10px;overflow:hidden;border-radius:${look.round};background:${look.slot};text-align:center;font-size:14px;line-height:1.2}
ui-photo-picker [data-ui="face"] img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
ui-photo-picker [data-ui="face"]>i{width:28px;height:28px;${SIGN}}
ui-photo-picker [data-ui="face"]>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
ui-photo-picker [data-ui="way"]{position:absolute;z-index:1;left:10px;right:10px;bottom:10px;height:8px;border-radius:4px;overflow:hidden;background:var(--ui-bg);box-shadow:0 0 0 2px var(--ui-bg)}
ui-photo-picker [data-ui="way"]::before{content:"";display:block;width:calc(var(--_part)*100%);height:100%;background:${look.ac};transition:width .3s ${look.ease}}
ui-photo-picker [data-ui="remove"]{all:unset;position:absolute;z-index:2;top:-6px;right:-6px;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photo-picker [data-ui="remove"]::before{content:"";position:absolute;inset:7px;border-radius:${look.small === "9px" ? "9px" : "50%"};background:var(--ui-ink);box-shadow:0 0 0 2.5px var(--ui-bg)}
ui-photo-picker [data-ui="remove"]::after{content:"";position:relative;width:18px;height:18px;background:var(--ui-bg);-webkit-mask:var(--_icon) center/contain no-repeat;mask:var(--_icon) center/contain no-repeat}
ui-photo-picker [data-ui="remove"]:active::before{inset:9px}
ui-photo-picker [data-ui="remove"]:focus-visible{outline:0}
ui-photo-picker [data-ui="remove"]:focus-visible::before{outline:3px solid ${look.ac};outline-offset:3px}
ui-photo-picker>[data-ui="add"]{display:grid;align-content:center;justify-items:center;gap:7px;padding:8px;pointer-events:none;text-align:center;font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-photo-picker>[data-ui="add"]::before{content:"";width:28px;height:28px;${SIGN}}
${look.key('ui-photo-picker>[data-ui="add"]', "[data-never]")}
ui-photo-picker>input[type="file"]{all:unset;position:relative;z-index:3;box-sizing:border-box;width:100%;min-width:0;aspect-ratio:1;opacity:0;cursor:pointer;font-size:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photo-picker>input[type="file"]::file-selector-button{display:none}
ui-photo-picker>input[type="file"],ui-photo-picker>[data-ui="add"]{grid-area:var(--_row)/var(--_col)}
ui-photo-picker:has(>input:active)>[data-ui="add"]{opacity:.7}
ui-photo-picker:has(>input:focus-visible)>[data-ui="add"]{${look.focus}}
ui-photo-picker[data-full]>input,ui-photo-picker[data-full]>[data-ui="add"]{display:none}
@media (prefers-reduced-motion:reduce){ui-photo-picker *,ui-photo-picker *::before{transition:none!important}}`;

  class SharedPhotoPicker extends UI {
    static needs = "input";
    static observedAttributes = ["label", "hint", "error", "max", "text"];
    get input() { return this.querySelector(":scope>input"); }
    build() {
      this.items = [];
      this.labelText = this.part("span", "label");
      this.tile = this.part("span", "add", { "aria-hidden": "true" });
      this.help = this.part("div", "help", { "aria-live": "polite" });
      setIcon(this.tile, "plus");
      this.prepend(this.labelText);
      this.append(this.tile, this.help);
      // First of all listeners, so the app finds the new files in picker.files whichever way it listens.
      this.addEventListener("change", (e) => { if (e.target === this.input) this.take([...this.input.files]); }, true);
      this.addEventListener("click", (e) => {
        const cross = e.target.closest?.('[data-ui="remove"]');
        if (!cross) return;
        const at = this.items.findIndex((item) => item.el.contains(cross));
        if (at < 0) return;
        const { file, src, name } = this.items[at];
        this.drop(at);
        this.tell("remove", { index: at, file, src, name });
      });
    }
    mended() { this.lay(); }
    /** Every file in the tiles, oldest first. */
    get files() { return this.items.map((item) => item.file).filter(Boolean); }
    take(files) {
      if (!this.input.multiple) while (this.items.length) this.drop(0);
      for (const file of files) if (!this.max || this.items.length < +this.max) this.add({ file });
    }
    /** Shows a picture the app has already: a src, or { src, name }. Returns its number. */
    add(what) {
      const item = typeof what === "string" ? { src: what } : { ...what }, { file } = item;
      item.name ||= file?.name || "";
      if (file && !item.src && file.type.startsWith("image/")) item.src = item.own = URL.createObjectURL(file);
      const el = item.el = this.part("span", "item"), face = this.part("span", "face"), cross = this.part("button", "remove", { "aria-label": `Remove ${item.name || "picture"}` });
      setIcon(cross, "close", 2.4);
      const plain = () => { const sign = doc.createElement("i"), name = doc.createElement("span"); setIcon(sign, "file"); name.textContent = item.name || "File"; face.replaceChildren(sign, name); };
      if (item.src) { const img = doc.createElement("img"); img.alt = item.name; img.onerror = plain; img.src = item.src; face.append(img); } else plain();
      el.append(face, cross);
      this.items.push(item);
      this.lay();
      look.arrive(el);
      return this.items.length - 1;
    }
    drop(at) {
      const [item] = this.items.splice(at, 1);
      if (!item) return;
      item.el.remove();
      if (item.own) setTimeout(() => URL.revokeObjectURL(item.own), 1000);
      this.lay();
    }
    clear() { while (this.items.length) this.drop(0); }
    /** How far one is on its way, 0 to 1; 1 takes the bar away. which: its number, or its File. */
    progress(which, part) {
      const item = typeof which === "number" ? this.items[which] : this.items.find((one) => one.file === which);
      if (!item) return;
      let way = item.el.querySelector('[data-ui="way"]');
      if (part >= 1) return void way?.remove();
      if (!way) item.el.append(way = this.part("span", "way", { role: "progressbar" }));
      way.style.setProperty("--_part", Math.max(0, part));
      way.setAttribute("aria-valuenow", Math.round(part * 100));
    }
    lay() {
      const n = this.items.length, from = this.label ? 2 : 1;
      this.items.forEach(({ el }, i) => { const next = this.items[i + 1]?.el || this.tile; if (!el.isConnected || !(el.compareDocumentPosition(next) & 4)) this.tile.before(el); });
      this.style.setProperty("--_row", from + Math.floor(n / 3));
      this.style.setProperty("--_col", n % 3 + 1);
      this.toggleAttribute("data-full", !!+this.max && n >= +this.max && (this.input?.multiple ?? true));
      // The input holds what the tiles show, as a form expects.
      try { const all = new DataTransfer(); this.files.forEach((file) => all.items.add(file)); if (this.input) this.input.files = all.files; } catch { /* the tiles still have them */ }
    }
    draw() {
      const input = this.input;
      if (!input) return;
      this.labelText.textContent = this.label;
      const image = /image/.test(input.accept);
      this.tile.textContent = this.text || (image ? "Add photo" : "Add file");
      input.setAttribute("aria-label", this.label || this.tile.textContent);
      this.help.textContent = this.error || this.hint;
      setIcon(this.help, this.error && "warn");
      input.setAttribute("aria-invalid", !!this.error);
      this.lay();
    }
  }
  reflect(SharedPhotoPicker, ["label", "hint", "error", "max", "text"]);
