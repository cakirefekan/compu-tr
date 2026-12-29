// node --experimental-websocket bim/tests/bench/smoke.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// The tool in a headless Chrome of its own (3d/tests/bench/chrome.mjs), with real clicks and keys. Without an address
// it starts its own php server (php -S localhost:8272 -t bim/public) and stops it at the end. Builds a small
// two-level model through the interface: walls (rectangle) and a floor from the walls on each level, a roof from the
// upper walls; a level added and deleted in the level manager, a grid; a wall type's structure layer made thicker in
// the type editor (every wall of the type follows, in the kernel and in the 3D view); a type duplicated (the selection
// keeps its type); an instance parameter overridden on one wall only; a door placed on a wall (the wall is cut); a
// formula refused with its error marked, then one accepted (the door's width follows); a family parameter with a
// formula; a room and its area read from the properties; TR -> EN keeping the project, the selection, the level and
// the history; undo and redo; the project file saved and read back; IFC downloaded and checked with the kernel
// tests' STEP reference check (bim/tests/step.mjs); no other program's name on the page; no console errors.
// Exit 1 when a check fails.
import { check } from "./kit.mjs";
import { stepProblems, parseStep } from "../step.mjs";

await check("smoke", async ({ pip, run, ok, shot, click, at, key, type, st, tool, mode, ids, val, box, mod }) => {
  ok(await run(`document.documentElement.dataset.core`) === "ok " + "0.1.0" || (await run(`document.documentElement.dataset.core`)).startsWith("ok "), "its core check", await run(`document.documentElement.dataset.core`));
  ok(await run(`document.querySelector('[data-tool="wall"] .nm').textContent`) === "Duvar", "Turkish by default");
  ok(await run(`!!document.querySelector("#view3d canvas")`), "a 3D view");
  const [L0, L1] = await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`);

  // ---- level 0: four walls (rectangle), a floor from them
  await tool("wall"); await mode("rect");
  await at(0, 0); await at(600, 400);
  const walls0 = await ids("wall");
  ok(walls0.length === 4, "four walls from a rectangle", walls0.length);
  ok((await val(walls0[0], "topConstraint")) === L1, "the walls reach the level above");
  await tool("floor"); await mode("walls");
  await at(300, 0);
  const floors = await ids("floor");
  ok(floors.length === 1, "a floor from the walls round it");
  // ---- the level manager: a level added and deleted; a grid
  await click(`#levels-btn`);
  ok(await run(`document.getElementById("levels").open`), "the level manager opens");
  await click(`[data-act="add-level"]`);
  ok((await run(`bimTest.M.levels(bimTest.project()).length`)) === 3, "a level added");
  await run(`(() => { const rows = document.querySelectorAll("#levels [data-act=delete-level]"); rows[rows.length - 1].scrollIntoView(); })()`);
  const delButtons = await run(`document.querySelectorAll("#levels [data-act=delete-level]").length`);
  await click(`#levels tr:nth-child(${delButtons + 1}) [data-act="delete-level"]`);
  ok((await run(`bimTest.M.levels(bimTest.project()).length`)) === 2, "and deleted");
  // a level in use cannot go: the dependants are named
  await click(`#levels tr:nth-child(2) [data-act="delete-level"]`);
  ok((await run(`bimTest.M.levels(bimTest.project()).length`)) === 2 && !!(await run(`document.querySelector('#levels [data-error="levels"]')?.textContent`)), "a level in use is kept, with why", await run(`document.querySelector('#levels [data-error="levels"]')?.textContent || ""`));
  await click(`#levels .close`);
  await tool("grid"); await at(-150, -100); await at(-150, 500);
  ok((await ids("grid")).length === 1, "a grid line");

  // ---- level 1: walls and a floor, then a roof from the walls
  await click(`[data-level="${L1}"]`);
  ok((await st()).level === L1, "the upper level's plan");
  await tool("wall"); await mode("rect");
  await at(0, 0); await at(600, 400);
  const walls = await ids("wall"), walls1 = walls.filter(w => !walls0.includes(w));
  ok(walls1.length === 4, "four walls on the upper level");
  ok((await val(walls1[0], "baseConstraint")) === L1, "on the upper level");
  await tool("floor"); await mode("walls"); await at(300, 400);
  ok((await ids("floor")).length === 2, "its floor");
  await tool("roof"); await mode("walls"); await at(600, 200);
  const roofs = await ids("roof");
  ok(roofs.length === 1, "a roof from the walls");
  ok(roofs.length && (await run(`bimTest.ev().issuesOf(${JSON.stringify(roofs[0] || "")}).filter(i => i.severity === "error").length`)) === 0, "the roof is built");
  await shot("1-two-levels");

  // ---- back to level 0: a door that cuts its wall
  await click(`[data-level="${L0}"]`);
  // the wall along y = 0 (a rectangle's walls go round clockwise, so that their exterior looks out)
  const host = await run(`bimTest.project().elements.find(e => ${JSON.stringify(walls0)}.includes(e.id) && e.geom.a[1] === 0 && e.geom.b[1] === 0).id`), vol0 = await val(host, "volume");
  ok((await run(`(() => { const w = bimTest.project().elements.find(e => e.id === "${host}"); return w.geom.a[0] > w.geom.b[0]; })()`)), "a rectangle's walls go round clockwise (exterior out)");
  await tool("door"); await at(300, 0);
  const doors = await ids("door");
  ok(doors.length === 1, "a door placed");
  ok(doors.length && (await run(`bimTest.project().elements.find(e => e.id === "${doors[0]}").geom.host`)) === host, "on the wall clicked");
  ok((await run(`bimTest.ev().geom("${host}").cuts.length`)) === 1 && (await val(host, "volume")) < vol0 - 1, "the door cuts its wall", `${vol0} -> ${await val(host, "volume")}`);
  ok((await run(`document.querySelectorAll('#plan-svg [data-id="${host}"] .wall-gap').length`)) === 1, "the plan shows the wall open at the door");

  // ---- edit the wall type: the structure layer 19 -> 25 cm; every wall of the type follows
  await tool("select"); await at(0, 200);
  ok((await st()).sel.length === 1 && (await run(`(() => { const w = bimTest.project().elements.find(e => e.id === bimTest.S.sel[0]); return w.category === "wall" && w.geom.a[0] === 0 && w.geom.b[0] === 0; })()`)), "a wall selected by a click", JSON.stringify((await st()).sel));
  const selWall = (await st()).sel[0];
  ok(!!(await box(`[data-block="type"]`)) && !!(await box(`[data-block="instance"]`)), "the properties show type and instance parameters apart");
  const typeId = await run(`bimTest.project().elements.find(e => e.id === "${selWall}").type`);
  const sameType = await run(`bimTest.project().elements.filter(e => e.type === "${typeId}").map(e => e.id)`);
  ok(sameType.length === 8, "the eight walls share a type", sameType.length);
  const width0 = await val(selWall, "width");
  await click(`#props [data-act="edit-type"]`);
  ok(await run(`document.getElementById("type-editor").open`), "the type editor opens");
  await click(`[data-tab="layers"]`);
  const structRow = await run(`[...document.querySelectorAll("#type-editor [data-layer]")].findIndex(r => r.querySelector('[data-key="function"]').value === "structure")`);
  await type(`#type-editor [data-layer="${structRow}"] input[data-key="thickness"]`, "0,25");
  ok((await run(`document.querySelector("#type-editor [data-changes]").dataset.changes`)) === "8", "the footer says 8 elements will change");
  await click(`#type-editor [data-act="apply"]`);
  const widths = await run(`bimTest.project().elements.filter(e => e.type === "${typeId}").map(e => bimTest.ev().values(e.id).width)`);
  ok(widths.every(w => Math.abs(w - (width0 + 6)) < 1e-6), "every wall of the type is 6 cm thicker", JSON.stringify(widths));
  await pip(true);   // (the 3D view is drawn while it is seen: here in the 3D window)
  const thick3d = await run(`(() => { let lo = Infinity, hi = -Infinity; for (const m of bimTest.view.world.children) if (m.isMesh && m.userData.id === "${host}") { const a = m.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } } return hi - lo; })()`);
  ok(Math.abs(thick3d - (width0 + 6)) < 0.5, "and so is it in the 3D view", thick3d);
  ok((await run(`document.querySelector('[data-block="type"] [data-share]').dataset.share`)) === "8", "the type block says 8 elements share it");

  // ---- duplicate the type: the selection keeps its type
  await click(`#props [data-act="edit-type"]`);
  await click(`#type-editor [data-act="duplicate"]`);
  await type(`#type-editor input[data-key="typeName"]`, "Dış duvar 25");
  // (O-T: Duplicate gives the new type to the selection by default, the tool's rule; cleared, it keeps it)
  ok(await run(`document.querySelector('#type-editor input[data-key="useNew"]').checked`), "after Duplicate the box giving the new type to the selection is ticked");
  await run(`document.querySelector('#type-editor input[data-key="useNew"]').click()`);
  await click(`#type-editor [data-act="apply"]`);
  const dupId = await run(`(bimTest.project().families.find(f => f.types.some(t => t.name === "Dış duvar 25"))?.types.find(t => t.name === "Dış duvar 25") || {}).id || null`);
  ok(!!dupId, "a type duplicated with its name");
  ok((await run(`bimTest.project().elements.find(e => e.id === "${selWall}").type`)) === typeId, "the box cleared: the selected wall keeps its type");

  // ---- an instance parameter on one wall only
  const others0 = await Promise.all(sameType.filter(x => x !== selWall).map(x => val(x, "topOffset")));
  await type(`[data-block="instance"] input[data-key="topOffset"]`, "-0,2");
  ok((await val(selWall, "topOffset")) === -20, "the wall's top offset is -20 cm", await val(selWall, "topOffset"));
  const others1 = await Promise.all(sameType.filter(x => x !== selWall).map(x => val(x, "topOffset")));
  ok(JSON.stringify(others0) === JSON.stringify(others1), "the other walls keep theirs");

  // ---- formulas on the door's family: one refused with its place marked, then one accepted
  await at(300, 0);
  ok((await st()).sel[0] === doors[0], "the door selected");
  await click(`#props [data-act="edit-type"]`);
  await click(`#type-editor [data-tab="family"]`);
  await type(`#type-editor [data-formula="width"]`, "Yükseklik + 10");
  const err = await run(`document.querySelector('#type-editor [data-error="formula"]')?.textContent || ""`);
  ok(/10 cm/.test(err) && (await run(`document.querySelector('#type-editor [data-error="formula"] mark')?.textContent || ""`)).length > 0, "a formula without a unit is refused, with a hint and its place marked", err);
  ok((await run(`bimTest.project().families.find(f => f.category === "door").params.find(d => d.key === "width").formula || ""`)) === "", "and not saved");
  await type(`#type-editor [data-formula="width"]`, "Yükseklik / 2");
  ok(!(await run(`!!document.querySelector('#type-editor [data-error="formula"]')`)), "a right formula is taken");
  await type(`#type-editor input[data-key="newName"]`, "Net genişlik");
  await type(`#type-editor input[data-key="newFormula"]`, "Genişlik - 2 * Kasa genişliği");
  await click(`#type-editor [data-act="add-param"]`);
  await click(`#type-editor [data-act="apply"]`);
  ok((await val(doors[0], "width")) === 105, "the door's width follows its formula (210 / 2)", await val(doors[0], "width"));
  ok((await val(doors[0], "Net genişlik")) === 95, "a family parameter with a formula", await val(doors[0], "Net genişlik"));
  ok(Math.abs((await run(`(() => { const c = bimTest.ev().geom("${host}").cuts[0]; return c.t1 - c.t0; })()`)) - 105) < 1e-6, "the wall's cut follows the door's width");
  ok((await run(`document.querySelector('[data-block="type"] [data-key="width"]').classList.contains("formula")`)), "the properties mark the value given by a formula");

  // ---- a room and its area
  await tool("room"); await at(300, 200);
  const rooms = await ids("room");
  ok(rooms.length === 1, "a room");
  const W = width0 + 6, want = (600 - W) * (400 - W) / 1e4;
  const area = await run(`bimTest.ev().room("${rooms[0]}").area / 1e4`);
  ok(Math.abs(area - want) < 1e-6, "its area is the inner area of the walls", `${area} m² (${want})`);
  const shown = await run(`document.querySelector('[data-block="instance"] [data-key="area"] input')?.value || ""`);
  ok(shown === want.toFixed(2).replace(".", ","), "the properties show it", shown);
  ok((await run(`document.querySelector('#plan-svg [data-host="${rooms[0]}"].room-tag')?.textContent || ""`)).includes(want.toFixed(2).replace(".", ",")), "and the plan's label");
  await shot("2-room");

  // ---- the language: TR -> EN keeps everything
  const before = await st();
  await click(`[data-lang="en"]`);
  const after = await st();
  ok(after.lang === "en" && (await run(`document.querySelector('[data-tool="wall"] .nm').textContent`)) === "Wall", "English");
  ok(JSON.stringify({ ...before, lang: 0 }) === JSON.stringify({ ...after, lang: 0 }), "the project, selection, level, tool and history are kept", JSON.stringify(after));
  ok((await run(`document.querySelector('[data-block="instance"] [data-key="area"] .lbl').textContent`)) === "Area", "the parameter labels are English");
  ok((await run(`document.querySelector('[data-block="instance"] [data-key="area"] input').value`)) === want.toFixed(2), "with a decimal point");
  await click(`[data-lang="tr"]`);
  ok((await st()).lang === "tr", "and back to Turkish");

  // ---- undo and redo
  const n0 = (await st()).n;
  await key("Escape"); await key("Escape");
  ok((await st()).tool === "select", "Escape leaves the tool");
  await key("z", mod);
  ok((await st()).n === n0 - 2, "undo takes the room away");   // (the room and its tag: one step)
  await key("z", mod | 8);
  ok((await st()).n === n0, "redo brings it back");

  // ---- save and read back
  await click(`#save`);
  const saved = await run(`bimTest.lastDownload()`);
  ok(saved && /\.json$/.test(saved.name), "the project file is downloaded", saved && saved.name);
  ok(await run(`(async () => { const F = await import("./app/project-file.js"); const p = F.fromJSON(bimTest.lastDownload().text); return p.elements.length === bimTest.project().elements.length; })()`), "and reads back");

  // ---- IFC
  await click(`#ifc`);
  const file = await run(`bimTest.lastDownload()`);
  ok(file && /\.ifc$/.test(file.name), "IFC downloaded", file && file.name);
  const bad = stepProblems(file.text);
  ok(!bad.length, "it passes the STEP reference check", bad.slice(0, 3).join("; "));
  const E = parseStep(file.text), count = (ent) => [...E.values()].filter(x => x.ent === ent).length;
  ok(count("IFCWALL") === 8 && count("IFCDOOR") === 1 && count("IFCSPACE") === 1 && count("IFCBUILDINGSTOREY") === 2 && count("IFCOPENINGELEMENT") === 1, "with the model's walls, door, room and storeys", `${count("IFCWALL")} ${count("IFCDOOR")} ${count("IFCSPACE")} ${count("IFCBUILDINGSTOREY")} ${count("IFCOPENINGELEMENT")}`);

  await shot("3-end");
});
