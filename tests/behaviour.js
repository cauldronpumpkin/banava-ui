// Taps through gallery/scenes/practice.html the way Banava's own checks would, and returns a list of results.
// Run it in the page: open the scene, paste this file into the browser's console, and read what it prints.
// Reload the page before you run it again, because it deletes a row.
(async()=>{
 const S=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),out=[];
 const ok=(c,w)=>out.push((c?"ok   ":"FAIL ")+w);
 const press=el=>{const r=el.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerId:1,isPrimary:true};el.dispatchEvent(new PointerEvent("pointerdown",o));el.dispatchEvent(new PointerEvent("pointerup",o));el.click()};
 const seen=el=>{el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect();const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return h&&(h===el||el.contains(h)||h.contains(el))};
 const ev=[];for(const t of["change","open","close","swipe"])document.addEventListener(t,e=>ev.push([t,e.target.id||e.target.localName,e.detail]));
 try{
 // segments
 const m=q('#range button[value="month"]');ok(seen(m),"segment can be tapped");press(m);await S(60);ok(q("#range").value==="month"&&ev.at(-1)[0]==="change","segment changes and tells");
 ok(document.querySelectorAll('#minutes [data-ui="bar"]').length===4,"chart redraws with the new range");
 q("#range").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));await S(60);ok(q("#range").value==="week","segments follow arrow keys");
 // chart
 const b=q('#minutes [data-ui="bar"]');ok(seen(b),"bar can be tapped");press(b);await S(500);ok(q("#minutes").selected===0&&q('#minutes [data-ui="number"]').textContent==="32","bar selects, figure reads "+q('#minutes [data-ui="number"]').textContent);
 // switch
 const n0=ev.length;press(q("#remind"));await S(50);ok(q("#remind").checked===false,"switch turns off by its own tag");ok(ev.length===n0+1,"switch tells once");
 press(q("#remind button"));await S(50);ok(q("#remind").checked===true,"switch turns on by its button");
 press(q("#remind").closest("ui-row"));await S(50);ok(q("#remind").checked===false,"row tap turns its switch");press(q("#remind"));
 // tabs
 const t=q('#tabs button[value="progress"]');ok(seen(t),"tab can be tapped");press(t);await S(50);ok(q("#tabs").value==="progress"&&t.getAttribute("aria-current")==="page","tab changes");press(q('#tabs button[value="today"]'));
 // sheet
 q("#start").focus();press(q("#start"));await S(900);ok(q("#session").open,"sheet opens");
 ok(seen(q("#go")),"button in the sheet can be tapped");ok(q("main").inert===true,"page behind is out of reach");
 const more=q('#length [data-ui="more"]');press(more);await S(450);ok(q("#length").value===30&&q('#length [data-ui="figure"]').textContent==="30","stepper steps to "+q("#length").value);
 ok(q("#go").textContent==="Start 30 min"&&getComputedStyle(q("#go"),"::before").content!=="none","button keeps its icon after new words");
 more.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:1}));await S(1100);more.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1}));const held=q("#length").value;more.click();await S(400);ok(held>40&&q("#length").value===held,"holding runs on, to "+held);
 document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));await S(700);ok(!q("#session").open&&getComputedStyle(q("#session")).display==="none","Escape closes the sheet");
 ok(q("main").inert===false,"page is back in reach");ok(ev.at(-1)[2]?.why==="escape","close says why: "+ev.at(-1)[2]?.why);ok(document.activeElement===q("#start"),"focus goes back to the button");
 press(q("#start"));await S(700);history.back();await S(700);ok(!q("#session").open&&ev.at(-1)[2]?.why==="back","Back closes the sheet");
 press(q("#start"));await S(300);q("#session").close();q("#session").show();await S(900);ok(q("#session").open&&getComputedStyle(q("#session")).display==="block","close then open at once stays open");
 document.body.click();await S(700);ok(!q("#session").open,"tap outside closes");
 // button
 q("#start").disabled=true;let hit=0;q("#start").addEventListener("click",()=>hit++);q("#start").click();ok(hit===0&&!q("#session").open,"disabled button does nothing");q("#start").disabled=false;
 // row
 const row=q("#pieces ui-row");row.open=true;await S(700);const del=row.querySelector('[data-swipe="danger"]');ok(seen(del),"delete shows and can be tapped");
 q("#pieces").children[1].open=true;await S(600);ok(!row.open,"opening one row closes the other");q("#pieces").children[1].open=false;row.open=true;await S(600);const c=q("#pieces").children.length;press(del);await S(800);ok(q("#pieces").children.length===c-1,"delete closes the gap");
 const r2=q("#pieces ui-row"),bx=r2.getBoundingClientRect(),pe=(t,x)=>r2.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,buttons:1,clientX:x,clientY:bx.top+30}));r2.setPointerCapture=()=>{};
 pe("pointerdown",300);for(let x=290;x>150;x-=20){pe("pointermove",x);await S(16)}pe("pointerup",150);await S(600);ok(r2.open,"dragging a row opens it");r2.open=false;
 // size
 const small=[...document.querySelectorAll("button,[role=button]")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&getComputedStyle(e).visibility!=="hidden"&&(r.height<40)}).map(e=>e.localName+"."+(e.dataset.ui||e.value||e.id)+" "+Math.round(e.getBoundingClientRect().height));ok(true,"under 40 px tall: "+small.join(", "));
 ok(document.documentElement.scrollWidth<=innerWidth,"no sideways scroll");
 await S(600);ok(document.getAnimations().length===0,"nothing moves at rest ("+document.getAnimations().length+")");
 }catch(e){out.push("FAIL threw "+e.stack)}
 return out.join("\n")})().then((text) => { console.log(text); return text; })
