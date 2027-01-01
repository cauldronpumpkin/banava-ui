// Taps through the components that only some sets have, in gallery/scenes/everything.html, and prints a list of results.
// Run it as tests/behaviour.js: bundle the scene with such a set, open it, paste this file into the console, reload
// before the next time. What the page doesn't have is left out. Sound and the microphone need a phone.
(async () => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), $ = (id) => document.getElementById(id), q = (s, el = document) => el.querySelector(s), out = [];
  let bad = 0, count = 0;
  const ok = (yes, what) => { count++; if (!yes) { bad++; out.push(`FAIL ${what}`); } };
  const said = [], errors = [];
  for (const type of ["change", "done", "send", "missing", "move", "swipe", "undo", "link", "action", "open", "close", "like", "reply", "refresh", "share", "copy", "resize", "more", "ready"]) document.addEventListener(type, (e) => said.push([type, e.target.id, e.detail]), true);
  const last = (type, id) => said.findLast(([one, where]) => one === type && where === id)?.[2];
  addEventListener("error", (e) => errors.push(e.message)); const log = console.error; console.error = (...text) => { errors.push(text.join(" ")); };
  const box = (el) => el.getBoundingClientRect();
  /** Taps what is really on top at the middle of el; reports it when something else covers it. */
  const tap = async (el, ms = 80) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const b = box(el), x = b.left + b.width / 2, y = b.top + b.height / 2, top = document.elementFromPoint(x, y);
    ok(top && (top === el || el.contains(top) || top.contains(el)), `${el.id || el.value || el.dataset.ui || el.localName} is covered by ${top?.localName}.${top?.id || top?.dataset.ui || ""}`);
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true };
    el.dispatchEvent(new PointerEvent("pointerdown", o)); el.dispatchEvent(new PointerEvent("pointerup", o)); el.dispatchEvent(new MouseEvent("click", { ...o, detail: 1 }));
    await wait(ms);
  };
  /** A finger that goes from one point to another, after holding for a while when `hold` says so. */
  const pull = async (el, dx, dy, { x, y, hold = 0 } = {}) => {
    const b = box(el); x ??= b.left + b.width / 2; y ??= b.top + b.height / 2;
    const send = (type, i) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch", clientX: x + dx * i, clientY: y + dy * i }));
    send("pointerdown", 0); await wait(hold); for (let i = 1; i < 13; i++) { send("pointermove", i / 12); await wait(16); } send("pointerup", 1); await wait(60);
  };
  const type = (el, text) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, text); for (const name of ["input", "change"]) el.dispatchEvent(new Event(name, { bubbles: true })); };
  const go = async (tab) => { await tap(q(`[value="${tab}"]`, $("tabs")), 700); for (const el of document.querySelectorAll(`[data-screen="${tab}"] :is(button,[role=button],[role=slider],input)`)) {
    if (!el.closest("[id^=m-]") || !el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) || el.disabled) continue;
    // Drawn smaller than a finger is fine when the part that takes the tap isn't.
    const high = Math.max(box(el).height, ...["::before", "::after"].map((s) => getComputedStyle(el, s)).map((s) => s.position === "absolute" && s.content !== "none" ? parseFloat(s.height) || 0 : 0));
    if (high < 43) small.add(`${el.closest("[id^=m-]").id}/${el.dataset.ui || el.localName} ${Math.round(high)}`);
  } ok(document.documentElement.scrollWidth <= innerWidth, `sideways scroll on ${tab}`); };
  const small = new Set();
  /** One component's checks, when the page has it. */
  const of = async (id, check) => { const el = $(id); if (!el) return; try { await check(el); } catch (e) { bad++; count++; out.push(`FAIL ${id} stopped: ${e.message}`); } };

  const near = (...far) => far.every((d) => Math.abs(d) <= 1), mid = (el) => box(el).left + box(el).width / 2, words = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  /** How far a knob drawn with ::after stands from the left and the right edge of its element. */
  const drawn = (el) => { const s = getComputedStyle(el, "::after"), left = parseFloat(s.left) + (parseFloat(s.translate) || 0); return [left, box(el).width - left - parseFloat(s.width)]; };
  /** Whatever slides to a choice has to end exactly on it. */
  const lands = async (el, choices) => { const patch = q('[data-ui="patch"]', el); if (!patch) return; for (const b of choices) { b.click(); await wait(800); const off = mid(patch) - mid(b); ok(near(off), `${el.localName} ends ${off.toFixed(1)} px beside ${b.value || b.textContent}`); } };

  await go("basics");
  await of("m-hint", async (el) => { el.scrollIntoView({ block: "center" }); await wait(200); await tap(q("button", el), 400); const b = q("[data-ui-bubble]"); ok(el.open && b.textContent.includes("ten calm") && box(b).left >= 8 && box(b).right <= innerWidth - 8, "a hint opens on the screen"); if (el.open) history.back(); await wait(400); ok(!el.open, "and Back closes it"); });
  await of("m-slide", async (el) => { const knob = q('[data-ui="knob"]', el); el.scrollIntoView({ block: "center" }); await pull(knob, 120, 0); ok(!el.done, "half a slide does nothing"); await wait(300); await pull(knob, 330, 0); ok(el.done && said.at(-1)[0] === "done" && el.textContent.includes("Ride started"), "the whole way does it"); el.reset(); ok(!el.done, "and it slides back"); });
  for (const id of ["m-slide", "m-slide-red"]) await of(id, async (el) => {
    const knob = q('[data-ui="knob"]', el), fill = q('[data-ui="fill"]', el);
    for (const wide of [240, 0]) {
      el.style.width = wide ? `${wide}px` : "";
      for (const at of [0, .5, 1]) {
        if (at < 1) el.put(at); else el.done = true;
        await wait(600);
        const left = box(knob).left - box(el).left, right = box(el).right - box(knob).right, edge = box(knob).top - box(el).top, where = `${id} at ${at}, ${wide || "full"} wide`;
        ok(near(left - edge - at * (box(el).width - 66)) && near(right - edge - (1 - at) * (box(el).width - 66)), `${where}: the knob stands ${left} and ${right} px from the ends, ${edge} from the top`);
        ok(near(box(fill).right - box(knob).right), `${where}: the fill ends with the knob`);
      }
      const said = words(q('[data-ui="ok"]', el)); ok(near((said.left + said.right) / 2 - mid(el)), `${id}, ${wide || "full"} wide: the words at the end are in the middle`);
      el.reset(); await wait(600);
    }
  });
  await of("m-book", async (el) => { let taps = 0; const go = () => taps++; el.addEventListener("click", go); await tap(el); ok(taps === 1 && !el.done, "the action bar is one button, and the app says when it is done"); el.loading = true; el.click(); ok(taps === 1 && el.getAttribute("aria-busy") === "true", "it does nothing while it waits"); el.loading = false; el.done = true; await wait(800); el.click(); const fill = box(q('[data-ui="go"]', el)), said = words(q('[data-ui="ok"]', el)); ok(taps === 1 && el.textContent.includes("Booked, Tuesday at 5") && (fill.width > box(el).width * .9 || !fill.width), `done, its circle fills it, or is gone: ${fill.width} of ${box(el).width}`); ok(fill.width ? said.left >= fill.left && said.right <= fill.right : said.left >= box(el).left && said.right <= box(el).right, "and says so inside"); el.done = false; await wait(700); ok(near(box(q('[data-ui="go"]', el)).width - box(q('[data-ui="go"]', el)).height), "and goes back to a circle"); el.removeEventListener("click", go); });
  await of("m-poll", async (el) => { await tap(q('[value="cafe"]', el), 700); ok(el.value === "cafe" && el.textContent.includes("14 votes") && el.textContent.includes("36 %"), `a vote counts: ${el.textContent}`); await tap(q('[value="cafe"]', el), 300); ok(!el.value && el.textContent.includes("13 votes"), "and can be taken back"); });
  await of("m-answer", async (el) => { ok(q("ol li:nth-child(3)", el) && q("table td", el) && q("blockquote", el) && q("strong", el), "an answer has its list, table and quote"); await tap(q('[data-ui="link"]', el)); ok(last("link", "m-answer")?.href === "app:herbs", "a link is told, not opened"); const was = el.text; el.text = "<img src=x onerror=alert(1)> **b"; await wait(60); ok(!q("img", el), "an answer brings no HTML in"); el.text = was; });

  await go("forms");
  await of("m-form", async (el) => { await tap($("m-send"), 300); ok(last("missing", "m-form")?.fields.length === 2 && el.textContent.includes("2 things are missing"), "a form says what is missing"); type($("m-name"), "Ana"); type($("m-mail"), "ana@"); await wait(50); ok(el.textContent.includes("One thing"), "and less as it is filled"); type($("m-mail"), "ana@example.com"); await tap($("m-send"), 200); ok(last("send", "m-form")?.values.mail === "ana@example.com", "then it is sent"); });
  await of("m-amount", async (el) => { for (const k of ["4", "8", ".", "5", "0", "7"]) await tap(q(`[data-ui="keys"] [value="${k}"]`, el), 30); ok(el.value === "48.50", `an amount: ${el.value}`); await tap(q('[data-ui="done"]', el)); ok(last("done", "m-amount")?.value === "48.50", "is done"); });
  await of("m-code", async (el) => { for (const k of "1234") await tap(q(`[data-ui="keys"] [value="${k}"]`, el), 30); await wait(300); ok(last("done", "m-code")?.value === "1234" && el.value === "", "a wrong code starts again"); });
  await of("m-wheel", async (el) => { const column = q('[data-ui="column"]', el); ok(Math.round(column.scrollTop / 44) === 42, "a wheel stands at its value"); column.scrollTop += 88; await wait(600); ok($("m-kilos").value === "74" && last("change", "m-kilos") === undefined && said.at(-1)[1] === "m-kilos", `it turns the app's select: ${$("m-kilos").value}`); $("m-kilos").value = "80"; $("m-kilos").dispatchEvent(new Event("change", { bubbles: true })); await wait(100); ok(Math.round(column.scrollTop / 44) === 50, "and follows it"); });
  await of("m-slots", async (el) => { await tap(q('[value="13:00"]', el)); ok(el.value === "13:00" && q('[value="09:00"]', el).disabled, "a free time is chosen, a taken one can't be"); });
  await of("m-colour", async (el) => { await tap(q('[value="#a8452f"]', el)); ok(el.value === "#a8452f" && last("change", "m-colour").value === "#a8452f", "a swatch is chosen"); await tap(q('[data-ui="own"]', el), 500); const hue = q('[data-ui="hue"]', el); hue.scrollIntoView({ block: "center" }); await pull(hue, 80, 0); ok(/^#[0-9a-f]{6}$/.test(el.value) && el.value !== "#a8452f", `a free colour: ${el.value}`); });
  await of("m-sketch", async (el) => { const c = q("canvas", el); el.scrollIntoView({ block: "center" }); await pull(c, 80, 40); ok(!el.empty && el.lines.length === 1 && last("change", "m-sketch").empty === false, "a line is drawn"); ok(el.picture({ width: 300 }).startsWith("data:image/png"), "as a picture"); await tap(q('[aria-label="Undo"]', el)); ok(el.empty, "and undone"); });
  await of("m-recorder", async (el) => { ok(q('[data-ui="go"]', el).getAttribute("aria-label") === "Record", "the recorder waits"); });
  await of("m-crop", async (el) => { el.scrollIntoView({ block: "center" }); await wait(200); const view = q('[data-ui="view"]', el); el.put({ z: .4 }); await pull(view, 40, 20); ok(last("change", "m-crop") !== undefined && el._at.x > 20, `a picture moves in its frame: ${el._at.x}`); await tap(q('[data-ui="turn"]', el), 500); const made = new Image(); made.src = el.picture(400); await made.decode(); ok(made.width === 400 && made.height === 300, "and comes out in its shape"); });

  await go("lists");
  await of("m-cover", async (el) => { let backs = 0; el.addEventListener("back", () => backs++, { once: true }); const back = q('[data-ui="back"]', el), text = q('[data-ui="text"]', el), at = (x, y) => document.elementFromPoint(x, y); await tap(back); ok(backs === 1, "a cover goes back"); await tap($("m-keep")); const b = box(el), t = box(text), k = box($("m-keep")); ok(at(b.left + b.width / 2, b.top + 20) === el.img, "its picture is in the middle"); for (const [x, y, what, on] of [[box(back).right + 4, b.top + 25, "Back", back], [k.left - 4, b.top + 25, "a round button", $("m-keep")], [t.right + 4, t.top + 20, "the title"]]) ok(at(x, y) !== el.img || on && !/, 0\)|transparent/.test(getComputedStyle(on).backgroundColor), `its picture leaves room round ${what}, or it stands on a solid disc`); const was = el.img.style.clipPath; el.label = "A longer name"; await wait(100); ok(t.top >= box(el.img).bottom - 1 || el.img.style.clipPath !== was, "and more of it for a longer title, unless the title is under the picture"); el.label = "Orchard"; });
  await of("m-long", async (el) => { ok(el.querySelectorAll('[data-ui="one"]').length < 24, "only the rows in view exist"); el.go(9000); await wait(120); ok(el.textContent.includes("Word 9001"), "a long list jumps"); el.more = true; el.go(12479); await wait(150); ok(last("more", "m-long")?.count === 12480, "and asks for more at its end"); el.more = false; });
  await of("m-letters", async (el) => { const edge = q('[data-ui="edge"]', el); ok(q("[data-on]", edge).textContent === "A", `the edge starts at A: ${q("[data-on]", edge)?.textContent}`); el.scrollIntoView({ block: "center" }); const m = box([...edge.children].find((one) => one.textContent === "M")); await pull(edge, 0, 1, { x: m.left + 5, y: m.top + 4 }); await wait(100); ok(q("[data-on]", edge).textContent === "M", `and goes where the finger is: ${q("[data-on]", edge).textContent}`); });
  await of("m-board", async (el) => { const card = q("section div", el); el.scrollIntoView({ block: "center" }); await wait(100); await pull(card, 0, 130, { hold: 420 }); await wait(300); ok(last("move", "m-board")?.index > 0 && last("move", "m-board").to === "To do", "a card is carried down"); card.focus(); card.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); ok(last("move", "m-board").to === "Doing" && q('[data-name="Doing"]', el).dataset.count === "2", "and by key to the next column"); });
  await of("m-deck", async (el) => { const card = el.left[0]; el.scrollIntoView({ block: "center" }); await pull(card, -210, 5); ok(last("swipe", "m-deck")?.side === "no" && el.left.length === 2, "a card is thrown"); await tap(q('[data-ui="yes"]', el), 500); ok(last("swipe", "m-deck").side === "yes", "or sent by a button"); await tap(q('[data-ui="back"]', el), 500); ok(el.left.length === 2, "and comes back"); });
  await of("m-select", async (el) => { const one = el.items[0], b = (one.scrollIntoView({ block: "center" }), box(one)), o = { bubbles: true, cancelable: true, clientX: b.left + 20, clientY: b.top + 20, pointerId: 1 }; one.dispatchEvent(new PointerEvent("pointerdown", o)); await wait(600); one.dispatchEvent(new PointerEvent("pointerup", o)); one.dispatchEvent(new MouseEvent("click", o)); ok(el.selecting && el.picked.length === 1, "holding starts to select"); await tap(el.items[2]); ok(el.picked.length === 2 && el.textContent.includes("2 selected"), "a tap picks another"); await tap(q('[data-value="share"]', el), 300); ok(last("action", "m-select")?.items.length === 2 && !el.selecting, "an action gets them"); el.selecting = true; await wait(50); history.back(); await wait(300); ok(!el.selecting, "Back ends it"); });
  await of("m-comments", async (el) => { await tap(q('[data-id="1"] [data-do="like"]', el)); ok(last("like", "m-comments")?.liked && q('[data-id="1"]', el).dataset.likes === "5", "a comment is liked"); await tap(q('[data-id="1"] [data-do="reply"]', el), 300); ok(el.children[2].textContent.includes("Thank you, Mara"), "an answer comes under what it answers"); });
  await of("m-leaders", async (el) => { await tap($("m-score"), 700); const you = q("[data-you]", el); ok(q('[data-ui="place"]', you).textContent.startsWith("2") && you.textContent.includes("up 1"), `a better score moves up: ${you.textContent}`); });
  await of("m-refresh", async (el) => { el.start(); ok(el.busy && last("refresh", "m-refresh") !== undefined, "refresh begins"); await wait(1600); ok(!el.busy, "and ends"); });

  await go("popups");
  await of("m-tour", async (el) => { await tap($("m-tour-open"), 700); const layer = q("[data-ui-tour]"); ok(el.open && $("screens").inert && layer.textContent.includes("1 of 2"), "a tour starts and shuts the page off"); await tap(q('[data-ui="next"]', layer), 600); ok(layer.textContent.includes("Ask first"), "it goes on"); history.back(); await wait(500); ok(!el.open && !$("screens").inert && last("close", "m-tour").why === "back", "Back ends it"); });
  await of("m-award", async (el) => { await tap($("m-reach"), 1900); const moment = q('[role="dialog"][data-ui-award]'); ok(moment?.textContent.includes("Long way") && $("tabs").closest("[inert]"), "an award comes up"); await tap(q('[data-ui="go"]', moment), 500); ok(!q('[role="dialog"][data-ui-award]') && el.textContent.includes("3 of 3"), "and stays on the shelf"); });
  await of("m-welcome", async (el) => { await tap(q('[data-ui="next"]', el), 700); ok(+el.value === 1 && q('[data-ui="next"]', el).textContent === "Start walking", "welcome goes on"); await tap(q('[data-ui="next"]', el), 200); ok(last("done", "m-welcome")?.why === "end", "to its end"); });
  await of("m-story", async (el) => { el.paused = true; await tap(q('[data-way="1"]', el), 400); ok(+el.value === 1, "a story turns its page"); await tap(q('[data-ui="shut"]', el)); ok(last("done", "m-story")?.why === "close", "and closes"); });

  await go("data");
  await of("m-year", async (el) => { const day = q('[data-day="2026-12-16"]', el); day.dispatchEvent(new MouseEvent("click", { bubbles: true })); ok(last("change", "m-year")?.value === "2026-12-16" && q('[data-ui="roll"]', el).scrollLeft > 100, "a day of the year is read, at the year's end"); });
  await of("m-gauge", async (el) => { ok(el.textContent.includes("Busy"), "a gauge says its zone"); el.value = 100; await wait(500); ok(el.textContent.includes("Harmful") && el.getAttribute("aria-valuenow") === "100", "and the next one"); });
  for (const name of ["radar", "scatter", "candles", "funnel", "treemap", "flow"]) await of(`m-${name}`, async (el) => { ok(!el.innerHTML.includes("NaN"), `${name} is drawn`); q('[data-i="1"]', el).dispatchEvent(new MouseEvent("click", { bubbles: true })); ok(last("change", `m-${name}`)?.index === 1, `${name} reads a part`); });
  await of("m-audio", async (el) => { await wait(200); ok(Math.round(el.audio.duration) === 24 && el.textContent.includes("0:24"), `a sound has its length: ${el.audio.duration}`); await tap(q('[aria-label="On 15 seconds"]', el), 200); ok(Math.round(el.audio.currentTime) === 15, "and goes on 15 seconds"); await tap(q('[data-ui="speed"]', el)); ok(el.audio.playbackRate === 1.25, "faster"); });
  await of("m-clock", async (el) => { const f = box(q("svg", (el.scrollIntoView({ block: "center" }), el))), r = f.width * .36, x = f.left + f.width / 2, y = f.top + f.height / 2, at = 48 * Math.PI / 180; await pull(q("svg", el), r - r * Math.sin(at), r * Math.cos(at), { x: x + r * Math.sin(at), y: y - r * Math.cos(at) }); ok(/:1[3-7]$/.test(el.value) && last("change", "m-clock"), `a hand turns: ${el.value}`); });
  await of("m-ticket", async (el) => { ok(q('[data-ui="code"] path', el) && el.textContent.includes("NX-4471"), "a ticket has its code"); el.used = true; ok(el.textContent.includes("Used"), "and says when it is used"); });
  await of("m-receipt", async (el) => { ok(Math.abs(el.total - 15.7) < .001, `a receipt adds up: ${el.total}`); q("[data-price]", el).dataset.count = "3"; await wait(80); ok(Math.abs(el.total - 18.9) < .001, "and again"); await tap(q('[data-ui="share"]', el)); ok(last("share", "m-receipt")?.text.includes("3 × Flat white"), "and is shared as text"); });
  await of("m-qr", async (el) => { ok(q("svg path", el), "a QR code is drawn"); el.value = "x".repeat(900); ok(last("ready", "m-qr").fits === false && errors.pop()?.includes("666"), "and says when a text is too long"); el.value = "Hello"; });
  await of("m-reader", async (el) => { await tap(q('[aria-label="Larger text"]', el)); ok(last("resize", "m-reader")?.size === 1.15, "text grows"); await tap(q('[aria-label="Contents"]', el), 700); await tap(q('[data-ui="contents"] button:nth-child(3)', el), 1200); ok(el.part > .4 && el.textContent.includes("Birds"), `the contents lead there: ${el.part}`); });
  await of("m-block", async (el) => { ok(el.querySelectorAll("[data-line]").length === 5 && el.text.includes("\n  const s"), "code keeps its lines"); await tap(q('[data-ui="copy"]', el), 200); ok(last("copy", "m-block")?.text === el.text, "and is copied"); });

  // The ways apps add components: written again, and with their children after them.
  const test = document.createElement("div"); q('[data-screen="data"] .page').append(test);
  for (const [name, html] of Object.entries({ poll: '<button value="a" data-votes="1">A</button>', slots: '<button value="09:30"></button>', receipt: '<span data-price="2">Tea</span>', leaderboard: '<div data-score="2">Ana</div>', ticket: '<span data-name="Seat">4</span>', board: '<section data-name="A"><div>One</div></section>', "swipe-deck": "<div>One</div>", comments: '<div data-id="1" data-name="Ana"><p>Hi</p></div>', letters: '<div><ui-row label="Ana"></ui-row></div>', award: '<button value="a">A</button>', welcome: "<section><h2>A</h2></section>", story: "<section><h2>A</h2></section>", wheel: "<select><option>1</option></select>", form: '<form><input name="a"></form>', audio: "<audio></audio>", reader: "<article><h2>A</h2></article>", "code-block": "<pre>a</pre>" })) {
    if (!customElements.get(`ui-${name}`)) continue;
    test.innerHTML = `<ui-${name} label="Tea">${html}</ui-${name}>`; await wait(40); const n = test.querySelectorAll("*").length;
    test.innerHTML += " "; await wait(40); ok(test.querySelectorAll("*").length === n, `${name} added again through innerHTML is drawn once: ${n}, ${test.querySelectorAll("*").length}`);
    test.firstChild.innerHTML = html; await wait(40); ok(test.querySelectorAll("*").length === n, `${name} keeps its parts when its innerHTML changes: ${n}, ${test.querySelectorAll("*").length}`);
  }
  test.innerHTML = '<ui-segments value="a"><button value="a">Day</button><button value="b">Week</button><button value="c">Month</button></ui-segments><ui-switch label="Wind"></ui-switch><ui-slider label="Loudness"><input type="range" min="0" max="10" value="0"></ui-slider><ui-week value="2026-12-24"></ui-week>'; await wait(500);
  if (["segments", "week", "switch", "slider"].every((name) => q(`style[data-ui="bead-${name}"]`))) { // Other sets draw these in ways of their own.
    await lands(q("ui-segments", test), [...test.querySelectorAll("ui-segments>button")]); await lands(q("ui-week", test), [...test.querySelectorAll('ui-week [data-ui="days"]>button:not(:disabled)')]);
    const flip = q("ui-switch", test), off = drawn(flip.firstElementChild); flip.checked = true; await wait(500); const on = drawn(flip.firstElementChild); ok(near(off[0] - on[1], off[1] - on[0]), `a switch stands as far from one end as from the other: ${off}, ${on}`);
    const bar = q("ui-slider", test), track = q('[data-ui="track"]', bar), low = drawn(track); q("input", bar).value = 10; await wait(500); const high = drawn(track); ok(near(low[0], high[1]), `a slider reaches both ends: ${low}, ${high}`);
  }
  test.remove(); await wait(400);
  ok(window.__uiLayers.open.length === 0, "nothing is left open");
  console.error = log; ok(!errors.length, `no errors: ${errors}`);
  out.push(`${count - bad} of ${count} fine. Small tap areas: ${[...small].join(", ") || "none"}`);
  return out.join("\n");
})().then((text) => { console.log(text); return text; });
