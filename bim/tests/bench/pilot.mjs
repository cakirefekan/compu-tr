// node --experimental-websocket bim/tests/bench/pilot.mjs [http://localhost:PORT]
// The pilot form in a real browser (bim/public/pilot/): only the age question at first, and "no" ends it with nothing
// stored; after "yes" the notice comes before any question, its box and the consent box unticked, and nothing is in
// the browser's storage until the notice is read; then the draft is one localStorage entry (compu-bim-pilot-taslak).
// Lesson 01 is filled (a clock started and stopped, minutes typed, a stuck place, the check result, the difficulty,
// the questions, a comment); a picture is refused; two of the tool's exports are attached (its project file with a
// made-up name in its people fields, and its IFC): the people fields and the project name are shown and cleared; the
// preview lists what the zip holds; the zip is downloaded and checked (its name, answers.json, the files renamed and
// cleared, the notice with the boxes as left). After saving, the form offers to delete the draft. A reload first asks
// whether the draft is theirs and shows none of it; "yes" restores it (without the files), names the clock that was
// running and stopped, and keeps the draft's language; "no" deletes it unseen (F-SHARED-COMPUTER). "Verilerimi sil"
// removes the entry and empties the form, and after a reload the age question comes first again. The English page. All with no request to another
// origin, and no console errors. Without an address, a php server of its own on port 9200, stopped at the end.
import { page, sleep } from "../../../3d/tests/bench/chrome.mjs";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { names } from "../brand-words.mjs";
import { unzip } from "../../../scripts/unzip.mjs";
import { auditOf, MARK } from "../../public/pilot/files.js";

