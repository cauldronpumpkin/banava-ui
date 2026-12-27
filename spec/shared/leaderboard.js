  // Places and scores. When a score changes, the rows travel to their new places.
  const leaderboardStyle = `
ui-leaderboard{position:relative;display:grid;gap:4px;color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.25 var(--ui-font);font-variant-numeric:tabular-nums}
ui-leaderboard>:not([data-ui]){position:relative;isolation:isolate;display:grid;grid-template-columns:30px 40px minmax(0,1fr) auto;align-items:center;gap:0 10px;min-height:56px;box-sizing:border-box;padding:6px 16px 6px 10px;order:var(--_o,0);border-radius:${look.round}}
ui-leaderboard>[data-you]:not([data-ui]){background:${look.pick};color:${look.onPick}}
ui-leaderboard [data-ui="place"]{order:-3;text-align:center;font-size:19px;color:${look.quiet}}
ui-leaderboard [data-top] [data-ui="place"]{color:inherit}
ui-leaderboard [data-you] [data-ui="place"]{color:inherit}
ui-leaderboard [data-ui="face"]{order:-2;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:${look.slot};color:var(--ui-ink);font-size:15px;overflow:hidden}
ui-leaderboard [data-ui="face"]>img{width:100%;height:100%;object-fit:cover}
ui-leaderboard [data-top="1"] [data-ui="face"]{box-shadow:0 0 0 2.5px ${look.page},0 0 0 5px ${look.ac}}
ui-leaderboard [data-ui="score"]{font-size:19px;text-align:end}
ui-leaderboard [data-ui="move"]{display:block;font-size:14px;color:${look.quiet}}
ui-leaderboard [data-you] [data-ui="move"]{color:inherit}
ui-leaderboard [data-ui="move"]:empty{display:none}
ui-leaderboard>[data-ui="label"]{order:-1;display:flex;justify-content:space-between;margin:0 4px 8px}
ui-leaderboard [data-ui="label"]>b{${look.title(21)}}
ui-leaderboard [data-ui="label"]>span{color:${look.quiet}}
ui-leaderboard>[data-ui="label"][hidden]{display:none}`;

  class SharedLeaderboard extends UI {
    static observedAttributes = ["label", "unit", "low"];
    build() {
      this.setAttribute("role", "list");
      this.head = h("div", "label", {}, h("b"), h("span")); this.prepend(this.head);
      watch(this);
    }
    draw() {
      const all = own(this), was = new Map(all.map((el) => [el, el._place])), first = !this._shown;
      all.forEach((el) => {
        if (!el.querySelector(':scope>[data-ui="place"]')) { el.append(h("span", "place"), h("span", "face", { "aria-hidden": "true" }), h("span", "score", {}, h("span"), h("small", "move"))); }
        el._name = [...el.childNodes].filter((node) => !node.dataset?.ui).map((node) => node.textContent).join("").trim();
        el.setAttribute("role", "listitem");
      });
      const sorted = [...all].sort((a, b) => (+b.dataset.score - +a.dataset.score) * (this.low ? -1 : 1)), end = travel(all);
      sorted.forEach((el, i) => {
        // The same score is the same place.
        const place = i && el.dataset.score === sorted[i - 1].dataset.score ? sorted[i - 1]._place : i + 1, before = was.get(el);
        el._place = place; el.style.setProperty("--_o", i);
        if (place < 4) el.dataset.top = place; else delete el.dataset.top;
        const [p, face, score] = ["place", "face", "score"].map((n) => el.querySelector(`:scope>[data-ui="${n}"]`));
        roll(p, String(place)); face.replaceChildren(el.dataset.src ? h("img", "", { src: el.dataset.src, alt: "" }) : el._name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase());
        roll(score.firstChild, (+el.dataset.score).toLocaleString());
        score.lastChild.textContent = before && before !== place ? `${before > place ? "up" : "down"} ${Math.abs(before - place)}` : first ? "" : score.lastChild.textContent;
      });
      end(); this._shown = true;
      this.head.hidden = !this.label; this.head.firstChild.textContent = this.label; this.head.lastChild.textContent = this.unit; this.setAttribute("aria-label", this.label || "Leaderboard");
    }
  }
  reflect(SharedLeaderboard, ["label", "unit"], ["low"]);
