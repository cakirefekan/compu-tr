// node --experimental-websocket bim/tests/bench/ifcview.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs;
// without an address its own php server on 9003)
// Lesson 16's objectives through the interface: the IFC inspector (ui/ifcview.js). K19.a: the command is in the File
// menu, in All tools and in the command search; the project's own IFC opens in it with its schema, its spatial tree
// (project, site, building, storeys) and its counts per entity; a buildingSMART sample in IFC 4.3, chosen in the
// file input, opens too and every shape of it is drawn. K19.b: a wall picked in the tree shows its GlobalId, type,
// material, property set and quantities, and picked in 3D too. K19.c: the downloaded IFC, the model changed and
// downloaded again: the walls keep their GlobalIds, and the inspector says that a GlobalId is the open project's and
// selects it there. The inspector never changes the project; a 2 MB file opens in under 5 s.
import { check, sleep } from "./kit.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FX = fileURLToPath(new URL("../fixtures/openbim/ifc-samples/IFC 4.3.2.0 (IFC 4.3 ADD2)/Simple-Scene/Building-Architecture.ifc", import.meta.url));

await check("ifcview", async ({ run, send, ok, shot, click, at, key, tool, mode, ids, st, mod }) => {
  const shown = (sel) => run(`!!document.querySelector(${JSON.stringify(sel)})?.getClientRects().length`);
  const cur = () => run(`(() => { const c = bimTest.ifcView.current(); return c.file ? { schema: c.file.schema, label: c.file.schemaLabel, counts: Object.fromEntries(c.file.counts), tally: c.geo.tally, sel: c.sel, ms: c.timing, name: c.name } : null; })()`);
  const text = (sel) => run(`document.querySelector(${JSON.stringify(sel)})?.textContent || ""`);
  // ---- a small model: four walls, a door
  await tool("wall"); await mode("rect"); await at(0, 0); await at(600, 400);
  const walls = await ids("wall");
  await tool("door"); await at(300, 0); await key("Escape"); await key("Escape");
  ok(walls.length === 4 && (await ids("door")).length === 1, "a model of four walls and a door");
  const before = await st();

  // ---- K19.a: where the inspector is
  ok(await run(`!!document.querySelector('#menu-file [data-cmd="file.inspectIfc"]')`), "K19.a: the File menu holds Open an IFC file to inspect");
  await key("k", mod);
  await run(`(() => { const i = document.getElementById("palette-q"); i.value = "IFC incele"; i.dispatchEvent(new Event("input")); })()`); await sleep(60);
  const found = await run(`[...document.querySelectorAll("#palette-list li[data-cmd]")].map(li => li.dataset.cmd)`);
  ok(found[0] === "file.inspectIfc", "K19.a: the command search finds IFC incele first", JSON.stringify(found.slice(0, 3)));
  await key("Escape");
  ok(await run(`bimTest.commands().some(c => c.id === "file.inspectIfc" && c.group === "file" && !c.hiddenInAll)`), "K19.a: IFC incele is listed in All tools (File group)");
  // the project's own IFC, without a download
  await run(`bimTest.ifcView.openThisProject()`); await sleep(300);
  let c = await cur();
  ok(!!c && c.schema === "IFC4" && await shown("#ifcview .ifcv-body"), "K19.a: the project's own IFC opens in the inspector: IFC4", JSON.stringify(c && c.schema));
  ok(/IFC4/.test(await text('[data-ifcv="schema"]')), "K19.a: the schema is shown in the inspector's header");
  const tree = await run(`[...document.querySelectorAll('#ifcview .ifcv-tree .nm small')].map(x => x.textContent).slice(0, 6)`);
  ok(tree[0] === "IfcProject" && tree.includes("IfcSite") && tree.includes("IfcBuilding") && tree.includes("IfcBuildingStorey"), "K19.a: the spatial tree reads project, site, building, storey", JSON.stringify(tree));
  ok(c.counts.IFCWALL === 4 && c.counts.IFCDOOR === 1, "K19.a: the counts per entity: 4 IfcWall, 1 IfcDoor", JSON.stringify([c.counts.IFCWALL, c.counts.IFCDOOR]));
  await click('[data-ifcv-tab="counts"]'); await sleep(80);
  ok(/IfcWall\s*4/.test(await text('[data-ifcv="counts"]')), "K19.a: the Counts tab lists IfcWall 4");
  await click('[data-ifcv-tab="tree"]'); await sleep(60);
  await shot("own");

  // ---- K19.b: one wall's data
  const wallRow = await run(`(() => { const c = bimTest.ifcView.current(); const id = c.file.step.all("IFCWALL")[0].id; return id; })()`);
  await click(`#ifcview [data-pick="${wallRow}"]`); await sleep(120);
  const gid = await text('[data-ifcv="gid"]');
  ok(/^[0-9A-Za-z_$]{22}$/.test(gid), "K19.b: a wall picked in the tree shows its 22-character GlobalId", gid);
  ok(/: /.test(await text('[data-ifcv="type"]')), "K19.b: its type object (Family: Type)", await text('[data-ifcv="type"]'));
  ok((await text('[data-ifcv="material"]')).length > 2, "K19.b: its material", await text('[data-ifcv="material"]'));
  ok(await run(`!!document.querySelector('#ifcview [data-set="Pset_WallCommon"]')`), "K19.b: its property set Pset_WallCommon");
  ok(/Kat 0|Level 0/.test(await text('[data-ifcv="container"]')), "K19.b: the storey that contains it", await text('[data-ifcv="container"]'));
  ok(await run(`[...document.querySelectorAll('#ifcview [data-ifcv="attributes"] th')].some(th => /GlobalId/.test(th.textContent))`), "K19.b: its attributes by position and name");
  await shot("wall");
  // picked in 3D
  await click('#ifcview [data-act="ifcv-fit"]'); await sleep(200);
  const mid = await run(`(() => { const r = document.querySelector("#ifcv-3d-keep canvas").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: mid.x, y: mid.y });
  let picked = null;
  for (const [dx, dy] of [[0, 0], [-40, 20], [40, 20], [0, 40], [-80, 0], [80, 0], [0, -40]]) {
    const x = mid.x + dx, y = mid.y + dy;
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 }); await sleep(120);
    picked = (await cur()).sel; if (picked != null && picked !== wallRow) break;
  }
  ok(picked != null && picked !== wallRow, "K19.b: a click in the inspector's 3D view picks an element and shows its values", String(picked));
  ok(await run(`(() => { const s = bimTest.ifcView.current().sel; return document.querySelector('#ifcview .ifcv-tree li.on')?.dataset.id === String(s); })()`), "K19.b: the picked element is marked in the tree");

  // ---- K19.c: the round trip
  await click('#ifcview .close'); await sleep(60);
  await click('[data-cmd="file.ifc"]'); await sleep(120);
  const first = await run(`bimTest.lastDownload().text`);
  // a change: one wall moved 50 cm and a second door
  await run(`bimTest.select([${JSON.stringify(walls[2])}])`);
  await run(`bimTest.commit(bimTest.M.move(bimTest.project(), [${JSON.stringify(walls[2])}], [0, 50]))`); await sleep(60);
  await tool("door"); await at(0, 200); await key("Escape"); await key("Escape");
  await click('[data-cmd="file.ifc"]'); await sleep(120);
  const second = await run(`bimTest.lastDownload().text`);
  const wallGids = (s) => [...s.matchAll(/IFCWALL\('([^']{22})'/g)].map(m => m[1]).sort();
  ok(wallGids(first).length === 4 && JSON.stringify(wallGids(first)) === JSON.stringify(wallGids(second)), "K19.c: exported twice with a change between, the four walls keep their GlobalIds", wallGids(first).join(" "));
  ok([...second.matchAll(/IFCDOOR\('/g)].length === 2, "K19.c: the second export has the new door with a new GlobalId");
  await run(`bimTest.ifcView.open({ text: ${"bimTest.lastDownload().text"}, name: "second.ifc" })`); await sleep(200);
  c = await cur();
  const w0 = await run(`bimTest.ifcView.current().file.step.all("IFCWALL")[0].id`);
  await click(`#ifcview [data-pick="${w0}"]`); await sleep(100);
  ok(await shown('#ifcview [data-ifcv="own"]'), "K19.c: the downloaded file's wall: its GlobalId is in the open project too");
  const n0 = (await st()).past;
  await click('#ifcview [data-act="ifcv-select-own"]'); await sleep(120);
  const s2 = await st();
  ok(s2.sel.length === 1 && walls.includes(s2.sel[0]) && !(await run("bimTest.ifcView.isOpen()")), "K19.c: Select in the project selects that wall and closes the inspector", JSON.stringify(s2.sel));
  ok(s2.past === n0 && s2.n === before.n + 1, "K19.c: the inspector changed nothing in the project (no undo step, the same elements)", JSON.stringify([n0, s2.past, before.n, s2.n]));

  // ---- K19.a: a file from another source, chosen in the file input (a buildingSMART sample, IFC 4.3)
  await click('[data-cmd="file.inspectIfc"]'); await sleep(150);
  const { root } = await send("DOM.getDocument", {}), { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: "#ifc-file" });
  await send("DOM.setFileInputFiles", { nodeId, files: [FX] });
  for (let k = 0; k < 60; k++) { await sleep(60); c = await cur(); if (c && c.name === "Building-Architecture.ifc") break; }
  ok(c && c.schema === "IFC4X3_ADD2" && c.label === "IFC 4.3", "K19.a: a buildingSMART sample in IFC 4.3 opens from the file input", JSON.stringify(c && [c.schema, c.label]));
  ok(c && c.counts.IFCWALL === 4 && c.counts.IFCSLAB === 3 && c.counts.IFCSPACE === 2, "K19.a: its counts: 4 IfcWall, 3 IfcSlab, 2 IfcSpace");
  ok(c && c.tally.none === 0 && c.tally.partial === 0 && c.tally.drawn === 14, "K19.a: every one of its 14 shapes is drawn", JSON.stringify(c && c.tally));
  ok(await shown('#ifcview [data-ifcv="alldrawn"]'), "K19.a: the inspector says that every shape is drawn");
  // the first fit is the house; the marker about 30 m away is still drawn and "Show all" takes it in
  const fitR = await run(`(() => { const g = bimTest.ifcView.current().geo, d = (b) => Math.hypot(...b.hi.map((v, i) => v - b.lo[i])); return [d(g.main), d(g.box)]; })()`);
  ok(fitR[0] < 15 && fitR[1] > 40 && await shown('#ifcview [data-act="ifcv-fitall"]'), "the first fit takes in the house, not the far marker; Show all is offered", JSON.stringify(fitR.map(Math.round)));
  await click('#ifcview [data-act="ifcv-fitall"]'); await sleep(120); await shot("sample-all");
  await click('#ifcview [data-act="ifcv-fit"]'); await sleep(120);
  await click('[data-ifcv-tab="file"]'); await sleep(60);
  ok(/IFC4X3_ADD2/.test(await text('[data-ifcv="header"]')) && /mm/.test(await text('[data-ifcv="header"]')), "K19.a: the File tab shows the header and the units (mm)");
  await shot("sample");
  // a file that is not IFC: said, nothing breaks
  await run(`bimTest.ifcView.open({ text: "hello", name: "x.ifc" })`); await sleep(80);
  ok(/ISO-10303-21/.test(await text('[data-ifcv="error"]')), "a file that is not STEP text is refused with a reason");
  // raw 8-bit letters (not STEP escapes) are read as Latin text, UTF-8 as UTF-8
  await run(`(async () => { const { decodeText } = await import("./app/ui/ifcview.js"); window.__dec = [decodeText(new Uint8Array([0x47, 0xFC, 0x6E])), decodeText(new TextEncoder().encode("Gün"))]; })()`); await sleep(100);
  const dec = await run(`window.__dec`);
  ok(dec && dec[0] === "Gün" && dec[1] === "Gün", "a file with raw 8-bit letters shows them, not replacement marks", JSON.stringify(dec));
  // ---- a 2 MB file opens in under 5 s
  const big = await run(`(() => { let p = bimTest.project(); const l0 = bimTest.M.levels(p)[0].id, wt = p.families.find(f => f.category === "wall").types[0].id;
    for (let i = 0; i < 1200; i++) p = bimTest.M.addWall(p, { type: wt, a: [i * 100, 2000], b: [i * 100 + 80, 2600], level: l0 })[0];
    window.__big = p; return true; })()`);
  void big;
  await run(`(async () => { const { ifc } = await import("./app/ifc.js"); const { evaluate } = await import("./app/evaluate.js"); window.__bigText = ifc(window.__big, evaluate(window.__big)); })()`);
  await sleep(200);
  const size = await run(`window.__bigText ? window.__bigText.length : 0`);
  const t0 = Date.now();
  await run(`bimTest.ifcView.open({ text: window.__bigText, name: "big.ifc" })`);
  const ms = Date.now() - t0; c = await cur();
  ok(size > 2e6 && c && c.counts.IFCWALL >= 1200 && ms < 5000, "a 2 MB file opens in the inspector in under 5 s", `${(size / 1e6).toFixed(2)} MB, ${ms} ms (read ${c && c.ms} ms)`);
  const heap = await run(`performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : -1`);
  ok(heap < 600, "and the page's memory stays reasonable", heap + " MB");
  await key("Escape"); await sleep(60);
  ok((await st()).n === s2.n, "the project still has its own elements");
}, { port: 9003 });
