// Taps through gallery/scenes/everything.html the way Banava's own checks would, and prints a list of results.
// Run it in a browser: bundle the scene (see README), open it, paste this file into the console.
// Reload the page before you run it again. What only some sets have (ids with m-) is checked by behaviour-more.js.
(async () => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), $ = (id) => document.getElementById(id), out = [];
  const q = (s, el = document) => el.querySelector(s);
  const ok = (yes, what) => { if (!yes) bad++; count++; if (!yes) out.push(`FAIL ${what}`); };
  let bad = 0, count = 0;
  const said = [];
  for (const type of ["change", "screen", "slide", "section", "open", "close", "swipe", "remove", "month", "action", "back", "side", "sort", "order", "pick", "slot", "send", "retry", "done", "lap", "week", "attach"]) document.addEventListener(type, (e) => said.push([type, e.target.id || e.target.localName, e.detail]), true);
  /** Taps what is really on top at the middle of el; reports it when something else covers it. */
  const tap = async (el, ms = 60) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const box = el.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
    const top = document.elementFromPoint(x, y);
    ok(top && (top === el || el.contains(top) || top.contains(el)), `${el.id || el.value || el.dataset.ui || el.localName} is covered by ${top?.localName}.${top?.id || top?.dataset.ui || ""}`);
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true };
    el.dispatchEvent(new PointerEvent("pointerdown", o)); el.dispatchEvent(new PointerEvent("pointerup", o)); el.click();
    await wait(ms);
  };
  const type = (el, text) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, text);
    for (const name of ["input", "change"]) el.dispatchEvent(new Event(name, { bubbles: true }));
  };
  const key = (el, name) => el.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  const go = (tab) => tap(q(`[value="${tab}"]`, $("tabs")), 650);
  const shown = (el) => getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden";
  const small = new Set();
  const measure = () => {
    for (const el of document.querySelectorAll("button,[role=button],input,select,textarea,summary")) {
      if (!el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })) continue;
      const box = el.getBoundingClientRect(), after = getComputedStyle(el, "::after"), before = getComputedStyle(el, "::before");
      /* An event in a day plan is as high as its time is long. */
      const more = Math.max(0, ...[after, before].map((s) => s.position === "absolute" && s.content !== "none" ? parseFloat(s.height) || 0 : 0));
      if (box.width && Math.max(box.height, more) < 43 && !el.closest("ui-checkbox,ui-switch,ui-row,ui-day-plan")) small.add(`${el.closest("[id]")?.id}/${el.dataset.ui || el.localName} ${Math.round(box.height)}`);
    }
    ok(document.documentElement.scrollWidth <= innerWidth, `sideways scroll on ${$("screens").value}: ${document.documentElement.scrollWidth}`);
  };
  const last = (type) => said.findLast(([one]) => one === type);
  /** Pulls something with a finger: from its middle, by dx and dy, in steps. */
  const pull = async (el, dx, dy, { from, let: go = true } = {}) => {
    const box = el.getBoundingClientRect(), x = from?.[0] ?? box.left + box.width / 2, y = from?.[1] ?? box.top + box.height / 2;
    const send = (type, i) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch", clientX: x + dx * i, clientY: y + dy * i }));
    el.setPointerCapture = () => {};
    send("pointerdown", 0); for (let i = .1; i < 1.01; i += .1) { send("pointermove", i); await wait(16); } if (go) send("pointerup", 1);
  };
  try {
    measure();
    q('[data-screen="lists"]').style.minHeight = "90vh";
    // basics
    await tap(q('[value="month"]', $("span"))); ok($("span").value === "month", "segment changes");
    key($("span"), "ArrowLeft"); ok($("span").value === "week", "segments follow the arrow keys");
    await tap($("chipOpen")); ok(!$("chipOpen").selected, "chip turns off");
    await tap($("like")); ok($("like").pressed, "icon button stays down");
    await tap($("save"), 100); ok($("save").loading, "button shows loading"); $("save").click(); await wait(1300); ok(!$("save").loading && $("toast").open, "button finishes, toast shows");
    await tap(q('[data-ui="main"]', $("add")), 500); ok($("add").open && $("screens").inert, "floating button opens and shuts the page off");
    await tap(q('[value="Photo"]', $("add")), 400); ok(!$("add").open && $("toast").textContent.includes("Photo added"), "a fanned out choice works");
    await tap(q("ui-icon-button", $("more")), 500); const menu = q('[data-ui="menu-list"]'); ok(shown(menu), "menu opens");
    const m = menu.getBoundingClientRect(); ok(m.left >= 8 && m.right <= innerWidth - 8 && m.top >= 8 && m.bottom <= innerHeight - 8, "menu stays on the screen");
    await tap(q('[value="Copy"]', menu), 400); ok(!shown(menu) && $("picked").textContent.includes("Copy"), "menu choice works");
    history.length && (await tap(q("ui-icon-button", $("more")), 400), document.body.click(), await wait(400)); ok(!$("more").open, "a tap outside closes the menu");
    await tap(q('[data-ui="side"]', $("pay")), 300); ok(last("side")?.[1] === "pay" && $("toast").textContent.includes("Other ways"), "a button's side part sends its own event"); await tap($("pay"), 300); ok($("toast").textContent.includes("Paid"), "and the button itself still works"); $("toast").close(); await wait(300);
    await tap(q('[value="drink"]', $("kinds")), 600); ok($("kinds").value === "drink", "many segments scroll and pick"); const drink = q('[value="drink"]', $("kinds")).getBoundingClientRect(); ok(drink.right <= innerWidth, "and the chosen one is in view");
    $("held").scrollIntoView({ block: "center" }); const hold = q("ui-card", $("held")), at = hold.getBoundingClientRect(), finger = (type) => hold.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "touch", clientX: at.left + 60, clientY: at.top + 20 }));
    finger("pointerdown"); finger("pointerup"); hold.click(); await wait(500); ok(!$("held").open, "a tap doesn't open a held menu"); finger("pointerdown"); await wait(700); finger("pointerup"); await wait(400); ok($("held").open, "holding opens the menu"); await tap([...document.querySelectorAll('[data-ui="menu-list"] [value="Pin"]')][0], 400); ok($("toast").textContent.includes("Pin from the held card"), "and its choice works"); $("toast").close(); await wait(300);
    await tap(q('[value="cabin"]', $("place"))); ok($("place").value === "cabin" && !q('[value="home"]', $("place")).matches('[aria-checked="true"],[aria-pressed="true"]'), "a tile picks"); await tap(q('[value="fog"]', $("likes"))); await tap(q('[value="dunes"]', $("likes"))); ok($("likes").values.join() === "fog", `several tiles tick and untick: ${$("likes").values}`); $("likes").values = ["orchard", "dunes"]; ok($("likes").value === "dunes,orchard" || $("likes").value === "orchard,dunes", "and code sets them");
    await tap($("wayOn")); ok($("way").value === "days", "steps go on"); await tap(q('[value="name"]', $("way"))); ok($("way").value === "name" && last("change")[1] === "way", "a step that is done takes one back"); q('[value="check"]', $("way")).click(); ok($("way").value === "name", "one to come doesn't"); for (let i = 0; i < 4; i++) $("way").next(); ok($("way").value === "check", `and stop at the last: ${$("way").value}`); $("way").value = "done"; ok(!q('[aria-current]', $("way")), "and then all are done");
    await tap(q('[value="4"]', $("mood"))); ok(+$("mood").value === 4 && +last("change")[2].value === 4, "a face answers"); await tap(q('[value="10"]', $("pain"))); ok(+$("pain").value === 10, "a number answers");
    await tap(q('[value="5"]', $("film"))); ok(+$("film").value === 5, "stars rate"); await tap(q('[value="5"]', $("film"))); ok(!+$("film").value, "the same star takes it back");
    // forms
    await go("forms"); ok($("screens").value === "forms" && scrollY === 0, "tab moves to its screen, at the top"); ok($("add").offsetWidth === 0, "floating button can be hidden"); measure();
    for (const id of ["title", "mail", "note", "find", "volume"]) { const el = $(id); el.scrollIntoView({ block: "center" }); const b = el.getBoundingClientRect(); ok(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === el, `${id} is on top`); }
    type($("title"), "Tent"); await wait(400); ok($("titleField").hasAttribute("data-full"), "label lifts"); $("title").value = ""; ok(!$("titleField").hasAttribute("data-full"), "label comes back when code clears it");
    type($("mail"), "a@b"); ok(!$("mailField").error, "error clears");
    type($("find"), "soup"); await wait(300); await tap(q('[data-ui="clear"]', $("find").parentElement)); ok($("find").value === "", "search clears"); $("find").value = "tea"; ok($("find").parentElement.hasAttribute("data-full"), "search shows a value set by code"); $("find").value = ""; ok(!$("find").parentElement.hasAttribute("data-full"), "and one cleared by code");
    await tap($("list"), 700); const list = q('[data-ui="choices"]'); ok(shown(list), "select opens"); await tap(list.children[2], 700); ok($("list").value === "trip" && !shown(list.parentElement), "select picks");
    await tap($("day"), 700); await tap(q('[data-ui="month-days"] [data-day="2027-01-20"]'), 400); ok(shown(q('[data-ui="done"]:not([id^="m-"] *)')), "a tapped day leaves the panel open"); await tap(q('[data-ui="done"]:not([id^="m-"] *)'), 600); ok($("day").value === "2027-01-20", `date picks: ${$("day").value}`);
    await tap($("at"), 900); const wheel = [...document.querySelectorAll('[data-ui="wheel"]')].filter((el) => el.offsetWidth); ok(wheel.length >= 2 && wheel[0].scrollTop > 0, "time wheels stand at the time"); wheel[0].scrollTop += 44; await wait(400); await tap([...document.querySelectorAll('[data-ui="done"]:not([id^="m-"] *)')].find((el) => el.offsetWidth), 600); ok($("at").value === "19:30", `time picks: ${$("at").value}`);
    await tap($("bread")); ok($("bread").checked, "checkbox ticks"); await tap(q("button", $("bread"))); ok(!$("bread").checked, "checkbox by its box");
    await tap(q('[value="hard"]', $("plan"))); ok($("plan").value === "hard", "radio picks");
    await tap($("night")); ok($("night").checked, "switch"); await tap($("night").closest("ui-row")); ok(!$("night").checked, "row turns its switch");
    type($("volume"), "75"); ok($("volumeBox").textContent.includes("75%"), "slider shows its value");
    await tap(q('[data-ui="more"]', $("guests")), 400); ok($("guests").value === 5, "stepper steps");
    type($("phone"), "5551234567"); ok(/\D/.test($("phone").value) && $("phone").value.replace(/\D/g, "") === "5551234567", `a phone number is written in groups: ${$("phone").value}`); type($("price"), "98765.4"); $("price").dispatchEvent(new Event("blur")); ok($("price").value.replace(/\D/g, "").startsWith("987654") && $("priceField").number === 98765.4, `money too, and gives a number: ${$("price").value} ${$("priceField").number}`);
    await tap(q('[data-ui="reveal"]', $("codeField"))); ok($("code").type === "text", "a password can be shown"); await tap(q('[data-ui="reveal"]', $("codeField"))); ok($("code").type === "password", "and hidden");
    const open = () => [...document.querySelectorAll('[data-ui="choices"]')].find((el) => el.offsetWidth);
    await tap($("on"), 700); await tap(open().querySelectorAll("button")[1], 200); ok(!!open(), "a list for several stays open"); await tap([...document.querySelectorAll('[data-ui="choices-done"]')].find((el) => el.offsetWidth), 700); ok($("onField").values.join() === "mo,tu,we" && !open() && $("onField").textContent.includes("Monday, Tuesday"), `and keeps them: ${$("onField").values}`);
    await tap($("land"), 700); const look = [...document.querySelectorAll('[data-ui="choices-find"] input')].find((el) => el.offsetWidth); ok(!!look, "a long list has a box to search in"); type(look, "gr"); await wait(100); ok([...open().querySelectorAll("button")].filter((el) => !el.hidden && el.offsetHeight).length === 1, "it finds one"); await tap([...open().querySelectorAll("button")].find((el) => !el.hidden), 700); ok($("land").value === "Greece", "and picks it");
    $("foodName").scrollIntoView({ block: "center" }); $("foodName").focus(); type($("foodName"), "le"); await wait(250); const found = [...document.querySelectorAll('#food [data-ui="option"]')]; ok(found.length === 5, `suggestions come: ${found.length}`); await tap(found.find((el) => el.textContent.includes("Red")), 250); ok($("foodName").value === "Red lentils" && last("pick")?.[2].value === "Red lentils" && ![...document.querySelectorAll('#food [data-ui="option"]')].some((el) => el.checkVisibility()), "and one is taken");
    $("tagName").focus(); type($("tagName"), "Quiet"); key($("tagName"), "Enter"); await wait(100); ok($("tags").values.join() === "Quick,Winter,Quiet" && !$("tagName").value, `Enter makes a tag: ${$("tags").values}`); await tap(q('[data-ui="tag"]', $("tags")), 300); ok($("tags").values.join() === "Winter,Quiet", "a tap takes one away"); $("tagName").blur();
    await tap($("stayFrom"), 700); const month = () => [...document.querySelectorAll('[data-ui="month-days"]')].find((el) => el.offsetWidth), done = () => [...document.querySelectorAll('[data-ui="done"]:not([id^="m-"] *)')].find((el) => el.offsetWidth); await tap(q('[data-day="2027-05-11"]', month()), 200); await tap(q('[data-day="2027-05-14"]', month()), 200); await tap(done(), 700); ok($("stayFrom").value === "2027-05-11" && $("stayTo").value === "2027-05-14", `two dates pick a range: ${$("stayFrom").value} ${$("stayTo").value}`);
    $("rangeBox").scrollIntoView({ block: "center" }); type($("rangeFrom"), "400"); ok($("rangeBox").values.join() === "320,320", `the ends of a range don't pass each other: ${$("rangeBox").values}`); $("rangeBox").values = [100, 300]; ok($("rangeFrom").value === "100" && $("rangeTo").value === "300", "and code sets both");
    const rail = q('[data-ui="track"]:not([data-low])', $("rangeBox")).getBoundingClientRect(); await pull($("rangeBox"), 40, 0, { from: [rail.left + 18 + (rail.width - 36) * .6, rail.top + rail.height / 2] }); ok($("rangeBox").values[0] === 100 && $("rangeBox").values[1] > 330, `a finger moves the nearer one: ${$("rangeBox").values}`);
    const files = new DataTransfer(); files.items.add(new File(["a"], "one.png", { type: "image/png" })); files.items.add(new File(["b"], "two.png", { type: "image/png" })); $("shotFiles").files = files.files; $("shotFiles").dispatchEvent(new Event("change", { bubbles: true })); await wait(200); ok($("shots").files.length === 2 && last("change")[1] === "shotFiles", `files are added: ${$("shots").files.length}`); await tap(q('[data-ui="remove"]', $("shots")), 400); ok(last("remove")[1] === "shots" && last("remove")[2].index === 0, "and taken out"); $("shots").clear(); await wait(50); ok($("shots").files.length === 0, "or all at once");
    const memo = $("memo"), was = memo.value; ok(was.includes("<h3>Weekend</h3>") && was.includes("<strong>light</strong>") && !was.includes("data-ui"), "the editor gives clean text"); memo.value = '<p onclick="x()">Hi <script>1<\/script><b>you</b></p>'; ok(!/script|onclick/.test(memo.value) && memo.text.includes("Hi"), `and takes only what it knows: ${memo.value}`);
    memo.value = "<p>Milk</p>"; memo.scrollIntoView({ block: "center" }); $("memoText").focus(); getSelection().selectAllChildren($("memoText").firstElementChild); await wait(50); memo.do("bold"); ok(memo.value.includes("<strong>Milk</strong>"), `bold: ${memo.value}`); await tap(q('[data-do="check"]', memo), 100); ok(memo.value.includes("data-check"), `a checklist: ${memo.value}`); memo.do("undo"); ok(!memo.value.includes("data-check"), "and undone"); $("memoText").blur();
    // lists
    await go("lists"); measure();
    const row = $("rows").children[0]; row.open = true; await wait(700); const many = $("rows").children.length;
    await tap(q('[data-swipe="danger"]', row), 1200); ok($("rows").children.length === many - 1, "row deletes"); await tap(q('[data-ui="action"]', $("toast")), 500); ok($("rows").children[0] === row, "Undo puts it back"); ok(row.offsetHeight > 60, "and at its full height");
    const drag = $("rows").children[1], b = drag.getBoundingClientRect(), move = (t, x) => drag.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, buttons: 1, clientX: x, clientY: b.top + 30 })); drag.setPointerCapture = () => {};
    move("pointerdown", 300); for (let x = 290; x > 150; x -= 20) { move("pointermove", x); await wait(16); } move("pointerup", 150); await wait(600); ok(drag.open, "pulling opens a row"); drag.open = false;
    ok(getComputedStyle(q('[data-ui="icon"]', $("lake"))).backgroundImage.includes("svg"), "a row starts with a picture"); await tap($("water-row")); ok($("beans").checked, "a row turns the checkbox at its start");
    const names = () => [...$("songs").children].filter((el) => el.localName === "ui-row").map((el) => el.label).join(); const grip = () => q('[data-ui="grip"]', $("songs")); grip().scrollIntoView({ block: "center" }); await pull(grip(), 0, 135); await wait(500); ok(names() === "Sight reading,Rhythm drill,Warm up,Sing it back" && last("order")?.[2].to === 2, `a pull puts a thing elsewhere: ${names()}`); key(grip(), "ArrowDown"); await wait(500); ok(names().startsWith("Rhythm drill,Sight reading"), "an arrow key too"); $("songs").put(0, 3); ok(names().endsWith("Rhythm drill"), "and code");
    const first = () => q("tbody td", $("costs")).textContent; ok(first() === "Hotel Avenida", "a table starts sorted"); await tap(q("th:nth-child(1) button", $("costs"))); ok(first() === "Dinner" && last("sort")[2].column === 0, `a tap on a title sorts by words: ${first()}`); await tap(q("th:nth-child(3) button", $("costs"))); const up = last("sort")[2].down ? "Hotel Avenida" : "Tram tickets"; ok(first() === up, `and by amounts: ${first()}`); await tap(q("th:nth-child(3) button", $("costs"))); ok(first() !== up, "another tap turns it round");
    q("tbody", $("costs")).innerHTML = "<tr><td>B</td><td>1</td><td>2</td><td>3</td><td>4</td></tr><tr><td>A</td><td>1</td><td>9</td><td>3</td><td>4</td></tr>"; await wait(100); ok(first() === (last("sort")[2].down ? "A" : "B"), "new rows are sorted too");
    await tap(q("img:nth-of-type(2)", $("album")), 800); ok($("album").open && $("album").value === 1 && q('[data-screen="lists"] .top').closest("[inert]"), "a picture opens over the page"); measure(); key(document.activeElement, "ArrowRight"); await wait(600); ok($("album").value === 2, `the next one: ${$("album").value}`); const pictures = $("album").querySelectorAll(":scope>img").length; q('[data-ui="act"]', $("album")).click(); await wait(500); ok($("album").querySelectorAll(":scope>img").length === pictures - 1 && $("album").open, "its button takes one out and the next shows"); history.back(); await wait(700); ok(!$("album").open && !document.querySelector("[inert] .top"), "Back closes it");
    await tap(q('[data-ui="retry"]', $("talk")), 200); ok(last("retry")?.[2].message.textContent.includes("blue pot"), "a message is sent again"); $("write").scrollIntoView({ block: "center" }); type($("words"), "Thank you"); await wait(100); await tap(q('[data-ui="send"]', $("write")), 300); ok(last("send")?.[2].text === "Thank you" && !$("words").value && $("talk").textContent.includes("Thank you"), "a message goes from the box into the chat"); await wait(500); const newest = [...$("talk").children].findLast((el) => el.dataset.from === "me").getBoundingClientRect(); ok(newest.bottom > 0 && newest.bottom < innerHeight - 60, `and the chat shows it: ${Math.round(newest.bottom)}`); $("talk").typing = "Bo"; await wait(50); ok($("talk").textContent.includes("Bo"), "somebody types"); $("talk").typing = ""; await tap(q('[data-ui="attach"]', $("write"))); ok(last("attach")?.[1] === "write", "attach tells the app"); $("write").busy = true; await wait(50); let stopped = 0; $("write").addEventListener("stop", () => stopped++, { once: true }); await tap(q('[data-ui="send"]', $("write"))); ok(stopped === 1, "Send is Stop while an answer comes"); $("write").busy = false; await wait(2600);
    const next = $("parcel").lastElementChild; next.dataset.state = "now"; await wait(100); ok($("parcel").children.length >= 3 && !q("[data-ui] [data-ui]", next), "a timeline draws itself again");
    await tap($("reload"), 300); ok(q("ui-loader", $("busyCard")) && $("reload").closest("[inert]"), "a loader over a card shuts it off"); await wait(1500); ok(!q("ui-loader", $("busyCard")) && !$("reload").closest("[inert]"), "and lets it go"); $("toast").close(); await wait(200);
    const parts = $("help").children; await tap(parts[1].firstElementChild, 700); ok(parts[1].open && !parts[0].open && parts[0].offsetHeight < parts[0].firstElementChild.offsetHeight + 8, `accordion opens one and closes the other: ${parts[0].offsetHeight}`);
    $("tips").scrollIntoView({ block: "center" }); $("tips").value = 1; await wait(900); ok($("tips").scrollLeft > 100, "carousel moves"); $("tips").scrollTo({ left: 9999, behavior: "instant" }); await wait(300); ok($("tips").value === 2, `carousel follows a swipe: ${$("tips").value}`);
    $("openDetail").scrollIntoView({ block: "center" }); await wait(50); const y = scrollY; await tap($("openDetail"), 650); ok($("screens").value === "detail", "a screen opens on top"); history.back(); await wait(700); ok($("screens").value === "lists" && Math.abs(scrollY - y) < 400, "Back returns");
    await tap($("openDetail"), 650); await tap(q('[data-ui="back"]', $("detailTop")), 700); ok($("screens").value === "lists", "the arrow returns");
    // pop-ups
    await go("popups"); measure();
    $("openSheet").focus(); await tap($("openSheet"), 800); ok($("sheet").open && $("screens").inert, "sheet opens and shuts the page off"); measure();
    const more = q('[data-ui="more"]', $("length")); await tap(more, 400); ok($("go").textContent === "Start 30 min", "stepper in a sheet");
    more.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })); await wait(1100); more.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })); ok($("length").value > 40, "holding runs on");
    key(document, "Escape"); await wait(600); ok(!shown($("sheet")) && !$("screens").inert, "Escape closes it"); ok(document.activeElement === $("openSheet"), "focus goes back");
    await tap($("openSheet"), 700); history.back(); await wait(600); ok(!$("sheet").open && said.at(-1)[2]?.why === "back", "Back closes the sheet");
    await tap($("openSheet"), 300); $("sheet").close(); $("sheet").show(); await wait(800); ok($("sheet").open && shown($("sheet")), "close then open stays open"); document.body.click(); await wait(600); ok(!$("sheet").open, "a tap outside closes it");
    await tap($("openPeek"), 800); const near = $("near").getBoundingClientRect(); ok($("near").open && !$("screens").inert && near.top > innerHeight * .4, `a low sheet leaves the page usable: ${Math.round(near.top)}`); $("near").setAttribute("full", ""); await wait(600); ok($("near").getBoundingClientRect().top < innerHeight * .2, "and goes up"); $("near").close(); await wait(600); ok(!$("near").open && !shown($("near")), "and away");
    await tap($("retry"), 200); ok($("toast").textContent.includes("Still no"), "a notice's button works"); await tap(q('[data-ui="shut"]', $("offline")), 700); ok(!$("offline")?.checkVisibility() && last("close")[2]?.why === "button", "and its cross folds it away"); $("toast").close(); await wait(300);
    await tap(q('ui-icon-button', q('[data-screen="popups"] .top')), 800); type($("indexFind"), "tim"); await wait(100); const hits = [...$("indexList").children].filter((el) => el.checkVisibility()); ok(hits.map((el) => el.label).filter((name) => name !== "Time slots").join() === "Date and time,Timeline,Timer", `the list of all finds them: ${hits.map((el) => el.label)}`); await tap(hits.at(-1), 1500); ok($("screens").value === "data" && Math.abs($("at-ui-timer").getBoundingClientRect().top) < innerHeight, "and goes there"); await go("popups");
    await tap($("openDialog"), 600); measure(); await tap(q('[value="delete"]', $("sure")), 500); ok($("toast").textContent.includes("List deleted"), "dialog answers");
    await tap($("openToast"), 600); const t = $("toast").getBoundingClientRect(), bar = $("tabs").getBoundingClientRect(); ok(t.bottom < bar.top && t.left >= 12 && t.right <= innerWidth - 12, "toast sits above the tab bar"); $("toast").close(); await wait(300); ok(!shown($("toast")), "toast goes");
    await tap($("openMenu"), 700); measure(); await tap(q('[value="light"]', $("look")), 900); ok(document.documentElement.dataset.theme === "light" && !shown($("look")), "side menu picks and closes");
    // A sheet opened again, with lists that stayed in the page from the first time. A scripted click() passes
    // through what is inert, so these look at what is really on top.
    const again = document.createElement("div"); again.innerHTML = '<ui-sheet id="againSheet" label="Again"><ui-select label="Tea"><select id="againTea"><option value="a">Assam</option><option value="b">Oolong</option></select></ui-select><ui-date label="Day"><input id="againDay" type="date" value="2027-01-12"></ui-date><button id="againAsk">Ask</button></ui-sheet><div id="againPage"><p>Behind</p><ui-dialog id="againDialog" label="Sure?"><button value="yes">Yes</button></ui-dialog></div>'; document.body.append(...again.childNodes); await wait(50);
    const panel = (name) => [...document.querySelectorAll(name)].find((el) => el.offsetWidth), reach = (el, what) => { const b = el.getBoundingClientRect(); ok(!el.closest("[inert]") && el.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)), what); };
    for (const time of [1, 2, 3]) {
      $("againSheet").show(); await wait(700);
      await tap($("againTea"), 700); const choice = panel('[data-ui="choices"]').children[time % 2]; reach(choice, `a list in a sheet can be tapped, time ${time}`); await tap(choice, 700);
      await tap($("againDay"), 700); const day = panel('[data-ui="month-days"]').querySelector(`[data-day="2027-01-2${time}"]`); reach(day, `a month in a sheet can be tapped, time ${time}`); await tap(day, 300); await tap(panel('[data-ui="done"]'), 600);
      ok($("againSheet").open, `Done closes the date and not the sheet, time ${time}`);
      ok($("againDay").value === `2027-01-2${time}`, `and picks: ${$("againDay").value}`);
      $("againAsk").onclick = () => $("againDialog").show(); await tap($("againAsk"), 700); const yes = q('[value="yes"]', $("againDialog")); reach(yes, `a dialog that stands in the page opens over a sheet, time ${time}`); await tap(yes, 700);
      ok($("againPage").inert && $("screens").inert, "and the page is shut off again behind the sheet");
      $("againSheet").close(); await wait(600);
      ok(!$("againPage").inert && !$("screens").inert && !$("againDialog").inert, "closing the sheet leaves nothing shut off");
    }
    // Each other way out of a list and a date inside a sheet closes only that.
    $("againSheet").show(); await wait(700);
    for (const [from, name] of [["againTea", '[data-ui="choices"]'], ["againDay", '[data-ui="month-days"]']]) for (const way of ["cross", "outside", "Back"]) {
      await tap($(from), 700); const open = panel(name), cross = [...document.querySelectorAll('[data-ui-exit]')].findLast((el) => el.offsetWidth && !$("againSheet").contains(el));
      if (way === "cross") await tap(cross, 700); else { way === "outside" ? document.body.click() : history.back(); await wait(700); }
      ok(!open.checkVisibility({ visibilityProperty: true }) && $("againSheet").open && window.__uiLayers.open.length === 1, `${from}: ${way} closes it and not the sheet`); reach($(from), `and the form works after ${way}`);
    }
    $("againSheet").close(); await wait(600);
    // The layer below ends first: nothing may stay shut off.
    $("againSheet").show(); await wait(500); $("againDialog").show(); await wait(500); $("againSheet").close(); await wait(500); $("againDialog").close(); await wait(600);
    ok(!document.querySelector("body > [inert], #againPage[inert], #againDialog[inert]") && !window.__uiLayers.open.length, "closed in the other order, nothing stays shut off");
    // Three deep: the page stays shut off behind the sheet when the list and then the dialog close.
    const deep = document.createElement("ui-select"); deep.setAttribute("label", "Milk"); deep.innerHTML = '<select id="againMilk"><option>Oat</option><option>Soy</option></select>'; $("againDialog").prepend(deep); await wait(50);
    for (const first of ["list", "dialog"]) {
      $("againSheet").show(); await wait(700); $("againDialog").show(); await wait(700); await tap($("againMilk"), 700);
      if (first === "list") { await tap(panel('[data-ui="choices"]').children[1], 700); $("againDialog").close(); await wait(600); }
      else { $("againDialog").close(); await wait(600); history.back(); await wait(700); }
      ok($("againSheet").open && $("againPage").inert && $("screens").inert, `three deep, the ${first} closed first: the page stays shut off behind the sheet`);
      $("againSheet").close(); await wait(600); ok(!$("againPage").inert && !$("screens").inert && !window.__uiLayers.open.length, "and is let go with it");
    }
    // On a touch screen focus never goes back to a date or time input: iOS opens its own picker on it.
    const extra = document.createElement("div"); extra.innerHTML = '<ui-date label="Time"><input id="againAt" type="time" value="09:30"></ui-date><ui-date label="Stay"><input id="againFrom" type="date" value="2027-01-12"><input type="date" value="2027-01-14"></ui-date>'; $("againSheet").querySelector("#againAsk").before(...extra.childNodes); await wait(50);
    $("againSheet").show(); await wait(700);
    const coarse = matchMedia("(pointer:coarse)").matches;
    for (const [id, way] of [["againDay", "Done"], ["againDay", "Clear"], ["againDay", "Cancel"], ["againDay", "cross"], ["againDay", "outside"], ["againDay", "Back"], ["againAt", "Done"], ["againFrom", "Done"]]) {
      const input = $(id); input.required = way === "Cancel"; input.focus(); await tap(input, 900);
      ok(window.__uiLayers.open.length === 2, `${id} opens for ${way}`);
      const button = [...document.querySelectorAll(way === "cross" ? "[data-ui-exit]" : way === "Done" ? '[data-ui="done"]' : '[data-ui="clear"]')].findLast((el) => el.offsetWidth && !$("againSheet").contains(el));
      if (way === "outside") document.body.click(); else if (way === "Back") history.back(); else await tap(button, 0);
      await wait(700); const now = document.activeElement;
      ok(window.__uiLayers.open.length === 1 && (coarse ? !now.matches("input") && getComputedStyle(now).outlineStyle === "none" : now === input), `${id}, ${way}, ${coarse ? "touch" : "mouse"}: focus is on ${now.localName}#${now.id}`);
    }
    $("againSheet").close(); await wait(600);
    $("againSheet").remove(); $("againPage").remove();
    // Long text stays inside its box: it gets smaller, goes to two lines or ends in "…".
    const tight = document.createElement("div"); document.body.append(tight);
    const inside = (el, what) => {
      const host = el.getBoundingClientRect(), words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
      let out = el.offsetWidth > tight.clientWidth + 1 ? `is ${el.offsetWidth} wide in ${tight.clientWidth}` : "";
      for (let node; (node = words.nextNode());) {
        if (!node.textContent.trim() || !node.parentElement.checkVisibility() || node.parentElement.getBoundingClientRect().width < 2) continue;
        let cut = node.parentElement; while (cut !== el && getComputedStyle(cut).textOverflow !== "ellipsis" && getComputedStyle(cut).webkitLineClamp === "none") cut = cut.parentElement;
        range.selectNodeContents(node);
        for (const r of cut === el ? range.getClientRects() : [cut.getBoundingClientRect()]) if (r.width && (r.right > host.right + 1 || r.left < host.left - 1)) out ||= `"${node.textContent.slice(0, 20)}" passes the edge by ${Math.round(Math.max(r.right - host.right, host.left - r.left))}`;
      }
      ok(!out, `${what}: ${out}`);
    };
    const long = '<ui-stat label="Spent" value="₹1,24,500.50"></ui-stat><ui-stat label="Ridden" value="12450" unit="kilometres"></ui-stat><ui-button>Settle up with everyone now</ui-button><ui-button size="small" icon="star">Settle up with everyone in the group now and then some more words</ui-button><ui-button wide side="more">Settle up with everyone now</ui-button><ui-chip>Settle up with everyone in the group</ui-chip><ui-chip removable>Settle up with everyone in the group</ui-chip><ui-row label="A very long name of an expense that goes on and on and on for ever" note="A note that is long too, and stays on one line" value="₹1,000.00"></ui-row>';
    for (const size of ["", "22px"]) for (const width of [130, 173, 358]) {
      tight.style.cssText = `width:${width}px;${size && `--ui-text:${size};`}`; tight.innerHTML = long; await wait(400);
      for (const el of tight.children) inside(el, `${el.localName} at ${width}${size && " with large text"}`);
      for (const el of tight.querySelectorAll("ui-button,ui-chip")) ok(el.offsetHeight >= 36, `${el.localName} at ${width} keeps its height: ${el.offsetHeight}`);
      ok([...tight.querySelectorAll("ui-stat [data-ui=value],ui-stat [data-ui=unit]")].every((el) => parseFloat(getComputedStyle(el).fontSize) >= 14), `no figure is under 14px at ${width}`);
    }
    // Also inside an app's own grid, which widens to whatever its content insists on.
    for (const width of [173, 358]) {
      tight.style.cssText = `width:${width}px`; tight.innerHTML = `<div style="display:grid;gap:4px">${long}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><ui-stat label="Spent" value="₹1,24,500.50"></ui-stat><ui-stat label="Owed" value="₹1,24,500.50"></ui-stat></div></div>`; await wait(400);
      const grid = tight.firstElementChild;
      ok([...grid.children].every((el) => el.offsetWidth <= width + 1), `a grid at ${width} is not pushed wider: ${[...grid.children].map((el) => el.offsetWidth)}`);
      for (const el of grid.querySelectorAll("ui-stat,ui-button,ui-chip,ui-row")) inside(el, `${el.localName} in a grid at ${width}`);
    }
    // A short button keeps one line beside text that wants the room, also in pairs and with flex:1.
    for (const extra of ["", "flex:1"]) {
      tight.style.cssText = "width:358px"; tight.innerHTML = `<div style="display:flex;gap:12px;align-items:center"><p style="margin:0">Asha owes you 1,250 for dinner and the cab home</p><ui-button size="small" style="${extra}">Settle up</ui-button></div><div style="display:flex;gap:8px"><ui-button style="${extra}">Add expense</ui-button><ui-button style="${extra}">Settle up</ui-button><ui-button style="${extra}">Cancel</ui-button></div>`; await wait(400);
      const lined = [...tight.querySelectorAll("ui-button")].filter((el) => el.offsetHeight > 58 || el.querySelector("[data-words]"));
      const words = [...tight.querySelectorAll("ui-button")].map((el) => { const range = document.createRange(); range.selectNodeContents(el); return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size; });
      ok(!lined.length && words[0] === 1 && (extra ? true : words.every((n) => n === 1)), `a short button keeps one line ${extra}: ${words}`);
    }
    tight.style.cssText = "width:358px"; tight.innerHTML = '<div style="display:flex;gap:8px"><ui-button kind="quiet">Cancel</ui-button><ui-button wide>Save</ui-button></div>'; await wait(400);
    ok(tight.firstElementChild.scrollWidth <= 359, `a wide button makes room for its neighbour: ${tight.firstElementChild.scrollWidth}`);
    // Nothing that hides what passes its box cuts the tails off letters.
    tight.innerHTML = '<ui-row label="Gypsy jogging plan, paying quickly by the grey quay, typing yoga" value="Monthly gym, Çay"></ui-row><ui-button>Paying quickly by the grey quay, jogging gypsy yoga typing, buying shaggy grey puppies happily by day</ui-button><ui-chip>Gypsy jogging quay, paying quickly by the grey yoga studio every single joyful Friday</ui-chip>'; await wait(400);
    for (const [css, lines] of [["ui-row [data-ui=label]", 2], ["ui-row>[data-ui=value]", 1], ["ui-button>[data-words]", 2], ["ui-chip>[data-words]", 1]]) {
      const box = tight.querySelector(css), range = document.createRange(), edge = box.getBoundingClientRect(); range.selectNodeContents(box);
      const seen = [...range.getClientRects()].filter((r) => r.width).sort((a, b) => a.top - b.top).filter((r) => r.top < edge.bottom - r.height / 2);
      const cut = Math.max(...seen.map((r) => Math.max(r.bottom - edge.bottom, edge.top - r.top)));
      ok(cut <= 1.5, `${css} shows the whole of its letters: ${cut.toFixed(1)} cut`);
    }
    // A short figure stays in the middle wherever its label does.
    tight.style.cssText = "width:358px"; tight.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><ui-stat label="Owed" value="950"></ui-stat><ui-stat label="Ridden" value="12.4" unit="km"></ui-stat></div>'; await wait(400);
    for (const el of tight.firstElementChild.children) {
      if (getComputedStyle(el).textAlign !== "center") continue;
      const range = document.createRange(), box = el.getBoundingClientRect(); range.selectNodeContents(q('[data-ui="figure"]', el));
      const all = [...el.querySelectorAll('[data-ui="value"],[data-ui="unit"]')].map((one) => one.getBoundingClientRect()).filter((r) => r.width);
      const off = (Math.min(...all.map((r) => r.left)) + Math.max(...all.map((r) => r.right))) / 2 - (box.left + box.width / 2);
      ok(Math.abs(off) < 3, `a short figure is centred on its label: ${Math.round(off)}`);
    }
    tight.style.cssText = "width:200px"; tight.innerHTML = '<div style="display:flex;gap:8px;overflow:auto"><ui-chip>This week</ui-chip><ui-chip>Next week</ui-chip><ui-chip>Some time later</ui-chip></div>'; await wait(400);
    ok(!tight.querySelector("[data-words]") && tight.firstElementChild.scrollWidth > 200, "chips in a row that scrolls sideways keep their words");
    tight.style.cssText = "width:358px"; tight.innerHTML = '<ui-row label="Tea"></ui-row><ui-row label="A very long name of an expense that goes on and on and on for ever"></ui-row><ui-button>Go</ui-button><ui-chip>Go</ui-chip><ui-stat label="Spent" value="12"></ui-stat>'; await wait(400);
    const [short, tall] = tight.querySelectorAll("ui-row"), lines = (el) => Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight));
    ok(lines(q('[data-ui="label"]', tall)) === 2 && lines(q('[data-ui="label"]', short)) === 1, "a long label takes two lines");
    ok(!tight.querySelector("[data-words]") && !q("[data-ui=value]", tight.querySelector("ui-stat")).style.fontSize, "short words are left as they are");
    const press = tight.querySelector("ui-button"); let from; press.addEventListener("click", (e) => { from = e.target; });
    press.textContent = "Settle up with everyone in the group now and then some more words, and after that still more of them"; await wait(200); await tap(press); ok(from === press && !!press.querySelector("[data-words]"), "new long words are fitted, and a tap still arrives at the button");
    // A box that doesn't scroll itself lets the page scroll under a finger.
    tight.innerHTML = '<ui-refresh><p>One</p></ui-refresh><ui-refresh style="--ui-refresh-height:200px"><p>One</p></ui-refresh><ui-refresh style="height:100px"><p style="height:300px">One</p></ui-refresh>'; await wait(300);
    if (customElements.get("ui-refresh")) {
    const keeps = [...tight.children].map((el) => getComputedStyle(el).overscrollBehaviorY);
    ok(keeps.join() === "auto,contain,contain", `only a box that scrolls keeps the swipe: ${keeps}`);
    }
    tight.remove();
    // data
    await go("data"); await wait(900); measure();
    await tap(q('[data-ui="bar"]', $("bars")), 500); ok($("bars").selected === 0 && q('[data-ui="number"]', $("bars")).textContent === "32", "bar picks");
    if (q('[data-ui="dots"]', $("bars"))) {
      // Beads under and over a goal's line, at an even goal and at an odd one: none may lie on the line.
      const bars = $("bars"), had = bars.getAttribute("goal");
      const cut = () => {
        const plot = q('[data-ui="plot"]', bars).getBoundingClientRect(), line = q('[data-ui="goal"]', bars).getBoundingClientRect(), y = line.top + line.height / 2;
        return [...bars.querySelectorAll('[data-ui="dots"] path')].some((path) => {
          const style = getComputedStyle(path), half = parseFloat(style.strokeWidth) / 2, step = parseFloat(style.strokeDasharray.split(/[ ,]+/)[1]);
          return [...(path.getAttribute("d") || "").matchAll(/M[\d.-]+ ([\d.-]+)(?:v([\d.-]+))?/g)].some(([, from, up]) => Array.from({ length: up ? Math.round(-up / step) + 1 : 1 }, (_, k) => plot.top + +from - k * step).some((at) => Math.abs(at - y) < half + 1));
        });
      };
      for (const goal of ["30", "37", "19.5"]) { bars.setAttribute("goal", goal); await wait(80); ok(!cut(), `a goal of ${goal} has its line between the beads`); }
      bars.setAttribute("goal", had);
    }
    await tap(q('[data-ui="bar"]', $("line")), 500); ok($("line").selected === 0, "point picks");
    const full = getComputedStyle(q('[data-ui="fill"]', $("packing"))).getPropertyValue("--_r"); ok(parseFloat(full) > 32 && parseFloat(full) < 34, `progress stands at two thirds: ${full}`);
    await tap($("drink"), 400); ok($("water").textContent.includes("6"), "ring fills");
    await tap(q('[data-day="2026-12-12"]', $("days"))); ok($("days").value === "2026-12-12", "day picks"); await tap(q('[data-ui="month-turn"]:last-child', $("days"))); ok($("days").month === "2027-01", "month turns");
    await tap(q('[data-ui="column"]', $("power")), 400); ok($("power").selected === 0 && $("power").textContent.includes("132"), `bars on top of each other add up: ${$("power").selected}`); $("twoLines").values = [[1, 2, 3], [3, 2, 1]]; await wait(50); ok($("twoLines").textContent.includes("High"), "two lines take new numbers from code");
    await tap(q("button:nth-child(2)", $("spent")), 400); ok($("spent").selected === 1 && $("spent").textContent.includes("19%"), `a part of the donut is chosen: ${$("spent").selected}`);
    ok($("move").textContent.includes("420") && $("storage").textContent.includes("73"), "rings and bars of several parts say their numbers");
    ok($("nights").querySelectorAll('[data-ui="month-days"] button').length > 27, "a month for a range"); await tap(q('[data-day="2027-06-20"]', $("nights")), 100); await tap(q('[data-day="2027-06-03"]', $("nights")), 100); ok($("nights").from === "2027-06-03" && $("nights").to === "2027-06-20", `picks from and to: ${$("nights").from} ${$("nights").to}`);
    ok($("may").querySelectorAll('[data-ui="month-days"] i').length >= 3, "events lie under the days");
    await tap(q('[data-day="2027-05-06"]', $("seven"))); ok($("seven").value === "2027-05-06", "a week picks a day"); $("seven").week = "2027-06-01"; await wait(600); ok(q('[data-day="2027-06-01"]', $("seven")) && $("seven").value === "2027-05-06", "and turns by code");
    let meeting = 0; $("agenda").querySelector("button").addEventListener("click", () => meeting++, { once: true }); await tap($("agenda").querySelector("button")); ok(meeting === 1, "an event in the day plan is the app's own button"); const [a, c] = $("agenda").querySelectorAll('button[data-start="09:00"],button[data-start="10:00"]'), l = a.getBoundingClientRect(), r = c.getBoundingClientRect(); ok(l.right <= r.left + 1, "two at a time stand side by side"); ok(Math.abs(l.top - r.top) > 40, "at their own times");
    await tap(q('[data-ui="go"]', $("tea")), 1300); ok($("tea").running && $("tea").left < 180 && $("tea").left > 177, `a countdown runs: ${$("tea").left}`); await tap(q('[data-ui="go"]', $("tea")), 100); const rest = $("tea").left; await wait(300); ok(!$("tea").running && $("tea").left === rest, "and pauses"); $("tea").elapsed = 179.7; $("tea").start(); await wait(700); ok(last("done")?.[1] === "tea", "and tells when it is over"); $("tea").reset(); $("laps").start(); await wait(300); await tap(q('[data-ui="lap"]', $("laps")), 100); ok(last("lap")?.[2].total > 0, "a stopwatch notes laps"); $("laps").reset(); $("toast").close();
    // the ways apps add components: from a template, as a copy, and through innerHTML
    const box = document.createElement("div"); q('[data-screen="data"] .page').append(box); const heard = []; const hear = (where, type) => $(where).addEventListener(type, () => heard.push(type));
    hear("screens", "screen"); hear("screens", "close"); type($("title"), "Typed"); ok(!heard.length, "typing doesn't reach the screens' own event");
    box.innerHTML = "<template><ui-row></ui-row></template>"; const one = box.firstChild.content.cloneNode(true).firstChild; one.label = "Read"; box.append(one); ok(one.textContent.includes("Read"), "a row from a template takes a label set first"); one.label = "More"; ok(one.textContent.includes("More"), "and one set later");
    const bare = { row: 'label="Tea"', field: 'label="Tea"', dialog: 'label="Tea"', stepper: 'value="2"', chart: 'values="1,2"', calendar: "", ring: 'value="1"' };
    const kids = { row: "<button data-swipe>Go</button>", field: "<input>", dialog: '<button value="a">Yes</button>' };
    for (const name in bare) {
      box.innerHTML = `<ui-${name} ${bare[name]}>${kids[name] || ""}</ui-${name}>`; await wait(20); const n = box.querySelectorAll("*").length;
      box.innerHTML += " "; await wait(20); ok(box.querySelectorAll("*").length === n, `${name} added again through innerHTML is drawn once`);
      if (kids[name]) { box.firstChild.innerHTML = kids[name]; await wait(20); ok(box.querySelectorAll("*").length === n && box.textContent.includes("Tea"), `${name} keeps its parts when its innerHTML changes`); }
    }
    const log = console.error, errors = []; console.error = (...text) => errors.push(text.join(" "));
    box.innerHTML = '<ui-select label="Tea"></ui-select>'; await wait(20); console.error = log; ok(errors.length === 1 && errors[0].includes("<ui-select> needs its own <select>"), `a missing select is reported: ${errors}`);
    const later = document.createElement("select"); later.innerHTML = "<option>Oolong</option>"; box.firstChild.append(later); await wait(20); ok(box.textContent.includes("Tea"), "and it starts when the select comes");
    box.innerHTML = '<ui-field label="Tea"><input id="oldTea"></ui-field>'; await wait(20); box.querySelector("input").replaceWith(Object.assign(document.createElement("input"), { id: "newTea" })); await wait(20); ok(q("label", box).htmlFor === "newTea", "a field takes a new input");
    const words = '<select><option value="a">A</option><option value="b">B</option></select>'; box.innerHTML = `<ui-select label="Tea">${words}</ui-select>`; await wait(20); box.firstChild.addEventListener("change", (e) => { e.currentTarget.innerHTML = words; });
    await tap(q("select", box), 700); await tap([...document.querySelectorAll('[data-ui="choices"]')].find((el) => el.offsetWidth).children[1], 900); ok(!window.__uiLayers.open.length && !$("screens").inert, "a select the app writes again on change lets the page go");
    ok(q('[data-screen="lists"]').style.minHeight === "90vh", "screens leave the app's own styles alone");
    box.innerHTML = '<ui-menu><button>Open</button><button value="a">A</button></ui-menu>'; await wait(20); box.firstChild.innerHTML = '<button>Open</button><button value="b">B</button><button value="c">C</button>'; await wait(20); ok(box.querySelectorAll('[data-ui="menu-list"] button').length === 2, "a menu takes new items"); box.remove();
    await go("popups"); await wait(900);
    const moving = document.getAnimations().filter((a) => a.effect.target.checkVisibility?.()); ok(moving.length === 0, `nothing moves at rest: ${moving.map((a) => a.effect.target.dataset.ui || a.effect.target.localName)}`);
    ok(window.__uiLayers.open.length === 0, "nothing is left open");
  } catch (e) { bad++; out.push(`FAIL stopped: ${e.stack}`); }
  out.push(`${count - bad} of ${count} fine. Small tap areas: ${[...small].join(", ") || "none"}`);
  return out.join("\n");
})().then((text) => { console.log(text); return text; });