const pub = fileURLToPath(new URL("../../public/", import.meta.url)), fx = (f) => fileURLToPath(new URL("../../lessons/18-capstone-projects/fixtures/" + f, import.meta.url));
const work = mkdtempSync(join(tmpdir(), "bench-pilot-")), dl = join(work, "downloads");
// (a made-up person, for the test)
const PERSON = "Deniz Örnekoğlu";
const proj = JSON.parse(readFileSync(fx("brief-1-project.json"), "utf8"));
proj.sheets[0].values.drawnBy = PERSON; proj.info.author = PERSON;
const projFile = join(work, "Deniz-proje.json"), ifcFile = join(work, "Deniz-model.ifc"), png = join(work, "ekran.png");
writeFileSync(projFile, JSON.stringify(proj, null, 1) + "\n");
writeFileSync(ifcFile, readFileSync(fx("brief-1-project.ifc")));
writeFileSync(png, new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
let base = process.argv[2], server = null;
if (!base) { base = "http://localhost:9200"; server = spawn("php", ["-S", "localhost:9200", "-t", pub], { stdio: "ignore" }); await sleep(700); }
base = base.replace(/\/$/, "");
const origin = new URL(base).origin;
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more !== "" ? "  " + more : "")); if (!c) failed++; return c; };
try {
  await page(async ({ run, send, ws }) => {
    const errors = [], requests = [];
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value).join(" "));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url || "")) errors.push(m.params.entry.text);
      if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
    });
    await send("Network.enable"); await send("Log.enable");
    await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl }).catch(() => send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: dl }));
    const open = async (u) => { await send("Page.navigate", { url: u }); for (let i = 0; i < 200; i++) { try { if (await run("document.documentElement.dataset.ready === '1'")) return true; } catch { /* loading */ } await sleep(50); } return false; };
    const shown = (id) => run(`!document.getElementById(${JSON.stringify(id)}).hidden`);
    const click = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).click()`);
    const type = (sel, v) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    const setFiles = async (sel, paths) => { const { root } = await send("DOM.getDocument", { depth: -1 }), { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: sel }); await send("DOM.setFileInputFiles", { nodeId, files: paths }); };
    const draft = () => run(`localStorage.getItem("compu-bim-pilot-taslak")`);
    const storageKeys = () => run(`Object.keys(localStorage)`);
    const text = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).textContent`);
    const L = "details.lesson[data-n='01'] ";

    // a clean browser: the tool's own origin, its storage emptied
    await open(base + "/pilot/"); await run("localStorage.clear()");
    ok(await open(base + "/pilot/"), "the form loads");
    ok(await shown("s-age") && !(await shown("s-notice")) && !(await shown("s-form")), "F-AGE-18: only the age question at first");
    await click("#age-no");
    ok(await shown("s-minor") && !(await shown("s-notice")) && !(await shown("s-form")) && !(await shown("s-consent")), "F-AGE-18: no ends it; nothing else is asked");
    ok((await storageKeys()).length === 0, "nothing stored for someone under 18");
    await click("#age-back"); await click("#age-yes");
    ok(await shown("s-notice") && !(await shown("s-form")) && !(await shown("s-consent")), "N-BEFORE: the notice before any question");
    const notice = await text("#n-body");
    ok(notice.includes("Kanun'un 11'inci maddesi kapsamındaki haklarınız") && notice.includes("[VERİ SORUMLUSU]") && notice.includes("bize hiçbir şey gönderilmez"), "the notice is shown, with its placeholders");
    ok(!(await run("document.getElementById('ack').checked")), "N-ACK-ONLY: its box comes unticked");
    ok((await storageKeys()).length === 0, "N-BEFORE: nothing stored before the notice is read");
    await click("#ack"); await sleep(400);
    ok(await shown("s-form") && await shown("s-consent"), "after the notice: the consent text and the form");
    ok(!(await run("document.getElementById('c-quotes').checked")), "C-SPECIFIC-UNTICKED: the consent box comes unticked");
    ok(JSON.stringify(await storageKeys()) === JSON.stringify(["compu-bim-pilot-taslak"]), "F-DRAFT-LOCAL: one entry, the draft", JSON.stringify(await storageKeys()));
    await type("#code", "ö1"); await sleep(400);
    ok((await run("document.getElementById('code').value")) === "Ö1" && !(await run("document.getElementById('save').disabled")), "the code is read as Ö1 and saving is possible");

    // lesson 01
    await run(`document.querySelector("${L}").open = true`);
    await click(L + "tr[data-part='tutorial'] .go"); await sleep(1300);
    ok((await text(L + "tr[data-part='tutorial'] .clock")) !== "0:00", "the tutorial's clock runs");
    await click(L + "tr[data-part='reading'] .go"); await sleep(200);
    ok(!(await run(`document.querySelector("${L}tr[data-part='tutorial']").classList.contains("running")`)) && await run(`document.querySelector("${L}tr[data-part='reading']").classList.contains("running")`), "one clock at a time");
    await click(L + "tr[data-part='reading'] .go");
    await type(L + "tr[data-part='tutorial'] .typed", "64");
    await click(L + ".stuck-add"); await type(L + ".stuck-row .s-step", "4"); await type(L + ".stuck-row .s-text", "katman sırası");
    await type(L + ".result", "warn"); await run(`document.querySelector("${L}input.d[value='4']").click()`);
    await type(L + ".q-correct", "50"); await type(L + ".comment", "Adım 4 uzun sürdü.");
    ok((await run(`document.querySelectorAll("${L}.free-warn").length`)) === 3, "F-SPECIAL-DATA-WARNING: above each free-text field of the lesson");
    await setFiles(L + ".files-in", [png]); await sleep(300);
    ok(/Resim/.test(await text("#status")) && (await run(`document.querySelectorAll("${L}ul.files > li").length`)) === 0, "F-NO-SCREENSHOTS: a picture is refused");
    await run(`document.querySelector("${L}").open = true`);
    await setFiles(L + ".files-in", [projFile, ifcFile]); await sleep(500);
    const items = await run(`[...document.querySelectorAll("${L}ul.files > li")].map(li => li.textContent)`);
    ok(items.length === 2, "two of the tool's exports attached");
    ok(items[0].includes(PERSON) && items[0].includes("Capstone 18-1") && items[1].includes("Capstone 18-1"), "F-PEOPLE-FIELDS: the people fields and the project name are shown");
    ok(await run(`[...document.querySelectorAll("${L}.f-clear")].every(b => b.checked)`), "clearing is ticked");
    const prev = await run(`[...document.querySelectorAll("#preview li")].map(li => li.textContent)`);
    ok(prev.length === 4 && prev[0].startsWith("answers.json") && prev[2].startsWith("files/01/L01-o1-1.json") && prev[3].startsWith("files/01/L01-o1-2.ifc"), "F-PREVIEW: the list of what the zip holds", JSON.stringify(prev));
    await sleep(400);
    const d = await draft();
    ok(d && d.includes("katman sırası") && !d.includes("ISO-10303-21") && !d.includes(PERSON), "the draft holds the answers, no file");

    // the zip
    ok(!(await shown("after-save")), "no offer to delete before saving");
    await click("#save"); let zipName = null;
    for (let i = 0; i < 60 && !zipName; i++) { await sleep(100); zipName = existsSync(dl) ? readdirSync(dl).find(f => f.endsWith(".zip")) : null; }
    const today = new Date(), stamp = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    ok(zipName === `pilot-o1-${stamp}.zip`, "one zip, pilot-<code>-<date>.zip", zipName);
    if (zipName) {
      const e = unzip(readFileSync(join(dl, zipName)));
      ok(JSON.stringify(e.map(x => x.name)) === JSON.stringify(["answers.json", "aydinlatma-metni.txt", "files/01/L01-o1-1.json", "files/01/L01-o1-2.ifc"]), "answers, the notice and the two files, renamed");
      const a = JSON.parse(new TextDecoder().decode(e[0].data)), l1 = a.lessons.find(l => l.n === "01");
      ok(a.code === "Ö1" && a.adult === true && a.notice.read === true && a.consent.quotes === false, "answers.json: the code, 18+, the notice read, no consent");
      ok(l1.minutes.tutorial === 64 && l1.typed.tutorial === true && l1.check.result === "warn" && l1.difficulty === 4 && l1.questions.correct === 50 && l1.stuck[0].text === "katman sırası" && l1.comment === "Adım 4 uzun sürdü.", "answers.json: lesson 01 as filled");
      const pj = new TextDecoder().decode(e[2].data), p = JSON.parse(pj);
      ok(!pj.includes(PERSON) && p.name === "L01" && p.sheets[0].values.drawnBy === MARK && p.info.author === MARK, "the project file is cleared");
      ok(auditOf("ifc", e[3].data).length === 0 && !new TextDecoder().decode(e[3].data).includes("Capstone 18-1"), "the IFC is cleared");
      const nt = new TextDecoder().decode(e[1].data);
      ok(nt.includes("[x] Aydınlatma metnini okudum, bilgi edindim.") && nt.includes("[ ] Formda yazdıklarımdan kısa alıntıların"), "the notice the student read is in the zip, the boxes as left");
    }
    ok(await shown("after-save") && /Ortak bir bilgisayar/.test(await text("#after-save")), "F-SHARED-COMPUTER: after saving, the form offers to delete the draft");

    // a clock left running when the page closes
    await click(L + "tr[data-part='questions'] .go"); await sleep(1200);
    // (the attached files are removed first: with files and a change since the zip, leaving the page asks first)
    await click(L + ".f-remove"); await click(L + ".f-remove"); await sleep(200);

    // the draft comes back, without the files, once it is theirs
    ok(await open(base + "/pilot/"), "the form opens again");
    ok(await shown("s-draft") && !(await shown("s-form")) && !(await shown("s-age")) && !(await shown("s-notice")), "F-SHARED-COMPUTER: a draft found: only the question whether it is theirs");
    ok(!/Ö1|katman sırası|Adım 4/.test(await run("document.body.innerText")) && (await run("document.getElementById('code').value")) === "", "none of the draft is on the page before that");
    await click("#draft-mine"); await sleep(200);
    ok(await shown("s-form") && await shown("restored") && (await run("document.getElementById('code').value")) === "Ö1", "the draft is restored");
    ok(await shown("stopped") && /Ders 01, Sorular/.test(await text("#stopped")), "the clock that ran when the page closed is named as stopped", await text("#stopped"));
    ok((await run(`document.querySelector("${L}.typed").value`)) === "64" && (await run(`document.querySelector("${L}.comment").value`)) === "Adım 4 uzun sürdü." && (await run(`document.querySelectorAll("${L}ul.files > li").length`)) === 0, "its answers are back, its files are not");

    // the draft's language is kept
    await click("#lang"); await sleep(400);
    ok(await open(base + "/pilot/"), "opened again");
    await click("#draft-mine"); await sleep(200);
    ok((await text("#n-title")) === "Privacy notice", "the draft's language comes back, not the address's");
    await click("#lang"); await sleep(400);

    // Verilerimi sil
    await run("window.confirm = () => true");
    ok((await text("#wipe")) === "Verilerimi sil", "the button is there");
    await click("#wipe"); await sleep(400);
    ok((await storageKeys()).length === 0, "Verilerimi sil: the entry is gone");
    ok(await shown("s-age") && !(await shown("s-form")) && (await run("document.getElementById('code').value")) === "", "Verilerimi sil: the form is empty, the age question first");
    await open(base + "/pilot/");
    ok(await shown("s-age") && (await storageKeys()).length === 0, "after a reload: still nothing, the age question first");

    // a draft that is not theirs is deleted unseen
    await click("#age-yes"); await click("#ack"); await type("#code", "Ö2"); await sleep(500);
    ok((await storageKeys()).length === 1, "a new draft");
    await open(base + "/pilot/"); await click("#draft-not"); await sleep(200);
    ok((await storageKeys()).length === 0 && await shown("s-age") && (await run("document.getElementById('code').value")) === "", "F-SHARED-COMPUTER: no, delete it: gone unseen, the age question first");

    // English
    ok(await open(base + "/pilot/?lang=en"), "the English page");
    await click("#age-yes");
    ok((await text("#n-title")) === "Privacy notice" && (await text("#t-ageQ")) === "Are you 18 or older?" && (await text("#wipe")) === "Delete my data", "in English");
    ok((await storageKeys()).length === 0, "still nothing stored before the notice");

    const other = requests.filter(u => !u.startsWith(origin + "/") && !u.startsWith("blob:") && !u.startsWith("data:"));
    ok(other.length === 0, "F-OFFLINE: no request to another origin", other.slice(0, 3).join(" "));
    ok(requests.every(u => !u.startsWith(origin) || /\/pilot\/|\/core\/zip\.js|favicon/.test(u)), "only the form's own files are asked for", requests.filter(u => !/\/pilot\/|\/core\/zip\.js|favicon/.test(u)).slice(0, 3).join(" "));
    ok(!names(await run("document.documentElement.outerHTML")), "F-NO-BRAND: no other program's name on the page");
    ok(errors.length === 0, "no console errors", errors.slice(0, 3).join(" | "));
  });
} finally {
  if (server) server.kill();
  rmSync(work, { recursive: true, force: true });
}
console.log(failed ? `pilot.mjs: ${failed} FAILED` : "pilot.mjs: all ok");
process.exitCode = failed ? 1 : 0;
