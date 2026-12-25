  // reveal: an eye that shows a password. format: phone numbers in groups, money with its separators, as somebody types.
  const revealStyle = `
ui-field>button[data-ui="reveal"]{appearance:none;border:0;padding:0;background:none;color:inherit;position:relative;box-sizing:border-box;display:grid;place-items:center;width:46px;height:44px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-field>[data-ui="reveal"]::before{content:"";width:24px;height:24px;${SIGN}}
ui-field>[data-ui="reveal"][aria-pressed="true"]::after{content:"";position:absolute;left:calc(50% - 14px);top:calc(50% - 1px);width:28px;height:2px;rotate:-45deg;background:currentColor;box-shadow:0 2px 0 ${look.well}}
${look.bare('ui-field>button[data-ui="reveal"]')}`;
  const drawReveal = (el) => {
    const input = el.input;
    if (!el.reveal || !input) { el._eye?.remove(); return; }
    if (!el._eye) {
      const eye = el._eye = el.part("button", "reveal", { "data-end": "", "aria-label": "Show password", "aria-pressed": "false" });
      setIcon(eye, "eye", 1.9);
      eye.addEventListener("pointerdown", (e) => e.preventDefault()); // The keyboard stays.
      eye.addEventListener("click", () => {
        const input = el.input, show = input.type === "password", at = input.selectionStart;
        input.type = show ? "text" : "password";
        eye.setAttribute("aria-pressed", show);
        if (doc.activeElement === input) input.setSelectionRange(at, at);
      });
    }
    if (el._eye.parentNode !== el) el.append(el._eye);
  };
  const signs = () => { const parts = new Intl.NumberFormat().formatToParts(-12345.6), get = (type, or) => parts.find((one) => one.type === type)?.value || or; return { group: get("group", ","), point: get("decimal", ".") }; };
  const TWO = /^(2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58])/;
  const formats = {
    phone(text) {
      const plus = text.trim().startsWith("+"), all = text.replace(/\D/g, "").slice(0, 15);
      if (!plus) return /-(US|CA)$/.test(navigator.language) && all.length <= 10 ? all.length < 4 ? all : all.length < 7 ? `(${all.slice(0, 3)}) ${all.slice(3)}` : `(${all.slice(0, 3)}) ${all.slice(3, 6)}-${all.slice(6)}` : all.replace(/(\d{3})(?=\d)/g, "$1 ");
      const code = /^[17]/.test(all) ? 1 : TWO.test(all) ? 2 : 3;
      return `+${all.slice(0, code)}${all.length > code ? ` ${all.slice(code).replace(/(\d{3})(?=\d)/g, "$1 ")}` : ""}`;
    },
    money(text) {
      const { group, point } = signs(), minus = /^\s*-/.test(text) ? "-" : "", at = text.indexOf(point), whole = (at < 0 ? text : text.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15), part = at < 0 ? "" : point + text.slice(at + 1).replace(/\D/g, "").slice(0, 2);
      return minus + (whole || (part ? "0" : "")).replace(/\B(?=(\d{3})+$)/g, group) + part;
    },
  };
  /** The number in a text as formatted above, or NaN. */
  const numberIn = (text) => { const { point } = signs(), clean = text.replace(new RegExp(`[^\\d\\-\\${point}]`, "g"), "").replace(point, "."); return /\d/.test(clean) ? parseFloat(clean) : NaN; };
  /** Writes the field's text anew and leaves the caret where it was among the digits. */
  const reformat = (el, real) => {
    const input = el.input, make = formats[el.format];
    if (!make || !input || input.localName !== "input") return;
    if (!input.inputMode) input.inputMode = el.format === "phone" ? "tel" : "decimal";
    const was = real ?? input.value, now = make(was);
    if (now === input.value) return;
    const caret = input.selectionStart ?? was.length, before = was.slice(0, caret).replace(/[^\d+\-.,]/g, "").replace(new RegExp(`\\${signs().group}`, "g"), "").length;
    input.value = now;
    if (doc.activeElement !== input) return;
    let at = 0, seen = 0;
    const own = el.format === "money" ? signs().group : " ()-";
    while (at < now.length && seen < before) { if (!own.includes(now[at])) seen++; at++; }
    try { input.setSelectionRange(at, at); } catch { /* not a kind with a caret */ }
  };
  /** A text or number set by code, as the format shows it. A number is written as code writes it: 1234.5 */
  const formatted = (format, value) => { const text = String(value ?? ""); return format === "money" && /^-?\d+(\.\d+)?$/.test(text) ? formats.money(text.replace(".", signs().point)) : format === "phone" ? formats.phone(text) : text; };
