  // What happened and what comes, in order down a line. Each thing is the app's own.
  const timelineStyle = `
ui-timeline{display:block;color:var(--ui-ink);font:400 var(--ui-text)/1.4 var(--ui-font)}
ui-timeline>*{position:relative;display:block;box-sizing:border-box;min-height:44px;margin:0;padding:1px 0 22px 44px;overflow-wrap:anywhere}
ui-timeline>*::before{content:"";position:absolute;box-sizing:border-box;left:6px;top:4px;width:17px;height:17px;border:3px solid ${look.ac};border-radius:50%;background:${look.ac}}
ui-timeline>[data-icon]::before{left:1px;top:-2px;width:27px;height:27px;border:0;border-radius:0;color:${look.ac};${SIGN}}
ui-timeline>:not(:last-child)::after{content:"";position:absolute;left:13.5px;top:26px;bottom:-1px;width:2.5px;background:${look.ac}}
ui-timeline>[data-icon]:not(:last-child)::after{top:30px;bottom:5px}
ui-timeline>:last-child{padding-bottom:4px}
ui-timeline>[data-time]>[data-ui="time"]{display:block;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375));font-weight:500;font-variant-numeric:tabular-nums}
ui-timeline>:is(p,li){list-style:none}
ui-timeline>[data-state="now"]::before{background:var(--ui-bg)}
ui-timeline>[data-state="now"]{font-weight:${look.strong}}
ui-timeline>[data-state="now"]>small{font-weight:400}
ui-timeline>:is([data-state="now"],[data-state="next"]):not(:last-child)::after{background:none;border-left:2.5px dotted ${look.mid};width:0}
ui-timeline>[data-state="next"]::before{border-color:${look.mid};background:none}
ui-timeline>[data-state="next"][data-icon]::before{color:${look.mid};background:currentColor}
ui-timeline>[data-state="now"][data-icon]::before{background:currentColor}
ui-timeline>[data-state="next"]{color:${look.quiet}}
ui-timeline>*>small{display:block;color:${look.quiet};font-size:max(14px,calc(var(--ui-text)*.9375))}`;

  class SharedTimeline extends UI {
    static observedAttributes = ["label"];
    build() {
      this.setAttribute("role", "list");
      new MutationObserver((list) => { if (list.some((one) => one.type === "attributes" || one.target === this)) this.draw(); }).observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-time", "data-icon", "data-state"] });
    }
    draw() {
      if (this.label) this.setAttribute("aria-label", this.label);
      for (const el of this.children) {
        el.setAttribute("role", "listitem");
        if (el.dataset.state === "now") el.setAttribute("aria-current", "step"); else el.removeAttribute("aria-current");
        setIcon(el, el.dataset.icon, 2);
        let time = el.querySelector(':scope>[data-ui="time"]');
        if (!el.dataset.time) { time?.remove(); continue; }
        if (!time) el.prepend(time = this.part("span", "time"));
        if (time.textContent !== el.dataset.time) time.textContent = el.dataset.time;
      }
    }
  }
  reflect(SharedTimeline, ["label"]);
