  // Pictures in a grid. A tap opens one over the whole screen, to swipe through and to zoom. The app's own <img> stay as they are.
  const photosStyle = `
ui-photos{display:grid;grid-template-columns:repeat(var(--_cols,3),minmax(0,1fr));gap:5px;color:var(--ui-ink);font:400 var(--ui-text)/1.35 var(--ui-font)}
ui-photos>img{display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:${look.small};background:${look.slot};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-user-drag:none}
ui-photos>img:active{opacity:.8}
ui-photos>img:focus-visible{${look.focus}}
ui-photos>[data-ui="view"]{all:unset;position:fixed;z-index:80;inset:0;display:none;grid-template-rows:auto minmax(0,1fr) auto;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;padding:var(--safe-top,env(safe-area-inset-top,0px)) 0 var(--safe-bottom,env(safe-area-inset-bottom,0px));background:var(--ui-bg);color:var(--ui-ink)}
ui-photos>[data-ui="view"][data-shown]{display:grid}
ui-photos [data-ui="top"]{position:relative;z-index:2;display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 14px 8px 20px}
ui-photos [data-ui="count"]{flex:1;font-weight:600;font-variant-numeric:tabular-nums}
ui-photos [data-ui="top"] button{all:unset;position:relative;box-sizing:border-box;display:grid;place-items:center;min-width:48px;height:48px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-photos [data-ui="act"]{padding:0 18px;font-weight:600}
${look.knob('ui-photos [data-ui="act"]')}
${look.knob('ui-photos [data-ui="shut"]')}
ui-photos [data-ui="shut"]::before{content:"";width:22px;height:22px;${SIGN}}
ui-photos [data-ui="track"]{display:flex;overflow:auto hidden;scroll-snap-type:x mandatory;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-x}
ui-photos [data-ui="track"]::-webkit-scrollbar{display:none}
ui-photos [data-ui="track"][data-near]{overflow:hidden;touch-action:none}
ui-photos [data-ui="track"]>div{flex:0 0 100%;display:grid;place-items:center;box-sizing:border-box;min-width:0;height:100%;padding:4px 0;overflow:hidden;scroll-snap-align:center;scroll-snap-stop:always}
ui-photos [data-ui="track"] img{display:block;max-width:100%;max-height:100%;min-height:0;object-fit:contain;transform-origin:50% 50%;-webkit-user-drag:none;-webkit-user-select:none;user-select:none}
ui-photos [data-ui="note"]{position:relative;z-index:2;min-height:48px;box-sizing:border-box;padding:12px 24px 16px;text-align:center;text-wrap:balance}
ui-photos [data-ui="note"] b{display:block;font-weight:600}
ui-photos [data-ui="note"] span{color:${look.quiet}}`;

  class SharedPhotos extends UI {
    static observedAttributes = ["label", "columns", "value", "open", "action"];
    get images() { return [...this.children].filter((el) => el.localName === "img" && !el.dataset.ui); }
    get value() { return Math.min(Math.max(0, this.num("value", 0)), Math.max(0, this.images.length - 1)); }
    set value(at) { this.setAttribute("value", at); }
    build() {
      this.setAttribute("role", "group");
      this.view = this.part("div", "view", { role: "dialog", "aria-modal": "true", tabindex: "-1" });
      if (this.view.showPopover) this.view.popover = "manual";
      const top = this.part("div", "top");
      this.count = this.part("span", "count", { "aria-live": "polite" });
      this.act = this.part("button", "act");
      this.shut = this.part("button", "shut", { "aria-label": "Close", "data-ui-exit": "" });
      setIcon(this.shut, "close");
      this.track = this.part("div", "track");
      this.note = this.part("div", "note");
      top.append(this.count, this.act, this.shut);
      this.view.append(top, this.track, this.note);
      this.append(this.view);
      this.act.addEventListener("click", () => this.tell("action", { index: this.value, image: this.images[this.value] }));
      this.shut.addEventListener("click", () => this.close("button"));
      this.addEventListener("click", (e) => { const at = this.images.indexOf(e.target); if (at >= 0) this.show(at); });
      this.addEventListener("keydown", (e) => {
        const at = this.images.indexOf(e.target);
        if (at >= 0 && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.show(at); }
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (by && this.open) { e.preventDefault(); this.go(this.value + by); }
      });
      let wait = 0;
      this.track.addEventListener("scroll", () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { if (this.open && this.track.clientWidth) this.seen(Math.round(this.track.scrollLeft / this.track.clientWidth)); }); }, { passive: true });
      this.fingers();
      new MutationObserver(() => { this.dress(); if (this.open) { if (this.images.length) this.fill(); else this.close("app"); } }).observe(this, { childList: true });
      this.dress();
    }
    dress() {
      this.images.forEach((img, i) => {
        img.setAttribute("role", "button");
        img.tabIndex = 0;
        if (!img.alt) img.setAttribute("aria-label", `Photo ${i + 1}`);
        img.draggable = false;
        img.decoding = "async";
      });
    }
    show(at = this.value) {
      if (!this.images.length) return;
      this.value = at;
      if (!this.open) { this.open = true; return; }
      this.go(at);
    }
    close(why = "app") { this._why = why; this.open = false; }
    go(at) { this.track.children[at]?.scrollIntoView({ block: "nearest", inline: "center", behavior: calm.matches ? "instant" : "smooth" }); }
    seen(at) {
      if (at === this.value || !this.images[at]) return;
      this.value = at;
      this.tell("slide", { index: at });
    }
    fill() {
      this.track.replaceChildren(...this.images.map((img) => {
        const box = doc.createElement("div"), big = doc.createElement("img");
        big.src = img.dataset.full || img.currentSrc || img.src;
        big.alt = img.alt;
        big.draggable = false;
        big.style.aspectRatio = img.naturalWidth ? `${img.naturalWidth}/${img.naturalHeight}` : "";
        box.append(big);
        return box;
      }));
      this.track.scrollTo({ left: this.value * this.track.clientWidth, behavior: "instant" });
      this.zoom(1, 0, 0);
    }
    zoom(scale, x, y, smooth) {
      const img = this.track.children[this.value]?.firstElementChild;
      if (!img) return;
      const box = this.track, w = Math.max(0, (img.offsetWidth * scale - box.clientWidth) / 2), h = Math.max(0, (img.offsetHeight * scale - box.clientHeight) / 2);
      x = Math.min(w, Math.max(-w, x)); y = Math.min(h, Math.max(-h, y));
      this._near = { scale, x, y };
      this.track.toggleAttribute("data-near", scale > 1.01);
      img.style.transition = smooth && !calm.matches ? "transform .28s cubic-bezier(.22,.8,.2,1)" : "";
      img.style.transform = scale > 1.01 ? `translate(${x}px,${y}px) scale(${scale})` : "";
    }
    /** One finger swipes on, or moves a near picture; two zoom; two quick taps go near and back; a pull down closes. */
    fingers() {
      const on = new Map(), track = this.track;
      let start = null, pull = 0, tapped = 0, moved = false;
      const middle = () => { const all = [...on.values()], n = all.length || 1; return { x: all.reduce((s, p) => s + p.x, 0) / n, y: all.reduce((s, p) => s + p.y, 0) / n, far: n > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 }; };
      const again = () => { start = on.size ? { ...middle(), ...this._near, sx: this._near.x, sy: this._near.y, px: middle().x, py: middle().y } : null; };
      track.addEventListener("pointerdown", (e) => {
        on.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (on.size === 1) moved = false;
        if (on.size === 2 || this._near.scale > 1) track.setPointerCapture?.(e.pointerId);
        if (on.size === 2) track.toggleAttribute("data-near", true);
        again();
      });
      track.addEventListener("pointermove", (e) => {
        if (!on.has(e.pointerId) || !start) return;
        on.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const now = middle(), x = now.x - start.px, y = now.y - start.py;
        if (Math.hypot(x, y) > 6) moved = true;
        if (on.size > 1 && start.far) {
          const scale = Math.min(5, Math.max(1, start.scale * now.far / start.far)), box = track.getBoundingClientRect(), cx = start.px - box.left - box.width / 2, cy = start.py - box.top - box.height / 2, by = scale / start.scale;
          this.zoom(scale, cx - (cx - start.sx) * by + x, cy - (cy - start.sy) * by + y);
        } else if (this._near.scale > 1.01) this.zoom(this._near.scale, start.sx + x, start.sy + y);
        else if (y > 8 && y > Math.abs(x) * 1.4) { pull = y; track.style.transform = `translateY(${y}px)`; this.note.style.opacity = Math.max(0, 1 - y / 160); }
      });
      const end = (e) => {
        if (!on.delete(e.pointerId)) return;
        if (this._near.scale <= 1.01) track.toggleAttribute("data-near", false);
        if (pull && !on.size) {
          const far = pull > 110 && e.type === "pointerup";
          pull = 0;
          this.note.style.opacity = "";
          if (far) return this.close("drag");
          const from = track.style.transform;
          track.style.transform = "";
          if (!calm.matches) track.animate?.([{ transform: from }, { transform: "none" }], { duration: 220, easing: "ease-out" });
        }
        if (!on.size && !moved && e.type === "pointerup") {
          if (e.timeStamp - tapped < 320) {
            tapped = 0;
            const box = track.getBoundingClientRect();
            if (this._near.scale > 1.01) this.zoom(1, 0, 0, true);
            else this.zoom(2.5, (box.left + box.width / 2 - e.clientX) * 1.5, (box.top + box.height / 2 - e.clientY) * 1.5, true);
          } else tapped = e.timeStamp;
        }
        again();
      };
      track.addEventListener("pointerup", end);
      track.addEventListener("pointercancel", end);
      this._near = { scale: 1, x: 0, y: 0 };
    }
    draw(name) {
      const images = this.images, now = images[this.value];
      this.style.setProperty("--_cols", Math.min(6, Math.max(1, this.num("columns", 3))));
      this.setAttribute("aria-label", this.label || "Photos");
      this.view.setAttribute("aria-label", this.label || "Photo");
      this.count.textContent = `${this.value + 1} of ${images.length}`;
      this.act.hidden = !this.action;
      this.act.style.display = this.action ? "" : "none";
      this.act.textContent = this.action;
      const title = doc.createElement("b"), more = doc.createElement("span");
      title.textContent = now?.alt || "";
      more.textContent = now?.dataset.note || "";
      this.note.replaceChildren(title, more);
      if (name === "value" && this.open) this.zoom(1, 0, 0);
      const shown = !!this._end;
      if (this.open === shown) return;
      if (this.open && now) {
        this.view.toggleAttribute("data-shown", true);
        try { this.view.showPopover?.(); } catch { /* already in front */ }
        this._end = layer(this.view, (why) => this.close(why));
        this.fill();
        this.view.focus({ preventScroll: true });
        // The picture grows out of its place in the grid.
        const box = now.getBoundingClientRect(), big = this.track.children[this.value]?.firstElementChild, to = big?.getBoundingClientRect();
        if (!calm.matches && this.view.animate) {
          this.view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
          if (to?.width) big.animate([{ transform: `translate(${box.left + box.width / 2 - to.left - to.width / 2}px,${box.top + box.height / 2 - to.top - to.height / 2}px) scale(${box.width / to.width})` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.22,.8,.2,1)" });
        }
        this.tell("open", { index: this.value });
      } else if (!this.open && shown) {
        const why = this._why || "app", end = this._end;
        this._why = ""; this._end = null;
        end(why === "back");
        const gone = () => { if (this._end) return; this.track.style.transform = ""; try { this.view.hidePopover?.(); } catch { /* already hidden */ } this.view.toggleAttribute("data-shown", false); this.track.replaceChildren(); };
        const leave = calm.matches || !this.view.animate ? null : this.view.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" });
        if (leave) leave.onfinish = () => { gone(); leave.cancel(); }; else gone();
        this.tell("close", { why });
      }
    }
  }
  reflect(SharedPhotos, ["label", "columns", "action"], ["open"]);
