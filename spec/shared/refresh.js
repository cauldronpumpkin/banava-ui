  // Pull a list down to load it again. A ring fills as you pull, and turns until the app says it has loaded.
  const refreshStyle = `
ui-refresh{position:relative;display:block;height:var(--ui-refresh-height,auto);overflow:hidden auto;scrollbar-width:none;color:var(--ui-ink)}
/* Only a box that scrolls keeps the swipe: otherwise the page under it couldn't be scrolled by finger. */
ui-refresh[data-own]{overscroll-behavior:contain}
ui-refresh>[data-ui="pull"]{position:sticky;z-index:3;top:0;display:grid;justify-items:center;height:0;pointer-events:none}
ui-refresh [data-ui="pull"]>span{display:grid;place-items:center;width:46px;height:46px;margin-top:-54px;border-radius:50%;translate:0 var(--_y,0px);opacity:calc(var(--_part,0)*2)}
${look.float('ui-refresh [data-ui="pull"]>span')}
ui-refresh [data-ui="pull"]>span{border-radius:50%}
ui-refresh [data-ui="pull"] svg{width:26px;height:26px;fill:none;stroke:${look.ac};stroke-width:2.8;stroke-linecap:round;stroke-dasharray:var(--_part,0) 2;rotate:calc(var(--_part,0)*260deg)}
ui-refresh>:not([data-ui]){translate:0 var(--_y,0px)}
ui-refresh:not([data-hold])>:not([data-ui]),ui-refresh:not([data-hold]) [data-ui="pull"]>span{transition:translate .42s ${look.ease},opacity .3s}
ui-refresh[busy]{--_part:.72}
ui-refresh[busy] [data-ui="pull"] svg{animation:ui-refresh-turn .9s linear infinite}
@keyframes ui-refresh-turn{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){ui-refresh *{transition:none!important}ui-refresh[busy] [data-ui="pull"] svg{animation-duration:3s}}`;

  class SharedRefresh extends UI {
    static observedAttributes = ["busy", "label"];
    build() {
      this.pull = h("div", "pull", {}, h("span", "", {}, art("", "0 0 24 24", '<circle cx="12" cy="12" r="9" pathLength="1"/>')));
      this.say = h("span", "say", { role: "status" }); this.say.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
      this.pull.append(this.say); this.prepend(this.pull);
      // It scrolls itself when the app gives it a height, by --ui-refresh-height or by a style of its own.
      const own = () => this.flag("data-own", getComputedStyle(this).getPropertyValue("--ui-refresh-height").trim() || [...this.children].some((el) => !el.dataset.ui && el.offsetTop + el.offsetHeight > this.clientHeight + 1));
      new ResizeObserver(own).observe(this); this.addEventListener("touchstart", own, { passive: true });
      let from = null, y = 0;
      const top = () => { for (let n = this; n; n = n.parentElement) if (n.scrollTop > 0) return false; return true; };
      const go = (at) => { if (!from) return false; const d = at - from.y; if (!from.on && (d < 6 || !top())) { if (d < -4) from = null; return false; } from.on = true; y = Math.max(0, (d - 6) * .5); y = y > 74 ? 74 + (y - 74) * .3 : y; this.put(y, true); return true; };
      const end = () => { if (!from) return; const on = from.on; from = null; this.flag("data-hold", false); if (!on) return; if (y >= 64) this.start(); else this.put(0); };
      this.addEventListener("touchstart", (e) => { if (!this.busy && e.touches.length === 1) from = { y: e.touches[0].clientY }; }, { passive: true });
      this.addEventListener("touchmove", (e) => { if (go(e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
      this.addEventListener("touchend", end); this.addEventListener("touchcancel", end);
      this.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !this.busy && !e.button) from = { y: e.clientY }; });
      addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") go(e.clientY); }); addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") end(); });
    }
    put(y, hold) { this.flag("data-hold", hold); this.style.setProperty("--_y", `${y}px`); this.style.setProperty("--_part", clamp(y / 64, 0, 1)); }
    /** As a pull does. Set busy to false when the new things are there. */
    start() { this.busy = true; this.tell("refresh"); }
    draw() {
      if (this.busy) { this.put(64); this.style.removeProperty("--_part"); } else this.put(0);
      this.setAttribute("aria-busy", this.busy); this.say.textContent = this.busy ? this.label || "Loading" : "";
    }
  }
  reflect(SharedRefresh, ["label"], ["busy"]);
