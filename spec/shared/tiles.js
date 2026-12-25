  // Large choices side by side, each with a picture or an icon. The buttons are the app's own.
  const tilesStyle = `
ui-tiles{display:grid;grid-template-columns:repeat(var(--_cols,2),minmax(0,1fr));gap:10px;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font)}
ui-tiles>[data-ui="label"]{grid-column:1/-1;margin:0 3px -4px;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:600}
ui-tiles>[data-ui="label"]:empty{display:none}
ui-tiles>button{all:unset;position:relative;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;min-width:0;min-height:104px;padding:14px;font-size:calc(var(--ui-text)*1.0625);font-weight:600;line-height:1.25;overflow-wrap:anywhere;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-tiles>button::before{content:"";flex:none;width:28px;height:28px;margin:0 0 auto;${SIGN}}
ui-tiles>button:not([data-icon]){justify-content:center}
ui-tiles>button:not([data-icon])::before{display:none}
ui-tiles>button>small{display:block;margin-top:3px;font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:400;line-height:1.3;opacity:.88}
ui-tiles>button:has(>img){min-height:0;padding:8px 8px 13px;justify-content:flex-start}
ui-tiles>button>img{display:block;box-sizing:border-box;width:100%;aspect-ratio:4/3;margin-bottom:9px;object-fit:cover;border-radius:${look.small}}
ui-tiles>button:has(>img)>:not(img){padding-inline:7px}
ui-tiles>button:has(>img){text-indent:0}
ui-tiles>button:disabled{opacity:.42;pointer-events:none}
${look.key("ui-tiles>button", '[aria-checked="true"]')}
@media (prefers-reduced-motion:reduce){ui-tiles *,ui-tiles *::after{transition:none!important}}`;

  class SharedTiles extends UI {
    static observedAttributes = ["label", "value", "multiple", "columns"];
    get tiles() { return [...this.children].filter((el) => el.localName === "button" && !el.dataset.ui); }
    get values() { return this.value.split(",").map((one) => one.trim()).filter(Boolean); }
    set values(list) { this.value = [...list].join(","); }
    build() {
      this.labelText = this.part("span", "label", { id: `ui-${Math.random().toString(36).slice(2, 9)}` });
      this.prepend(this.labelText);
      this.setAttribute("aria-labelledby", this.labelText.id);
      this.addEventListener("click", (e) => {
        const tile = e.target.closest("button");
        if (tile?.parentElement !== this) return;
        const { value } = tile, on = this.values;
        if (this.multiple) this.values = this.tiles.map((one) => one.value).filter((one) => one === value ? !on.includes(one) : on.includes(one));
        else if (value === this.value) return;
        else this.value = value;
        this.tell("change", { value: this.value, values: this.values });
      });
      this.addEventListener("keydown", (e) => {
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], all = this.tiles.filter((one) => !one.disabled), at = all.indexOf(e.target);
        if (!by || at < 0) return;
        e.preventDefault();
        const next = all[(at + by + all.length) % all.length];
        next.focus();
        if (!this.multiple) next.click();
      });
      new MutationObserver(() => this.draw()).observe(this, { childList: true });
    }
    draw() {
      const on = this.multiple ? this.values : [this.value], tiles = this.tiles, some = tiles.find((one) => on.includes(one.value) && !one.disabled) || tiles.find((one) => !one.disabled);
      this.labelText.textContent = this.label;
      this.setAttribute("role", this.multiple ? "group" : "radiogroup");
      this.style.setProperty("--_cols", Math.min(4, Math.max(1, this.num("columns", 2))));
      for (const tile of tiles) {
        tile.type = "button";
        tile.setAttribute("role", this.multiple ? "checkbox" : "radio");
        tile.setAttribute("aria-checked", on.includes(tile.value));
        tile.tabIndex = this.multiple || tile === some ? 0 : -1;
        setIcon(tile, tile.dataset.icon);
        let note = tile.querySelector(":scope>small");
        if (tile.dataset.note) { if (!note) tile.append(note = doc.createElement("small")); if (note.textContent !== tile.dataset.note) note.textContent = tile.dataset.note; }
      }
    }
  }
  reflect(SharedTiles, ["label", "value", "columns"], ["multiple"]);
