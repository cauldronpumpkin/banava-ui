  // A thread of comments with replies. Each is the app's own element; the component adds face, name, time, Reply and hearts.
  const commentsStyle = `
ui-comments{position:relative;display:grid;gap:20px;color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.45 var(--ui-font);overflow-wrap:break-word}
ui-comments>:not([data-ui]){position:relative;display:grid;grid-template-columns:40px minmax(0,1fr);gap:0 12px;margin:0;padding:0}
ui-comments>:not([data-ui])>*{grid-column:2;margin:0}
ui-comments>[data-to]:not([data-ui]){margin-left:52px;margin-top:-4px;grid-template-columns:32px minmax(0,1fr)}
ui-comments>[data-to]:not([data-ui])::before{content:"";position:absolute;left:-33px;top:-18px;width:20px;height:34px;box-sizing:border-box;border:solid ${look.mid};border-width:0 0 1.5px 1.5px;border-radius:0 0 0 12px}
ui-comments [data-ui="face"]{grid-column:1!important;grid-row:1/span 3;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:${look.slot};font-size:15px;overflow:hidden}
ui-comments [data-to] [data-ui="face"]{width:32px;height:32px;font-size:14px}
ui-comments [data-ui="face"]>img{width:100%;height:100%;object-fit:cover}
ui-comments [data-ui="head"]{display:flex;align-items:baseline;gap:8px;font-size:var(--ui-text)}
ui-comments [data-ui="head"]>b{font-weight:${look.strong}}
ui-comments [data-ui="head"]>span{color:${look.quiet};font-size:15px}
ui-comments [data-ui="foot"]{display:flex;gap:4px;margin:2px 0 -10px -10px!important}
ui-comments [data-ui="foot"]>button{${HIT};display:flex;align-items:center;gap:7px;height:44px;min-width:44px;padding:0 10px;color:${look.quiet};font-size:15px;font-variant-numeric:tabular-nums}
${look.bare('ui-comments [data-ui="foot"]>button')}
ui-comments [data-ui="foot"]>button{color:${look.quiet}}
ui-comments [data-ui="foot"]>button::before{content:"";width:19px;height:19px;${SIGN}}
ui-comments [data-ui="foot"]>[aria-pressed="true"]{color:${look.ac}}`;

  class SharedComments extends UI {
    static observedAttributes = ["label", "fixed"];
    build() {
      this.addEventListener("click", (e) => {
        const b = e.target.closest('[data-ui="foot"]>button'), one = b?.parentNode.parentNode;
        if (!b) return;
        if (b.dataset.do === "like") { const on = !one.hasAttribute("data-liked"); one.toggleAttribute("data-liked", on); one.dataset.likes = (+one.dataset.likes || 0) + (on ? 1 : -1); move(b, [{ transform: "scale(.8)" }, { transform: "none" }], 320); this.tell("like", { comment: one, id: one.dataset.id, liked: on }); }
        else this.tell("reply", { comment: one, id: one.dataset.id, name: one.dataset.name });
      });
      watch(this);
    }
    /** Adds one: { id, name, text, time, to }. It comes under the comment it answers. Returns its element. */
    add({ id = "", name = "", text = "", time = new Date().toISOString(), to = "", src = "" }) {
      const el = doc.createElement("div");
      Object.assign(el.dataset, { id, name, time, ...(to ? { to } : {}), ...(src ? { src } : {}) });
      const p = doc.createElement("p"); p.textContent = text; el.append(p);
      const all = own(this); let after = to ? all.find((c) => c.dataset.id === to) : null;
      if (after) { while (after.nextElementSibling?.dataset.to && !after.nextElementSibling.dataset.ui) after = after.nextElementSibling; after.after(el); } else this.append(el);
      this.draw(); look.arrive(el); el.scrollIntoView({ block: "nearest", behavior: calm.matches ? "instant" : "smooth" });
      return el;
    }
    ago(time) { const d = new Date(time), s = (Date.now() - d) / 1000; if (Number.isNaN(s)) return time || ""; const f = new Intl.RelativeTimeFormat(undefined, { numeric: "auto", style: "short" }); return s < 45 ? "now" : s < 3600 ? f.format(-Math.round(s / 60), "minute") : s < 86400 ? f.format(-Math.round(s / 3600), "hour") : s < 6e5 ? f.format(-Math.round(s / 86400), "day") : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
    draw() {
      this.setAttribute("aria-label", this.label || "Comments"); this.setAttribute("role", "group");
      own(this).forEach((one) => {
        const { name = "", time, src, likes } = one.dataset;
        if (!one.querySelector(':scope>[data-ui="head"]')) { one.prepend(h("span", "face", { "aria-hidden": "true" }), h("div", "head", {}, h("b"), h("span"))); one.append(h("div", "foot", {}, h("button", "", { "data-do": "like", icon: "heart" }), h("button", "", { "data-do": "reply", icon: "chat" }, "Reply"))); }
        const [face, head] = one.children, like = one.querySelector('[data-do="like"]');
        if (src) { if (!face.firstElementChild) face.replaceChildren(h("img", "", { src, alt: "" })); } else face.textContent = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
        head.children[0].textContent = name; head.children[1].textContent = this.ago(time);
        like.textContent = likes > 0 ? likes : ""; like.setAttribute("aria-label", `Like, ${likes || 0}`); like.setAttribute("aria-pressed", one.hasAttribute("data-liked")); setIcon(like, "heart", 1.8);
        one.lastElementChild.style.display = this.fixed ? "none" : "";
      });
    }
  }
  reflect(SharedComments, ["label"], ["fixed"]);
