// node --experimental-websocket bim/tests/bench/schedules.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// P2a schedules (K16.a-3.4.c) done through the interface: door and window schedules made from the New schedule
// dialog; fields added, ordered and hidden, a filter, sorting and grouping with a footer, itemize off; a cell edited
// and the element changed in the properties; a type value edited for every door of the type; TXT and CSV exported and
// read back. Every check's name starts with its objective. Without an address, a php server of its own on port 8330.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); })()`;
await check("schedules", async ({ run, ok, shot, click, at, key, type, tool, mode, ids }) => {
  const S = (js) => run(`(() => { const { S, VM, M, SC, project, ev } = bimTest, p = project(); return ${js}; })()`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const cells = () => run(`[...document.querySelectorAll('#schedule table.sch tbody tr')].map(tr => [...tr.children].map(td => td.querySelector("input") ? td.querySelector("input").value : td.textContent))`);
  const heads = () => run(`[...document.querySelectorAll('#schedule table.sch thead th')].map(th => th.textContent)`);
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await click(`[data-view="plan"]`); await sleep(80);
  await view(400, 300, 0.5);
  // walls, four doors of two types, three windows
  await tool("wall"); await mode("rect"); await at(0, 0); await at(800, 600);
  const t80 = await S(`p.families.find(f => f.category === "door").types.find(t => t.name === "type.door.80x210").id`);
  const t90 = await S(`p.families.find(f => f.category === "door").types.find(t => t.name === "type.door.90x210").id`);
  await tool("door");
  for (const [x, y, ty] of [[150, 0, t90], [400, 0, t80], [650, 0, t90], [300, 600, t80]]) { await run(set(`#tool-options select[data-key="placeType"]`, ty)); await at(x, y); }
  await tool("window"); for (const [x, y] of [[800, 150], [800, 400], [0, 300]]) await at(x, y);
  await tool("select");
  ok((await ids("door")).length === 4 && (await ids("window")).length === 3, "four doors and three windows");

  // ---- K16.a door and window schedules from the dialog
  await click(`[data-act="new-schedule"]`);
  ok(await run(`document.getElementById("annot").open`), "K16.a: the New schedule dialog opens");
  await click(`[data-act="new-sch-ok"]`); await sleep(120);
  const ds = await S(`p.schedules[0] && p.schedules[0].id`);
  ok(!!ds && (await S(`p.schedules[0].category`)) === "door" && (await run(`document.getElementById("schedule").open`)), "K16.a: a door schedule made and opened");
  ok(JSON.stringify(await heads()) === JSON.stringify(["İşaret", "Aile ve tip", "Genişlik", "Yükseklik", "Kat"]) && (await cells()).length === 4, "K16.a: its columns and one row per door", JSON.stringify(await heads()));
  ok(await run(`!!document.querySelector('#tree [data-open-schedule="${ds}"]')`), "K16.a: the schedule is in the tree");
  await click(`[data-act="new-schedule"]`);
  await run(set(`#annot select[data-key="new-sch-cat"]`, "window"));
  await run(set(`#annot input[data-key="new-sch-name"]`, "Pencereler"));
  await click(`[data-act="new-sch-ok"]`); await sleep(120);
  const wsch = await S(`p.schedules[1] && p.schedules[1].id`);
  ok((await S(`p.schedules[1].name`)) === "Pencereler" && (await cells()).length === 3, "K16.a: a window schedule with its name, one row per window");
  await shot("windows");

  // ---- K16.b fields, filter, sort/group, itemize
  await click(`#tree [data-open-schedule="${ds}"]`); await sleep(80);
  await click(`[data-act="sch-props"]`);
  ok(await run(`!!document.querySelector('.sch-props [data-part="fields"]')`), "K16.b: the schedule's properties: fields, filter, sort/group");
  await run(set(`.sch-props select[data-key="sch-add-field"]`, "count")); await click(`[data-act="field-add"]`); await sleep(60);
  ok((await heads()).at(-1) === "Adet", "K16.b: a field added (Count)");
  await run(`document.querySelectorAll('[data-field="level"] [data-act="field-up"]')[0].click()`); await sleep(60);
  ok((await heads()).indexOf("Kat") === 3, "K16.b: a field moved up", JSON.stringify(await heads()));
  await run(`document.querySelector('.sch-props input[data-key="hidden-height"]').click()`); await sleep(60);
  ok(!(await heads()).includes("Yükseklik"), "K16.b: a field hidden");
  await click(`[data-act="filter-add"]`); await sleep(60);
  await run(set(`.sch-props select[data-key="filter-key-0"]`, "width")); await sleep(40);
  await run(set(`.sch-props select[data-key="filter-op-0"]`, "gt")); await sleep(40);
  await run(set(`.sch-props input[data-key="filter-value-0"]`, "0,85")); await sleep(60);
  ok((await cells()).length === 2, "K16.b: a filter: width greater than 0.85 m leaves two doors", JSON.stringify(await cells()));
  await run(`document.querySelector('[data-filter="0"] [data-act="filter-remove"]').click()`); await sleep(60);
  await click(`[data-act="sort-add"]`); await sleep(60);
  await run(set(`.sch-props select[data-key="sort-key-0"]`, "familyType")); await sleep(40);
  await run(`document.querySelector('.sch-props input[data-key="sort-footer-0"]').click()`); await sleep(40);
  await run(`document.querySelector('.sch-props input[data-key="sort-header-0"]').click()`); await sleep(60);
  const grouped = await S(`bimTest.SC.rows(p, ev(), "${ds}", {}).rows.map(r => r.kind).join(",")`);
  ok(grouped === "header,item,item,footer,header,item,item,footer", "K16.b: sorted by family and type, grouped with headers and footers", grouped);
  await run(`document.querySelector('.sch-props input[data-key="sch-itemize"]').click()`); await sleep(80);
  const col = await S(`(() => { const R = bimTest.SC.rows(p, ev(), "${ds}", {}); return R.rows.filter(r => r.kind === "item").map(r => r.cells[R.keys.indexOf("count")].text); })()`);
  ok(JSON.stringify(col) === '["2","2"]', "K16.b: itemize off: one row per type, counted", JSON.stringify(col));
  await run(`document.querySelector('.sch-props input[data-key="sch-itemize"]').click()`); await sleep(60);
  await run(`document.querySelector('[data-sort="0"] [data-act="sort-remove"]').click()`); await sleep(60);
  await shot("doors");

  // ---- K16.c data entered in the schedule
  await click(`[data-act="sch-props"]`);
  await type(`#schedule input[data-sch-cell="0:0"]`, "D-01");
  const d0 = (await ids("door"))[0];
  ok((await S(`M.element(p, "${d0}").values.mark`)) === "D-01", "K16.c: a door's mark typed in the schedule changes the door");
  await run(`bimTest.select(["${d0}"])`); await sleep(80);
  ok((await run(`document.querySelector('#props [data-block="instance"] input[data-key="mark"]').value`)) === "D-01", "K16.c: the properties show the new mark");
  await type(`#props [data-block="instance"] input[data-key="mark"]`, "D-02");
  ok((await cells())[0][0] === "D-02", "K16.c: a change in the model shows in the schedule");
  const widthCell = await run(`[...document.querySelectorAll('#schedule thead th')].findIndex(th => th.textContent === "Genişlik")`);
  await type(`#schedule input[data-sch-cell="0:${widthCell}"]`, "1");
  const ws = await S(`p.elements.filter(e => e.category === "door").map(e => ev().values(e.id).width)`);
  ok(JSON.stringify(ws) === "[100,80,100,80]", "K16.c: a type value (width) edited: every door of the type changed (asked first)", JSON.stringify(ws));
  ok(await run(`document.querySelectorAll('#schedule td.ro').length > 0`), "K16.c: read-only cells are greyed");
  // a row clicked selects its door; Show in model opens its plan with it selected
  await run(`document.querySelectorAll('#schedule tbody tr')[1].querySelector('td.ro').click()`); await sleep(60);
  const d1 = (await ids("door"))[1];
  ok(JSON.stringify(await S(`S.sel`)) === JSON.stringify([d1]), "K16.c: a row clicked selects its door");
  await click(`[data-act="sch-show"]`); await sleep(80);
  ok((await S(`VM.view(p, S.view).kind`)) === "plan" && JSON.stringify(await S(`S.sel`)) === JSON.stringify([d1]), "K16.c: Show in model opens the plan with the door selected");

  // ---- export: TXT and CSV, read back
  await click(`[data-act="sch-txt"]`); await sleep(80);
  const txt = await run(`bimTest.lastDownload()`);
  const lines = txt.text.trim().split("\r\n").map(l => l.split("\t").map(c => c.replace(/^"|"$/g, "")));
  ok(/\.txt$/.test(txt.name) && lines.length === 5 && lines[0][0] === "İşaret" && lines[1][0] === "D-02", "K16.a: the door schedule exported as tab-delimited text", JSON.stringify(lines.slice(0, 2)));
  await click(`#tree [data-open-schedule="${wsch}"]`); await sleep(80);
  await click(`[data-act="sch-csv"]`); await sleep(80);
  const csv = await run(`bimTest.lastDownload()`);
  ok(/\.csv$/.test(csv.name) && csv.text.trim().split("\r\n").length === 4 && csv.text.startsWith('"İşaret","Aile ve tip"'), "K16.a: the window schedule exported as CSV", csv.text.slice(0, 60));
  await click(`[data-act="sch-close"]`);
  ok(!(await run(`document.getElementById("schedule").open`)), "the schedule closes");
}, { port: 8330 });
