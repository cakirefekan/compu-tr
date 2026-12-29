// node --experimental-websocket bim/tests/bench/exam.mjs [http://localhost:PORT]
// The practice exam page (bim/lessons/exam/, served from bim/lessons: it is lesson material, not part of the tool's
// site) in the browser: it loads in TR and EN, offers the three lengths with their
// question counts and the honest note, a full round has one question per objective and is scored 100 % when every
// answer is right, the options and Next work by clicks, an untimed short round left unanswered scores 0 with every
// question in the review, the timer ends a round when the time is up, the start page names no other program, and there
// are no console errors.
// Without an address, a php server of its own on port 8411 serving bim/lessons, stopped at the end. With one, it must
// serve bim/lessons (the page is at /exam/).
import { page, sleep } from "../../../3d/tests/bench/chrome.mjs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { names } from "../brand-words.mjs";

const pub = fileURLToPath(new URL("../../lessons/", import.meta.url));
let base = process.argv[2], server = null;
if (!base) { base = "http://localhost:8411"; server = spawn("php", ["-S", "localhost:8411", "-t", pub], { stdio: "ignore" }); await sleep(600); }
base = base.replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more !== "" ? "  " + more : "")); if (!c) failed++; return c; };
try {
  await page(async ({ run, send, ws }) => {
    const errors = [];
    ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value).join(" ")); });
    const open = async (q) => {
      await send("Page.navigate", { url: base + "/exam/" + q });
      for (let i = 0; i < 200; i++) { try { if (await run("document.documentElement.dataset.ready === '1'")) return true; } catch { /* loading */ } await sleep(50); }
      return false;
    };
    ok(await open("?lang=en"), "the exam page loads");
    ok(await run("document.title") === "Practice exam · BIM path", "its title in English");
    const opts = await run("[...document.querySelectorAll('fieldset label')].map(l => l.textContent.trim())");
    ok(opts[0] === "Short (33 questions)" && opts[1].startsWith("Full (65 questions") && opts[2].startsWith("Long (130 questions"), "three lengths with their counts", opts.slice(0, 3).join(" | "));
    ok(/65 minutes/.test(opts[3]), "the default time is a minute per question", opts[3]);
    ok(/knowledge check/.test(await run("document.getElementById('note').textContent")), "the honest note is on the start page");
    ok(!names(await run("document.body.innerText")), "the start page names no other program");
    await run("document.getElementById('lang').click()");
    ok(await run("document.getElementById('title').textContent") === "Deneme sınavı", "the page in Turkish");
    await run("document.getElementById('lang').click()");

    // a full round answered right through the page's hooks
    const n = await run("window.exam.start('full', 11).length");
    ok(n === 65, "a full round has 65 questions", n);
    const objs = await run("(() => { const b = window.exam.bank, q = new Map(b.questions.map(x => [x.id, x])); return new Set(window.exam.state().ids.map(id => q.get(id).objective)).size; })()");
    ok(objs === 65, "one question per objective", objs);
    ok(await run("document.getElementById('qno').textContent") === "Question 1 of 65", "the question counter");
    ok(/Time left 6[45]:\d\d/.test(await run("document.getElementById('timer').textContent")), "the timer runs");
    // the first question by clicks: the right option, then Next
    const first = await run("(() => { const s = window.exam.state(), b = window.exam.bank; return b.questions.find(x => x.id === s.ids[0]).answer; })()");
    // (options are shown shuffled: the right one is found by its stored index, the input's value)
    await run(`document.querySelector('#question input[value="${first}"]').click()`);
    const shown = await run("[...document.querySelectorAll('#question input')].map(i => Number(i.value))");
    ok(shown.length >= 3 && [...shown].sort().every((v, i) => v === i), "every option is shown once, in the round's order", shown.join(","));
    await run("document.getElementById('next').click()");
    ok(await run("document.getElementById('qno').textContent") === "Question 2 of 65", "Next goes to question 2");
    ok(await run("window.exam.state().answers[window.exam.state().ids[0]]") === first, "the clicked option is kept");
    ok(await run("document.querySelectorAll('.dots button.done').length") === 1, "the answered question is marked");
    await run("(() => { const s = window.exam.state(), b = window.exam.bank, q = new Map(b.questions.map(x => [x.id, x])); s.ids.forEach((id, i) => { s.answers[id] = q.get(id).answer; }); })()");
    await run("window.exam.finish()");
    ok(await run("document.getElementById('result').textContent") === "Result: 65 of 65 right (100 %)", "every answer right scores 100 %");
    ok(await run("document.querySelectorAll('table tr').length") === 4, "a row per domain");

    // a short untimed round, nothing answered
    ok(await run("window.exam.start('short', 5, false).length") === 33, "a short round has 33 questions");
    ok(await run("document.getElementById('timer').textContent") === "", "untimed: no timer");
    await run("window.exam.finish()");
    ok(await run("document.getElementById('result').textContent") === "Result: 0 of 33 right (0 %)", "nothing answered scores 0");
    ok(await run("document.querySelectorAll('#review li').length") === 33, "every question in the review, with its right answer");
    ok(/Lesson \d\d-/.test(await run("document.querySelector('#review li .why:last-child').textContent")), "the review names the lesson");

    // the time runs out
    await run("window.exam.start('short', 9, true); window.exam.state().ends = Date.now() - 1");
    await sleep(1500);
    ok(await run("document.getElementById('main').textContent.includes('Time is up.')"), "the round ends when the time is up");
    ok(errors.length === 0, "no errors in the console", errors.join(" | "));
  });
} finally {
  if (server) { const gone = new Promise(r => server.on("exit", r)); server.kill(); await gone; }
}
console.log("exam: " + (failed ? failed + " FAILED" : "all ok"));
process.exitCode = failed ? 1 : 0;
