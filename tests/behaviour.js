// Taps through gallery/scenes/everything.html the way Banava's own checks would, and prints a list of results.
// Run it in a browser: bundle the scene (see README), open it, paste this file into the console.
// Reload the page before you run it again.
(async () => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), $ = (id) => document.getElementById(id), out = [];
  const q = (s, el = document) => el.querySelector(s);
  const ok = (yes, what) => { if (!yes) bad++; count++; if (!yes) out.push(`FAIL ${what}`); };
  let bad = 0, count = 0;
  const said = [];
  for (const type of ["change", "screen", "slide", "section", "open", "close", "swipe", "remove", "month", "action", "back"]) document.addEventListener(type, (e) => said.push([type, e.target.id || e.target.localName, e.detail]), true);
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
      const more = Math.max(0, ...[after, before].map((s) => s.position === "absolute" && s.content !== "none" ? parseFloat(s.height) || 0 : 0));
      if (box.width && Math.max(box.height, more) < 43 && !el.closest("ui-checkbox,ui-switch,ui-row")) small.add(`${el.closest("[id]")?.id}/${el.dataset.ui || el.localName} ${Math.round(box.height)}`);
    }
    ok(document.documentElement.scrollWidth <= innerWidth, `sideways scroll on ${$("screens").value}: ${document.documentElement.scrollWidth}`);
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
    // forms
    await go("forms"); ok($("screens").value === "forms" && scrollY === 0, "tab moves to its screen, at the top"); ok($("add").offsetWidth === 0, "floating button can be hidden"); measure();
    for (const id of ["title", "mail", "note", "find", "volume"]) { const el = $(id); el.scrollIntoView({ block: "center" }); const b = el.getBoundingClientRect(); ok(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === el, `${id} is on top`); }
    type($("title"), "Tent"); await wait(400); ok($("titleField").hasAttribute("data-full"), "label lifts"); $("title").value = ""; ok(!$("titleField").hasAttribute("data-full"), "label comes back when code clears it");
    type($("mail"), "a@b"); ok(!$("mailField").error, "error clears");
    type($("find"), "soup"); await wait(300); await tap(q('[data-ui="clear"]', $("find").parentElement)); ok($("find").value === "", "search clears"); $("find").value = "tea"; ok($("find").parentElement.hasAttribute("data-full"), "search shows a value set by code"); $("find").value = ""; ok(!$("find").parentElement.hasAttribute("data-full"), "and one cleared by code");
    await tap($("list"), 700); const list = q('[data-ui="choices"]'); ok(shown(list), "select opens"); await tap(list.children[2], 700); ok($("list").value === "trip" && !shown(list.parentElement), "select picks");
    await tap($("day"), 700); await tap(q('[data-ui="month-days"] [data-day="2027-01-20"]'), 400); ok(shown(q('[data-ui="done"]')), "a tapped day leaves the panel open"); await tap(q('[data-ui="done"]'), 600); ok($("day").value === "2027-01-20", `date picks: ${$("day").value}`);
    await tap($("at"), 900); const wheel = [...document.querySelectorAll('[data-ui="wheel"]')].filter((el) => el.offsetWidth); ok(wheel.length >= 2 && wheel[0].scrollTop > 0, "time wheels stand at the time"); wheel[0].scrollTop += 44; await wait(400); await tap([...document.querySelectorAll('[data-ui="done"]')].find((el) => el.offsetWidth), 600); ok($("at").value === "19:30", `time picks: ${$("at").value}`);
    await tap($("bread")); ok($("bread").checked, "checkbox ticks"); await tap(q("button", $("bread"))); ok(!$("bread").checked, "checkbox by its box");
    await tap(q('[value="hard"]', $("plan"))); ok($("plan").value === "hard", "radio picks");
    await tap($("night")); ok($("night").checked, "switch"); await tap($("night").closest("ui-row")); ok(!$("night").checked, "row turns its switch");
    type($("volume"), "75"); ok($("volumeBox").textContent.includes("75%"), "slider shows its value");
    await tap(q('[data-ui="more"]', $("guests")), 400); ok($("guests").value === 5, "stepper steps");
    // lists
    await go("lists"); measure();
    const row = $("rows").children[0]; row.open = true; await wait(700); const many = $("rows").children.length;
    await tap(q('[data-swipe="danger"]', row), 1200); ok($("rows").children.length === many - 1, "row deletes"); await tap(q('[data-ui="action"]', $("toast")), 500); ok($("rows").children[0] === row, "Undo puts it back"); ok(row.offsetHeight > 60, "and at its full height");
    const drag = $("rows").children[1], b = drag.getBoundingClientRect(), move = (t, x) => drag.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, buttons: 1, clientX: x, clientY: b.top + 30 })); drag.setPointerCapture = () => {};
    move("pointerdown", 300); for (let x = 290; x > 150; x -= 20) { move("pointermove", x); await wait(16); } move("pointerup", 150); await wait(600); ok(drag.open, "pulling opens a row"); drag.open = false;
    const parts = $("help").children; await tap(parts[1].firstElementChild, 700); ok(parts[1].open && !parts[0].open && parts[0].offsetHeight < 62, `accordion opens one and closes the other: ${parts[0].offsetHeight}`);
    $("tips").scrollIntoView({ block: "center" }); $("tips").value = 1; await wait(900); ok($("tips").scrollLeft > 100, "carousel moves"); $("tips").scrollTo({ left: 9999, behavior: "instant" }); await wait(300); ok($("tips").value === 2, `carousel follows a swipe: ${$("tips").value}`);
    const y = scrollY; await tap($("openDetail"), 650); ok($("screens").value === "detail", "a screen opens on top"); history.back(); await wait(700); ok($("screens").value === "lists" && Math.abs(scrollY - y) < 400, "Back returns");
    await tap($("openDetail"), 650); await tap(q('[data-ui="back"]', $("detailTop")), 700); ok($("screens").value === "lists", "the arrow returns");
    // pop-ups
    await go("popups"); measure();
    $("openSheet").focus(); await tap($("openSheet"), 800); ok($("sheet").open && $("screens").inert, "sheet opens and shuts the page off"); measure();
    const more = q('[data-ui="more"]', $("length")); await tap(more, 400); ok($("go").textContent === "Start 30 min", "stepper in a sheet");
    more.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })); await wait(1100); more.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })); ok($("length").value > 40, "holding runs on");
    key(document, "Escape"); await wait(600); ok(!shown($("sheet")) && !$("screens").inert, "Escape closes it"); ok(document.activeElement === $("openSheet"), "focus goes back");
    await tap($("openSheet"), 700); history.back(); await wait(600); ok(!$("sheet").open && said.at(-1)[2]?.why === "back", "Back closes the sheet");
    await tap($("openSheet"), 300); $("sheet").close(); $("sheet").show(); await wait(800); ok($("sheet").open && shown($("sheet")), "close then open stays open"); document.body.click(); await wait(600); ok(!$("sheet").open, "a tap outside closes it");
    await tap($("openDialog"), 600); measure(); await tap(q('[value="delete"]', $("sure")), 500); ok($("toast").textContent.includes("List deleted"), "dialog answers");
    await tap($("openToast"), 600); const t = $("toast").getBoundingClientRect(), bar = $("tabs").getBoundingClientRect(); ok(t.bottom < bar.top && t.left >= 12 && t.right <= innerWidth - 12, "toast sits above the tab bar"); $("toast").close(); await wait(300); ok(!shown($("toast")), "toast goes");
    await tap($("openMenu"), 700); measure(); await tap(q('[value="light"]', $("look")), 900); ok(document.documentElement.dataset.theme === "light" && !shown($("look")), "side menu picks and closes");
    // data
    await go("data"); await wait(900); measure();
    await tap(q('[data-ui="bar"]', $("bars")), 500); ok($("bars").selected === 0 && q('[data-ui="number"]', $("bars")).textContent === "32", "bar picks");
    await tap(q('[data-ui="bar"]', $("line")), 500); ok($("line").selected === 0, "point picks");
    const full = getComputedStyle(q('[data-ui="fill"]', $("packing"))).getPropertyValue("--_r"); ok(parseFloat(full) > 32 && parseFloat(full) < 34, `progress stands at two thirds: ${full}`);
    await tap($("drink"), 400); ok($("water").textContent.includes("6"), "ring fills");
    await tap(q('[data-day="2026-12-12"]', $("days"))); ok($("days").value === "2026-12-12", "day picks"); await tap(q('[data-ui="month-turn"]:last-child', $("days"))); ok($("days").month === "2027-01", "month turns");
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
