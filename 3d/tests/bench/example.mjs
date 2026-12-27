// node --experimental-websocket 3d/tests/bench/example.mjs [http://localhost:8095] [--sheets] [--write]
// The example house (public/examples/iki-katli-ev.json) made ready to hand in, through the tool itself: its grid,
// what each room is for, doors 90 clear, guards at the two windows down to the floor, the plot's level, what is of
// the building and what of the site, the coats made again, two views, the sheet set. Run it again after a change to
// the coats or the sheets: what is there already is left as it is (--sheets: the sheet set is made anew, as
// "Takımı baştan kur" makes it). Needs the dev server (see bench.mjs); without --write it only says what would be written.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { page, sleep } from "./chrome.mjs";

const base = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095", file = new URL("../../public/examples/iki-katli-ev.json", import.meta.url);
await page(async ({ run, send }) => {
  await send("Page.navigate", { url: base + "/?ui=tr" }); await sleep(2500);
  const said = JSON.parse(await run(`await (async () => {
    const SC = await import("/app/scene.js"), M = await import("/app/mesh.js"), MK = await import("/app/make.js"), PS = await import("/app/plansvg.js");
    window.ed = compu3dTest.ed; ed.replace(SC.parse(await (await fetch("/examples/iki-katli-ev.json", { cache: "no-store" })).json(), {}));
    window.named = (n) => { const o = ed.scene.objects.find(x => x.name === n); if (!o) throw new Error("no " + n); return o; };
    window.settle = async () => { await new Promise(r => setTimeout(r, 60)); for (let i = 0; ed.settling && i < 900; i++) await new Promise(r => setTimeout(r, 10)); };
    ed.setSection(null); ed.setView("persp"); ed.enter("");
    // (the names of all that stands there: nothing may go missing on the way)
    const names = () => ed.scene.objects.map(o => o.name).sort(), was = names();

    // the grid through the columns: 1 to 3 across the page, A to C up it, 1 m past the building
    const X = [15, 600, 985], Y = [15, 470, 785], O = 100;
    ed.setGuides([...X.map((x, i) => MK.axisGuide({ p: [x, 0 - O], end: [x, 800 + O], name: String(i + 1) })), ...Y.map((y, i) => MK.axisGuide({ p: [0 - O, y], end: [1000 + O, y], name: "ABC"[i] }))]);
    // the project's facts: a plot of nobody's
    ed.setDoc("project", { name: "İki katlı ev", ada: "101", parsel: "5", stage: "uygulama", ...(ed.scene.doc?.project || {}) });

    for (const [n, use] of Object.entries({ "Salon": "salon", "Giriş holü": "hol", "Mutfak": "mutfak", "Misafir WC": "wc", "Yatak odası 1": "yatak", "Yatak odası 2": "yatak", "Hol": "hol", "Banyo": "banyo" })) ed.setData([named(n).id], { use });
    ed.setData([named("Merdiven").id], { use: "konut_ici" }); ed.setData([named("Kapı").id], { use: "daire" });
    // the canopy is the building's, the steps and their railing the garden's
    for (const n of ["Giriş saçağı (cam)", "Saçak taşıyıcıları"]) ed.setData([named(n).id], { site: false });
    for (const n of ["Giriş sahanlığı ve basamakları", "Giriş yolu", "Giriş korkuluğu", "Tretuvar"]) ed.setData([named(n).id], { site: true });
    // up on its plans is north, said and not only taken for so
    if (!ed.northGiven) ed.setNorth(0);
    // heights are counted from the ground made level round the house
    ed.setRecipeParams(ed.scene.objects.find(o => o.kind === "parcel").id, { kot: -45 });

    // 1 m clear at the entrance, 90 cm inside (the frame takes 5 on each side); the guest wc's as high as the others
    for (const [n, width] of [["Kapı", 110], ["Kapı 2", 100], ["Kapı 3", 100], ["Kapı 4", 100], ["Kapı 5", 100], ["Kapı 6", 100], ["Kapı 7", 100]]) { const d = named(n); if (d.recipe.params.width !== width || d.recipe.params.height !== 217) { ed.setItemParams(d.id, { width, height: 217 }, "one"); await settle(); } }
    // three of them 5 cm along their wall, so that 25 cm of it is left beside the column
    for (const [n, i, at] of [["Kapı 2", 1, 380], ["Kapı 4", 1, 380], ["Kapı 3", 0, 690]]) { const d = named(n), by = at - d.pos[i]; if (Math.abs(by) > 0.01 && Math.abs(by) < 10) { ed.moveBy(i ? [0, by, 0] : [by, 0, 0], d.id); await settle(); } }

    // the two windows down to the floor: a guard of glass between flat bars before each, 1,10 over the finished floor
    const boxes = (l) => { const v = [], f = []; for (const [a, b] of l) { const m = M.box(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lo = M.bounds(m.v).lo, k = v.length; v.push(...m.v.map(p => p.map((x, i) => x - lo[i] + a[i]))); f.push(...m.f.map(x => x.map(l2 => l2.map(i => i + k)))); } return { v, f }; };
    const st = ed.scene.objects.find(o => o.kind === "storey" && !o.elevation), add = [];
    for (const n of ["Pencere 3", "Pencere 4"]) {
      const w = named(n), y0 = w.pos[1] - w.recipe.params.width / 2, y1 = w.pos[1] + w.recipe.params.width / 2, name = "Korkuluk (" + n + ")"; if (ed.scene.objects.some(o => o.name === name)) continue;
      // (in front of the sill, 1 off it)
      const x0 = -15, x1 = -11, z0 = 14, z1 = 117, one = (name, part, color, l, more) => add.push({ id: SC.newId(), kind: "railing", name, part, color, pos: [0, 0, 0], rot: [0, 0, 0], mesh: boxes(l), type: SC.newId("t"), parent: st.id, made: "", ...more });
      one(name, "guard", "#3b3e42", [[[x0, y0 - 4, z0], [x1, y0, z1]], [[x0, y1, z0], [x1, y1 + 4, z1]], [[x0, y0, z1 - 4], [x1, y1, z1]], [[x0, y0, z0], [x1, y1, z0 + 4]]]);
      one("Korkuluk camı (" + n + ")", "glass", "#bcd6e6", [[[x0 + 1.5, y0, z0 + 4], [x1 - 1.5, y1, z1 - 4]]], { opacity: 0.35 });
    }
    if (add.length) ed.addObjects(add, {});
    ed.select([]); await settle();

    // the coats, all anew
    const r = await ed.floorLayers(); await settle(); if (r && r.err) throw new Error(r.err);
    // the two sections the sheets are of
    if (!ed.scene.doc?.sections) ed.setDoc("sections", PS.sectionsOf(ed.scene).map(s => ({ id: s.id, name: s.name, p: s.p.slice(), n: s.n.slice() })));
    const now = names(), left = was.slice(), more = now.filter(n => { const i = left.indexOf(n); if (i >= 0) left.splice(i, 1); return i < 0; });
    return JSON.stringify({ gone: left, more });
  })()`));
  console.log("gone:", said.gone.join(", ") || "-", "\nnew:", said.more.join(", ") || "-");
  assert.deepEqual(said.gone, [], "something of the house went missing");

  // two views, as a reader keeps them: the house from the garden, and cut open
  const view = async (name, look) => {
    if (await run(`(ed.scene.doc.views || []).some(v => v.name === ${JSON.stringify(name)})`)) return;
    await run(`${look}; 0`); await sleep(700);
    await run(`document.querySelector('.c3-vwbtn[data-vw="views"]').click(); document.querySelector('.c3-vwpop [data-v="save"]').click(); 0`); await sleep(400);
    await run(`(() => { const i = document.querySelector('.c3-vwpop input'); i.value = ${JSON.stringify(name)}; i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); document.querySelector('.c3-vwbtn[data-vw="views"]').click(); })()`); await sleep(300);
  };
  const cam = (pos, target, section) => `ed.applyView({ view: "persp", cam: { type: "persp", pos: ${JSON.stringify(pos)}, target: ${JSON.stringify(target)} }, section: ${JSON.stringify(section || null)}, phase: 99, wallView: "finished", storey: "", filter: null })`;
  await view("Girişten", cam([1950, -700, 420], [520, 330, 270]));
  await view("Kesit perspektif", cam([2150, -350, 720], [420, 400, 260], { n: [1, 0, 0], p: [780, 0, 0] }));
  await run(`ed.setSection(null); ed.setView("persp"); 0`);

  // the sheet set, as the panel makes it (the two views after the elevations, the lists and the area table last)
  if (process.argv.includes("--sheets")) await run(`ed.setDoc("sheets", { prefix: "M", list: [], skip: [] }); 0`);
  if (!(await run(`(ed.scene.doc.sheets?.list || []).length`))) {
    await run(`document.querySelector('[data-dock="sheets"]').click(); 0`); await sleep(600);
    await run(`document.querySelector('[data-sht="make"]').click(); 0`);
    for (let i = 0; i < 100 && !(await run(`(ed.scene.doc.sheets?.list || []).length > 9 && !document.querySelector(".c3-sht-busy").textContent`)); i++) await sleep(300);
    await run(`document.querySelector('[data-dock="sheets"]').click(); 0`);
  }
  await run(`ed.enter(""); ed.select([]); ed.setSection(null); ed.setView("persp"); ed.frameForFilm?.(); 0`); await sleep(300);
  // the marks of its doors, windows and rooms as the lists give them now
  await run(`await (async () => { const S = await import("/app/schedule.js"); S.keepMarks(ed, "tr"); })()`);
  // (no id of a project's own: each reader who opens it gets a new one)
  const text = await run(`await (async () => { const SC = await import("/app/scene.js"), j = SC.toJSON(ed.scene); if (j.doc?.project) delete j.doc.project.guid; j.view = { name: "persp" }; return JSON.stringify(j); })()`);
  const j = JSON.parse(text); console.log((Buffer.byteLength(text) / 1e6).toFixed(2) + " MB,", j.objects.length, "objects;", j.doc.sheets.list.map(s => s.no + " " + s.type).join(", "));
  assert.ok(Buffer.byteLength(text) < 4e6, "under 4 MB");
  if (process.argv.includes("--write")) { writeFileSync(file, text); console.log("written"); }
});
