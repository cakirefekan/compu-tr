// node --experimental-websocket bim/tests/bench/annot.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// P2a annotation (K13, K14, K15, K17) done through the interface: notes (one click, a box), turned, moved, aligned,
// with leaders; a text type chosen, duplicated, renamed and resized; model text; tags by category, Tag all, room tags,
// a door's and a room's number typed in their tags; each kind of dimension, a typed value, a lock and EQ, dimension
// types, witness lines added, moved and deleted; detail lines, a filled and a masking region, a detail component and
// insulation in a drafting view. Every check's name starts with its objective. Without an address, a php server of
// its own on port 8329.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); })()`;
await check("annot", async ({ run, ok, shot, click, at, key, type, st, tool, mode, ids, send }) => {
  const S = (js) => run(`(() => { const { S, VM, M, A, project, ev } = bimTest, p = project(); return ${js}; })()`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const el = (id) => S(`JSON.parse(JSON.stringify(M.element(p, "${id}")))`);
  const newest = (cat) => S(`(p.elements.filter(e => e.category === "${cat}").at(-1) || {}).id || null`);
  const drag = async (from, to) => {
    const a = await run(`bimTest.plan.toScreen([${from}])`), b = await run(`bimTest.plan.toScreen([${to}])`);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a.x, y: a.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: a.x, y: a.y, button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 5; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a.x + (b.x - a.x) * i / 5, y: a.y + (b.y - a.y) * i / 5, button: "left", buttons: 1 }); await sleep(20); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b.x, y: b.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(120);
  };
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await click(`[data-view="plan"]`); await sleep(80);
  await view(300, 200, 0.6);
  // walls round a 6 x 4 m room, a door, a window, a room (without its tag: tags come later)
  await tool("wall"); await mode("rect"); await at(0, 0); await at(600, 400);
  const walls = await ids("wall");
  await tool("door"); await at(150, 0);
  await tool("window"); await at(600, 200);
  await tool("room"); await run(`document.querySelector('#tool-options input[data-key="roomTag"]').click()`); await at(300, 250);
  await tool("select");
  const [door] = await ids("door"), [win] = await ids("window"), [room] = await ids("room");
  ok(!!door && !!win && !!room && (await ids("tag")).length === 0, "the walls, a door, a window and an untagged room");

  // ---- K13.a notes
  await tool("text");
  await run(set(`#tool-options textarea[data-key="annot-text"]`, "Duvar yeniden örülecek"));
  await at(100, 300);
  const n1 = await newest("text");
  ok(!!n1 && (await el(n1)).values.text === "Duvar yeniden örülecek" && (await el(n1)).geom.width === 0, "K13.a: a note placed with one click");
  ok(await run(`!!document.querySelector('#plan-svg [data-id="${n1}"] text')`), "K13.a: the note is drawn in the plan");
  await mode("box"); await at(100, 150); await at(200, 100);
  const n2 = await newest("text");
  ok(n2 !== n1 && (await el(n2)).geom.width > 0 && (await S(`(bimTest.plan.drawing().items.find(i => i.el === "${n2}" && i.text) || {text: {lines: []}}).text.lines.length`)) >= 2, "K13.a: a note in a box (two corners) wraps at the box's width");
  await tool("select"); await at(100, 300);
  ok((await st()).sel[0] === n1, "K13.a: the note selected");
  await type(`[data-block="instance"] input[data-key="rotation"]`, "30");
  ok((await el(n1)).values.rotation === 30, "K13.a: the note turned by its rotation");
  await type(`[data-block="annot"] input[data-key="note-width"]`, "25");
  ok((await el(n1)).geom.width === 25, "K13.a: the box's width typed: the note now wraps");
  await type(`[data-block="instance"] input[data-key="rotation"]`, "0");
  const a0 = (await el(n1)).geom.at;
  await drag(a0, [a0[0] + 50, a0[1] - 20]);
  const a1 = (await el(n1)).geom.at;
  ok(Math.abs(a1[0] - a0[0] - 50) < 6 && Math.abs(a1[1] - a0[1] + 20) < 6, "K13.a: the note dragged by its handle", JSON.stringify([a0, a1]));
  const w0 = (await el(n1)).geom.width, hs = await S(`[...document.querySelectorAll('#plan-svg [data-handle]')].length`);
  ok(hs === 3, "K13.a: a note has handles to move, widen and turn it", hs);
  const wh = await run(`(() => { const r = document.querySelectorAll('#plan-svg [data-handle]')[1].getBoundingClientRect(); return bimTest.plan.toView(r.left + r.width / 2, r.top + r.height / 2); })()`);
  await drag(wh, [wh[0] + 60, wh[1]]);
  ok((await el(n1)).geom.width > w0 + 3, "K13.a: the box made wider by its handle", (await el(n1)).geom.width);
  await tool("modeltext"); await run(set(`#tool-options textarea[data-key="annot-mtext"]`, "GİRİŞ")); await at(300, -150);
  const mt = await newest("modeltext");
  ok(!!mt && (await el(mt)).values.text === "GİRİŞ" && (await run(`!!document.querySelector('#plan-svg [data-id="${mt}"] text')`)), "K13.a: model text placed on the level, drawn in its plan");

  // ---- K13.b, K13.c text types
  await tool("text"); await mode("note");
  const t35 = await S(`p.families.find(f => f.libraryId === "sys.text").types.find(t => t.name === "type.text.35").id`);
  await run(set(`#tool-options select[data-key="placeType"]`, t35));
  await at(400, 300);
  const n3 = await newest("text");
  ok((await el(n3)).type === t35, "K13.b: a note placed with the text type chosen in the strip");
  await tool("select"); await at(400, 300);
  const t25 = await S(`p.families.find(f => f.libraryId === "sys.text").types.find(t => t.name === "type.text.25").id`);
  await run(set(`#props select[data-key="type"]`, t25)); await sleep(80);
  ok((await el(n3)).type === t25, "K13.b: the note's text type changed in the properties");
  await click(`#props [data-act="edit-type"]`);
  await click(`#type-editor [data-act="duplicate"]`);
  await type(`#type-editor input[data-key="typeName"]`, "Başlık 5 mm");
  await click(`#type-editor [data-act="name-ok"]`).catch(() => {});
  await type(`#type-editor label[data-key="size"] input`, "5");
  await run(set(`#type-editor label[data-key="font"] select`, "serif"));
  await click(`#type-editor [data-act="apply"]`); await sleep(100);
  const dup = await S(`(p.families.find(f => f.libraryId === "sys.text").types.find(t => t.name === "Başlık 5 mm") || {}).id || null`);
  ok(!!dup && (await S(`bimTest.ev().typeValues("${dup}").size`)) === 5 && (await S(`bimTest.ev().typeValues("${dup}").font`)) === "serif", "K13.c: a text type duplicated, named, its size and font changed", dup);
  if (dup) { await run(set(`#props select[data-key="type"]`, dup)); await sleep(80); }
  ok((await el(n3)).type === dup && (await S(`bimTest.plan.drawing().items.find(i => i.el === "${n3}" && i.text).text.size`)) === 5, "K13.c: the note takes the new type: 5 mm on paper");
  await click(`#props [data-act="edit-type"]`); await click(`#type-editor [data-act="rename"]`);
  await type(`#type-editor input[data-key="typeName"]`, "Başlık (5 mm)");
  await click(`#type-editor [data-act="name-ok"]`).catch(() => {});
  await click(`#type-editor [data-act="apply"]`).catch(() => {}); await sleep(80);
  ok((await S(`M.type(p, "${dup}").name`)) === "Başlık (5 mm)", "K13.c: the text type renamed");

  // ---- K13.d leaders
  await tool("text"); await click(`[data-annot-opt="leader-one"]`);
  await run(set(`#tool-options textarea[data-key="annot-text"]`, "Pencere değişecek"));
  await at(560, 200); await at(450, 150);
  const n4 = await newest("text");
  ok((await el(n4)).geom.leaders.length === 1 && Math.abs((await el(n4)).geom.leaders[0].pts[0][0] - 560) < 3, "K13.d: a note with a one-segment leader to the window");
  await click(`[data-annot-opt="leader-none"]`);
  await tool("select"); await run(`bimTest.select(["${n1}"])`);
  await tool("leader"); await mode("two"); await at(60, 360); await at(20, 390);
  ok((await el(n1)).geom.leaders.length === 1 && (await el(n1)).geom.leaders[0].kind === "two", "K13.d: a two-segment leader added to a selected note");
  ok(await run(`document.querySelectorAll('#plan-svg [data-id="${n1}"] .leader').length === 1`), "K13.d: the leader is drawn");
  await tool("select"); await run(`bimTest.select(["${n1}"])`); await sleep(60);
  await click(`[data-block="annot"] [data-act="remove-leader"]`);
  ok((await el(n1)).geom.leaders.length === 0, "K13.d: the leader removed from the properties");

  // ---- K13.e alignment
  await run(set(`[data-block="instance"] select[data-key="hAlign"]`, "center")); await sleep(60);
  await run(set(`[data-block="instance"] select[data-key="vAlign"]`, "bottom")); await sleep(60);
  ok((await el(n1)).values.hAlign === "center" && (await el(n1)).values.vAlign === "bottom", "K13.e: horizontal and vertical alignment set");
  ok((await run(`document.querySelector('#plan-svg [data-id="${n1}"] text').getAttribute("text-anchor")`)) === "middle", "K13.e: the note is drawn centred");
  await shot("notes");

  // ---- K14.a tag by category
  await tool("tag"); await at(150, 0);
  const tg = await newest("tag");
  ok(!!tg && (await el(tg)).geom.host === door, "K14.a: the door tagged by clicking it");
  ok((await run(`document.querySelector('#plan-svg [data-id="${tg}"] text').textContent`)) === "1", "K14.a: the tag shows the door's mark");
  await click(`[data-annot-opt="orientation-vertical"]`); await run(`document.querySelector('#tool-options input[data-key="annot-tagLeader"]').click()`); await sleep(60);
  await at(600, 200);
  const tw = await newest("tag");
  ok((await el(tw)).geom.host === win && (await S(`bimTest.ev().values("${tw}").orientation`)) === "vertical" && (await S(`bimTest.ev().values("${tw}").leader`)) === true, "K14.a: the window tagged vertically with a leader");
  await click(`[data-annot-opt="orientation-horizontal"]`); await run(`document.querySelector('#tool-options input[data-key="annot-tagLeader"]').click()`);
  await tool("tag"); await at(0, 200);
  ok((await S(`S.notice && S.notice.kind`)) === "error" && (await ids("tag")).length === 2, "K14.a: a wall cannot be tagged before its tag family is loaded");

  // ---- K14.b tag all
  await tool("select");
  await run(`bimTest.tools.setTool("door")`); await at(450, 400); await run(`bimTest.tools.setTool("select")`);
  const door2 = (await ids("door"))[1];
  await tool("tagall");
  ok(await run(`document.getElementById("annot").open`), "K14.b: the Tag all dialog opens");
  await run(`document.querySelector('[data-load-tag="wall"]').click()`); await sleep(100);
  await run(`(() => { const x = document.querySelector('[data-tagall-cat="room"]'); if (x.checked) x.click(); })()`);
  await click(`[data-act="annot-ok"]`); await sleep(120);
  const hosts = await S(`p.elements.filter(e => e.category === "tag").map(e => e.geom.host)`);
  ok(hosts.includes(door2) && walls.every(w => hosts.includes(w)) && hosts.filter(h => h === door).length === 1, "K14.b: Tag all tagged the untagged doors and the walls (the wall tag loaded from the dialog), the tagged door once");
  ok(!hosts.includes(room), "K14.b: rooms were not asked for");

  // ---- K14.c room tags
  await tool("roomtag"); await at(300, 200);
  const rt = await newest("tag");
  ok((await el(rt)).geom.host === room, "K14.c: a room tag placed by clicking in the room");
  ok((await run(`document.querySelector('#plan-svg [data-id="${rt}"] text').textContent`)).includes("1"), "K14.c: it shows the room's name and number");

  // ---- K14.d numbers typed in the tags
  await tool("select");
  const tq = await run(`(() => { const r = document.querySelector('#plan-svg [data-id="${tg}"] text').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: tq.x, y: tq.y });
  for (const n of [1, 2]) { await send("Input.dispatchMouseEvent", { type: "mousePressed", x: tq.x, y: tq.y, button: "left", buttons: 1, clickCount: n }); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: tq.x, y: tq.y, button: "left", buttons: 0, clickCount: n }); }
  await sleep(150);
  ok(await run(`document.getElementById("annot").open && !!document.querySelector('[data-tag-edit="mark"]')`), "K14.d: a double click on the door tag opens its value");
  await run(set(`[data-tag-edit="mark"]`, "K-01")); await click(`[data-act="annot-ok"]`); await sleep(100);
  ok((await el(door)).values.mark === "K-01", "K14.d: the door's number typed in its tag changes the door");
  ok((await run(`document.querySelector('#plan-svg [data-id="${tg}"] text').textContent`)) === "K-01", "K14.d: the tag shows it");
  await run(`bimTest.select(["${rt}"])`); await sleep(60);
  await type(`[data-block="annot"] input[data-key="tag-number"]`, "101");
  ok((await el(room)).values.number === "101", "K14.d: the room's number typed in its tag's properties changes the room");
  await shot("tags");

  // ---- K15.a dimensions
  await tool("dim"); await mode("aligned");
  await at(0, 300); await at(600, 300); await at(300, 550);
  const d1 = await newest("dimension");
  const v1 = await S(`A.dimValues(p, ev(), "${d1}").map(Math.round)`);
  ok(!!d1 && JSON.stringify(v1) === "[600]", "K15.a: an aligned dimension between two walls", JSON.stringify(v1));
  await mode("linear"); await at(150, 0); await at(600, 200); await at(400, -150);
  const d2 = await newest("dimension");
  ok(d2 !== d1 && (await el(d2)).geom.kind === "linear", "K15.a: a linear dimension", JSON.stringify(await S(`A.dimValues(p, ev(), "${d2}")`)));
  await tool("wall"); await mode("line"); await at(600, 400); await at(800, 600); await key("Escape"); await key("Escape");
  const slant = (await ids("wall")).at(-1);
  await view(500, 300, 0.6);
  await tool("dim"); await mode("angular"); await at(700, 500); await at(600, 300); await at(560, 470);
  const d3 = await newest("dimension");
  ok((await el(d3)).geom.kind === "angular" && Math.round((await S(`A.dimValues(p, ev(), "${d3}")[0]`))) === 45, "K15.a: an angular dimension of 45°", await S(`A.dimValues(p, ev(), "${d3}")`));
  await tool("dline"); await mode("circle"); await at(300, 200); await at(350, 200);
  await tool("dim"); await mode("radial"); await at(350, 200); await at(320, 240);
  const d4 = await newest("dimension");
  await mode("diameter"); await at(300, 250); await at(280, 260);
  const d5 = await newest("dimension");
  ok((await el(d4)).geom.kind === "radial" && Math.round(await S(`A.dimValues(p, ev(), "${d4}")[0]`)) === 50, "K15.a: a radial dimension of a circle");
  ok((await el(d5)).geom.kind === "diameter" && Math.round(await S(`A.dimValues(p, ev(), "${d5}")[0]`)) === 100, "K15.a: a diameter dimension");
  await tool("select"); await run(`bimTest.select(["${d1}"])`); await sleep(60);
  const right = await S(`M.element(p, "${d1}").geom.refs[1].el`);
  await run(set(`[data-block="annot"] select[data-key="dim-move-0"]`, right));
  await type(`[data-block="annot"] input[data-key="dim-value-0"]`, "6,5");
  ok(JSON.stringify(await S(`A.dimValues(p, ev(), "${d1}").map(Math.round)`)) === "[650]", "K15.a: a value typed: the chosen wall moved 50 cm");

  // ---- K15.b lock and EQ
  await run(`document.querySelector('[data-block="annot"] input[data-key="dim-lock-0"]').click()`); await sleep(80);
  ok((await el(d1)).geom.locks[0] === true && (await S(`p.constraints.length`)) === 1, "K15.b: the dimension locked");
  const left = await S(`M.element(p, "${d1}").geom.refs[0].el`);
  await run(`bimTest.select(["${left}"])`); await tool("move"); await at(0, 100); await at(-40, 100); await tool("select");
  ok(JSON.stringify(await S(`A.dimValues(p, ev(), "${d1}").map(Math.round)`)) === "[650]" && Math.round((await el(right)).geom.a[0]) === 610, "K15.b: the locked distance held: the other wall followed", JSON.stringify((await el(right)).geom));
  await tool("wall"); await mode("line"); await at(200, 50); await at(200, 350); await key("Escape"); await key("Escape");
  const mid = (await ids("wall")).at(-1);
  await run(`bimTest.select(["${d1}"])`); await tool("witness"); await mode("add"); await at(200, 200);
  ok((await el(d1)).geom.refs.length === 3, "K15.d: a witness line added to the dimension");
  ok((await S(`p.constraints.length`)) === 0 && (await el(d1)).geom.locks.every(x => !x), "K15.d: the witness line split the locked segment: its lock went with it (no hidden constraint)");
  await tool("select"); await run(`bimTest.select(["${d1}"])`); await sleep(60);
  await run(`document.querySelector('[data-block="annot"] input[data-key="dim-eq"]').click()`); await sleep(100);
  const eqv = await S(`A.dimValues(p, ev(), "${d1}").map(v => Math.round(v))`);
  ok((await el(d1)).geom.eq === true && eqv[0] === eqv[1], "K15.b: EQ spaces the middle wall evenly", JSON.stringify(eqv));
  ok(await run(`[...document.querySelectorAll('#plan-svg [data-id="${d1}"] text')].some(t => t.textContent === "EQ")`), "K15.b: the dimension shows EQ");
  // deleting a dimension that holds a constraint asks first (the bench says yes)
  await key("Delete"); await sleep(80);
  ok(!(await el(d1)) && (await S(`p.constraints.length`)) === 0, "K15.b: the dimension deleted with its constraint (asked first)");

  // ---- K15.c dimension types
  const arrow = await S(`p.families.find(f => f.libraryId === "sys.dimension").types.find(t => t.name === "type.dim.arrow").id`);
  await tool("dim"); await mode("aligned"); await run(set(`#tool-options select[data-key="placeType"]`, arrow));
  const mx = (await el(mid)).geom.a[0];
  await at(-40, 300); await at(mx, 300); await at(100, 480);
  const d6 = await newest("dimension");
  ok((await el(d6)).type === arrow && (await run(`!!document.querySelector('#plan-svg [data-id="${d6}"] .arrow')`)), "K15.c: a dimension of the arrow type, drawn with arrowheads");
  await tool("select"); await run(`bimTest.select(["${d6}"])`); await sleep(60);
  await click(`#props [data-act="edit-type"]`); await click(`#type-editor [data-act="duplicate"]`);
  await type(`#type-editor input[data-key="typeName"]`, "Ok, mm");
  await click(`#type-editor [data-act="name-ok"]`).catch(() => {});
  await run(set(`#type-editor label[data-key="unit"] select`, "mm")); await sleep(40);
  await click(`#type-editor [data-act="apply"]`); await sleep(100);
  const dmm = await S(`(p.families.find(f => f.libraryId === "sys.dimension").types.find(t => t.name === "Ok, mm") || {}).id`);
  await run(set(`#props select[data-key="type"]`, dmm)); await sleep(80);
  const tx = await run(`[...document.querySelectorAll('#plan-svg [data-id="${d6}"] text')].map(t => t.textContent).join(" ")`);
  ok((await el(d6)).type === dmm && /^\d{4}$/.test(tx), "K15.c: a dimension type duplicated with millimetres and given to the dimension", tx);

  // ---- K15.d witness lines moved and deleted
  await tool("witness"); await mode("move"); await at(mx, 420); await at(600, 300);
  const refs6 = (await el(d6)).geom.refs.map(r => r.el);
  ok(refs6.includes(await S(`M.element(p, "${right}").id`)) && !refs6.includes(mid), "K15.d: a witness line moved to another wall", JSON.stringify(refs6));
  await tool("witness"); await mode("add"); await at(mx, 250);
  ok((await el(d6)).geom.refs.length === 3, "K15.d: the middle wall added back");
  await mode("remove"); await at(mx, 420);
  ok((await el(d6)).geom.refs.length === 2, "K15.d: a witness line deleted", JSON.stringify((await el(d6)).geom.refs));
  await shot("dims");

  // ---- K17 detail items in a drafting view
  await tool("select");
  await click(`[data-act="new-drafting"]`); await sleep(80);
  await run(set(`#newview input[data-key="new-name"]`, "Duvar ayrıntısı"));
  await click(`#newview [data-act="new-drafting-ok"]`).catch(async () => { await key("Enter"); }); await sleep(120);
  const dv = await S(`S.view`);
  ok((await S(`VM.view(p, S.view).kind`)) === "drafting", "K17: a drafting view opened");
  await view(50, 50, 4);
  await tool("dline"); await mode("line"); await at(0, 0); await at(0, 100); await key("Escape"); await key("Escape");
  const dl = await newest("detailline");
  ok(!!dl && (await el(dl)).geom.view === dv, "K17: a detail line drawn in the drafting view");
  await tool("region"); await mode("rect"); await at(5, 0); await at(25, 100);
  const rg = await newest("region");
  ok(!!rg && (await S(`Math.round(bimTest.ev().values("${rg}").area)`)) === 2000, "K17: a filled region with its area (read only)");
  await tool("masking"); await mode("rect"); await at(30, 40); await at(60, 60);
  const mk = await newest("region");
  ok(mk !== rg && (await S(`M.familyOf(p, M.element(p, "${mk}")).libraryId`)) === "sys.masking", "K17: a masking region");
  await tool("detailcomp"); await at(70, 10); await at(70, 90);
  const dc = await newest("detail");
  ok(!!dc && (await el(dc)).geom.a, "K17: a detail component (break line) placed along two points");
  await tool("insulation"); await type(`#tool-options input[data-key="annot-insWidth"]`, "0,1"); await at(40, 0); await at(40, 35);
  const ins = await newest("insulation");
  ok(!!ins && (await S(`bimTest.ev().values("${ins}").width`)) === 10, "K17: insulation 10 cm wide drawn along its path");
  ok(await run(`["${dl}", "${rg}", "${mk}", "${dc}", "${ins}"].every(id => !!document.querySelector('#plan-svg .ly-detail [data-id="' + id + '"]'))`), "K17: all five drawn in the view's detail layer");
  await shot("detail");
  void slant; void door2;
}, { port: 8329 });
