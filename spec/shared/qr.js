  // Draws a QR code from text, always dark on white so that every scanner reads it. Bytes, error level M, up to version 20.
  const qrStyle = `
ui-qr{position:relative;display:inline-grid;justify-items:center;gap:12px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.35 var(--ui-font);text-align:center}
ui-qr>[data-ui="code"]{box-sizing:border-box;width:var(--ui-qr-size,220px);height:var(--ui-qr-size,220px);padding:18px;border-radius:${look.round};background:#fff;box-shadow:0 0 0 1px ${look.line};color:#101211}
ui-qr>[data-ui="code"] svg{display:block;width:100%;height:100%}
ui-qr>[data-ui="note"]{color:${look.quiet}}
ui-qr>[data-ui="note"]:empty{display:none}`;
  class SharedQr extends UI {
    static observedAttributes = ["value", "note", "label"];
    build() { this.code = h("div", "code", { role: "img" }); this.noteText = h("div", "note"); this.append(this.code, this.noteText); }
    draw(name) {
      this.noteText.textContent = this.note;
      this.code.setAttribute("aria-label", this.label || `QR code${this.note ? `: ${this.note}` : ""}`);
      if (name && name !== "value") return;
      const picture = qrPicture(this.value);
      if (picture) this.code.replaceChildren(picture); else { this.code.replaceChildren(); console.error("<ui-qr> can hold 666 bytes at most"); }
      this.tell("ready", { fits: !!picture });
    }
  }
  reflect(SharedQr, ["value", "note", "label"]);
