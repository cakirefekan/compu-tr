// node --experimental-websocket bim/tests/bench/privacy.mjs [http://localhost:PORT]
// The terms and privacy page and the storage note: the start card, the save state and Help say that nothing is sent;
// Help's link opens the page (in the tool's language), which loads only this site's files; "Delete saved work" does
// nothing when refused, and after a yes removes the tool's keys only, leaves an empty project and writes nothing until
// the next change.
import { check, sleep } from "./kit.mjs";

await check("privacy", async ({ run, ok, click, send, ws, until, base, shot }) => {
  const ready = () => until(`document.documentElement.dataset.ready === "1"`);
  const keys = () => run(`Object.keys(localStorage).sort()`);
  const has = (js) => run(js);
  const urls = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.method === "Network.requestWillBeSent") urls.push(m.params.request.url); });
  await send("Network.enable");

  await run(`localStorage.clear()`);
  await send("Page.navigate", { url: base + "/?lang=tr" }); await ready();
  const note = "Çalışmanız ve dosyalarınız bize gönderilmez; çalışmanız yalnızca bu tarayıcıda kalır.";
  ok(await has(`document.getElementById("card").textContent.includes(${JSON.stringify(note)})`), "the start card says so");
  ok(await has(`document.getElementById("saved").title.includes("Çalışmanız bize gönderilmez")`), "the save state's tooltip says so");
  await shot("card");
  await click(`[data-act="card-close"]`);
  await click("#help-btn");
  ok(await has(`document.querySelector("#menu-help .menu-note").textContent === ${JSON.stringify(note)}`), "Help has the note");
  ok(await has(`document.querySelector("#menu-help [data-terms]").getAttribute("href") === "/sartlar/"`), "Help links the Turkish page");
  await shot("help");
  urls.length = 0;
  await click(`#menu-help [data-terms]`);
  ok(await until(`location.pathname === "/sartlar/" && document.readyState === "complete"`), "the link opens the page");
  ok(await has(`document.querySelectorAll("main section").length === 10 && document.styleSheets[0].cssRules.length > 5`), "its ten sections, styled");
  await shot("page-tr");
  await click(`a[hreflang="en"]`);
  ok(await until(`location.pathname === "/sartlar/en/" && document.documentElement.lang === "en"`), "the English page");
  ok(urls.every(u => u.startsWith(base + "/")), "only this site is asked for anything", urls.join(" "));
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 700, deviceScaleFactor: 1, mobile: true }); await sleep(200);
  ok(await has(`document.documentElement.scrollWidth <= 360`), "no sideways overflow on a phone");
  await shot("page-en-phone");
  await send("Emulation.clearDeviceMetricsOverride");

  await send("Page.navigate", { url: base + "/?lang=en" }); await ready();
  ok(await has(`document.querySelector("#menu-help [data-terms]").getAttribute("href") === "/sartlar/en/"`), "in English the link is the English page");
  await send("Page.navigate", { url: base + "/?lang=tr" }); await ready();

  // ---- a change is kept even when the page is left at once
  await run(`localStorage.removeItem("compu-bim:autosave")`);
  await click("#help-btn"); await click(`#menu-help [data-cmd="help.sample"]`);
  await click("#help-btn"); await click(`#menu-help [data-terms]`);
  ok(await until(`location.pathname === "/sartlar/" && document.readyState === "complete"`), "left for the terms page");
  ok(await has(`(JSON.parse(localStorage.getItem("compu-bim:autosave") || "{}").elements || []).some(e => e.category === "wall")`), "the sample house was kept");
  await click(`a[href="/?lang=tr"]`); await ready();

  // ---- Delete saved work
  await click("#help-btn"); await click(`#menu-help [data-cmd="help.sample"]`); await sleep(1400);
  await run(`(() => { localStorage.setItem("compu-bim:lang", "tr"); localStorage.setItem("compu-bim:autosave:unreadable", "x"); localStorage.setItem("compu-bim-pilot-taslak", "p"); localStorage.setItem("other-thing", "o"); })()`);
  const before = await keys();
  const walls = () => run(`bimTest.project().elements.filter(e => e.category === "wall").length`);
  const had = await walls();
  await run(`(() => { window.asked = []; window.answer = false; window.confirm = (s) => { window.asked.push(s); return window.answer; }; })()`);
  await click("#help-btn"); await click(`#menu-help [data-cmd="file.clearStored"]`); await sleep(200);
  ok(await has(`window.asked.length === 1`), "it asks first");
  ok(JSON.stringify(await keys()) === JSON.stringify(before) && (await walls()) === had && had > 0, "No: nothing changes");
  await run(`window.answer = true`);
  await click("#file-btn"); await click(`#menu-file [data-cmd="file.clearStored"]`); await sleep(1500);
  ok(JSON.stringify(await keys()) === JSON.stringify(["compu-bim-pilot-taslak", "other-thing"]), "Yes: only the tool's keys are gone, and stay gone", JSON.stringify(await keys()));
  ok((await walls()) === 0 && await has(`bimTest.S.h.past.length === 0`), "an empty project, no undo back to the old one");
  ok(await has(`document.getElementById("saved").dataset.state === "gone"`), "the save state says it is deleted");
  await shot("deleted");
  await click("#help-btn"); await click(`#menu-help [data-cmd="help.sample"]`); await sleep(1400);
  ok((await keys()).includes("compu-bim:autosave"), "the next change is saved again");
}, { port: 9300 });
