  // Where somebody is in a form with several pages. The buttons are the app's own.
  const stepsStyle = `
ui-steps{position:relative;display:flex;counter-reset:ui-step;color:var(--ui-ink);font:400 max(14px,calc(var(--ui-text)*.9375))/1.25 var(--ui-font)}
ui-steps>button{all:unset;position:relative;flex:1 1 0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0;padding:2px 3px 4px;counter-increment:ui-step;color:${look.quiet};text-align:center;overflow-wrap:anywhere;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-steps>button::before{content:counter(ui-step);position:relative;z-index:1;flex:none;display:grid;place-items:center;box-sizing:border-box;width:36px;height:36px;border-radius:50%;box-shadow:inset 0 0 0 2px ${look.mid};background:${look.page};color:var(--ui-ink);font-size:16px;font-weight:650;font-variant-numeric:tabular-nums;transition:background .24s,color .24s}
ui-steps>button:not(:last-of-type)::after{content:"";position:absolute;z-index:0;left:calc(50% + 23px);right:calc(-50% + 23px);top:19px;height:2.5px;background:${look.mid};transition:background .24s}
ui-steps>button[data-done]{color:var(--ui-ink);cursor:pointer}
ui-steps>button[data-done]::before{content:"";background:${look.ac};box-shadow:none;-webkit-mask:var(--_icon) center/20px no-repeat,linear-gradient(#000 0 0);mask:var(--_icon) center/20px no-repeat,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
ui-steps>button[data-done]:not(:last-of-type)::after{background:${look.ac}}
ui-steps>button[aria-current="step"]{color:var(--ui-ink);font-weight:${look.strong}}
ui-steps>button[aria-current="step"]::before{background:${look.pick};box-shadow:none;color:${look.onPick}}
ui-steps>button[data-done]:active::before{opacity:.7}
ui-steps>button:focus-visible{${look.focus};outline-offset:-2px;border-radius:${look.small}}
@media (prefers-reduced-motion:reduce){ui-steps>button::before,ui-steps>button::after{transition:none!important}}`;

  class SharedSteps extends UI {
    static observedAttributes = ["label", "value"];
    get steps() { return [...this.children].filter((el) => el.localName === "button"); }
    build() {
      this.setAttribute("role", "group");
      this.addEventListener("click", (e) => {
        const step = e.target.closest("button");
        if (!step || step.parentElement !== this || !step.hasAttribute("data-done")) return;
        this.value = step.value;
        this.tell("change", { value: step.value });
      });
      new MutationObserver(() => this.draw()).observe(this, { childList: true });
    }
    /** Goes one on, or one back with -1. Returns the new value. */
    next(by = 1) {
      const steps = this.steps, at = Math.min(steps.length - 1, Math.max(0, steps.findIndex((one) => one.value === this.value)) + by);
      if (steps[Math.max(0, at)]) this.value = steps[Math.max(0, at)].value;
      return this.value;
    }
    draw() {
      const steps = this.steps, all = this.value === "done" && !steps.some((one) => one.value === "done"), at = all ? steps.length : Math.max(0, steps.findIndex((one) => one.value === this.value));
      this.setAttribute("aria-label", `${this.label || "Steps"}, ${Math.min(at + 1, steps.length)} of ${steps.length}`);
      steps.forEach((step, i) => {
        step.type = "button";
        step.toggleAttribute("data-done", i < at);
        setIcon(step, i < at && "check", 3);
        if (i === at) step.setAttribute("aria-current", "step"); else step.removeAttribute("aria-current");
        step.setAttribute("aria-disabled", i >= at);
        step.tabIndex = i < at ? 0 : -1;
      });
    }
  }
  reflect(SharedSteps, ["label", "value"]);
