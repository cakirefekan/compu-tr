// node --experimental-websocket bim/tests/bench/terms.mjs [http://localhost:PORT]
// The English terms of the trade (bim/lessons/terms.json through app/terms.js) in the Turkish interface: the hover
// hint of a rail tool and of an All tools button names the term; the properties panel's category, its two captions
// and a group's summary carry it in their tooltip (the category with its IFC class); the command search finds a tool
// by its English term. In the English interface the hints stay as they were.
import { check, sleep } from "./kit.mjs";

await check("terms", async ({ run, ok, click, key, send, mod, until, base }) => {
  const title = (sel) => run(`document.querySelector(${JSON.stringify(sel)})?.getAttribute("title") || ""`);
  const open = async (lang) => {
    await run(`localStorage.clear()`);
    await send("Page.navigate", { url: base + "/?lang=" + lang });
    await until(`document.documentElement.dataset.ready === "1"`);
    if (await run(`!!document.querySelector("#card") && !!document.querySelector("#card").getClientRects().length`)) await click(`[data-card="blank"]`);
    await run(`bimTest.run("help.sample")`); await sleep(200); await key("Escape");
  };
  const selectWall = async () => { await run(`(() => { const w = bimTest.project().elements.find(e => e.category === "wall"); bimTest.select([w.id]); })()`); await sleep(150); };

  await open("tr");
  const rail = await title(`#tools [data-tool="wall"]`);
  ok(/^Duvar \(2\): .+ · İngilizcesi: wall$/.test(rail), "the rail's Wall: its hint ends with the English term", rail);
  ok(/İngilizcesi: door$/.test(await title(`#tools [data-tool="door"]`)) && /İngilizcesi: section$/.test(await title(`#tools [data-tool="section"]`)), "Door and Section too");
  ok(!/İngilizcesi/.test(await title(`#tools [data-tool="select"]`)), "Select has no term (it is no concept of the trade)");
  await key("0");
  const all = await title(`#allsheet [data-tool="callout"]`);
  ok(/İngilizcesi: callout$/.test(all), "All tools: Callout's hint names the term", all);
  await key("Escape");

  await selectWall();
  const cat = await title(`#props .props-head .cat`);
  ok(cat === "İngilizcesi: wall · IfcWall", "the panel's category: the term and its IFC class", cat);
  ok(await title(`#props [data-block="instance"] h3.cap`) === "İngilizcesi: instance parameter", "This element's values: instance parameter");
  ok(await title(`#props [data-block="type"] h3.cap`) === "İngilizcesi: type parameter", "The type's values: type parameter");
  const g = await title(`#props summary[data-sum="i-constraints"]`);
  ok(g === "İngilizcesi: constraints", "the Constraints group's summary", g);

  await key("k", mod);
  await run(`(() => { const i = document.getElementById("palette-q"); i.value = "wall"; i.dispatchEvent(new Event("input")); })()`); await sleep(60);
  const found = await run(`[...document.querySelectorAll("#palette-list li[data-cmd]")].map(li => li.dataset.cmd)`);
  ok(found[0] === "tool.wall", "the search: 'wall' finds Duvar first", JSON.stringify(found.slice(0, 3)));
  await key("Escape");

  await open("en");
  const en = await title(`#tools [data-tool="wall"]`);
  ok(/^Wall \(2\): /.test(en) && !/In English/.test(en), "in English the rail's hint is as before", en);
  await selectWall();
  ok(await title(`#props .props-head .cat`) === "" && await title(`#props summary[data-sum="i-constraints"]`) === "", "and the panel's titles have no tooltip");
}, { port: 8406 });
