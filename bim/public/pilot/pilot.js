// The pilot form's page: draws form.js's state. Nothing leaves the page but the zip the student saves (a download
// made here). The draft goes to localStorage under DRAFT_KEY only from the form stage on (after 18+ and the notice);
// "Verilerimi sil" removes it. Attached files stay in memory. A draft found on opening is not shown until the person
// says it is theirs (a shared computer); after saving the zip the form offers to delete the draft.
import { S, NOTICE, CONSENT, CORE_CONSENT } from "./strings.js";
import { PILOT_LESSONS, PARTS, RESULTS, DRAFT_KEY, newState, normCode, stage, canSave, canDraft, startOnly, stop, elapsed, minutes, clock, estimateOf,
  attach, fileNames, saveZip, zipName, draftOf, restoreDraft, draftInfo, dateOf } from "./form.js";
import { MAX_BYTES, MAX_TOTAL } from "./files.js";

const $ = (id) => document.getElementById(id);
let st = newState(new URLSearchParams(location.search).get("lang") === "en" ? "en" : "tr"), files = [], dirty = false, restored = false, pendingDraft = null, stoppedNote = "", savedOnce = false;
const t = () => S[st.lang];
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === "data") Object.assign(e.dataset, v); else e[k] = v; e.append(...kids); return e; };
const status = (msg, bad = false) => { $("status").textContent = msg; $("status").className = bad ? "bad" : ""; };

// ---------- the draft ----------
const store = (() => { try { return window.localStorage; } catch { return null; } })();
function writeDraft() { if (!store || !canDraft(st)) return; try { store.setItem(DRAFT_KEY, draftOf(st, Date.now())); } catch { /* full or off: the zip still works */ } }
let pending = 0;
const touch = () => { dirty = true; $("dirty").textContent = t().unsaved; clearTimeout(pending); pending = setTimeout(writeDraft, 300); };
// a draft found on opening waits for "it is mine"; then it comes back in its own language, and a clock that was
// running is named (restoreDraft stopped it)
function findDraft() { const x = store && store.getItem(DRAFT_KEY), info = x ? draftInfo(x) : null; if (info && restoreDraft(x)) pendingDraft = { text: x, info }; }
function takeDraft() {
  const s = restoreDraft(pendingDraft.text), stopped = pendingDraft.info.stopped; pendingDraft = null;
  if (!s) return;
  st = s; restored = true;
  stoppedNote = stopped.map(x => t().lesson + " " + x.n + ", " + t().parts[x.part]).join("; ");
}

function words() {
  const s = t();
  document.documentElement.lang = st.lang;
  document.title = s.pageTitle + " · bim.compu.tr";
  for (const k of ["pageTitle", "lead", "ageQ", "minor", "codeH", "codeHelp", "draftH", "draftOn", "lessonsH", "order", "generalH", "generalHelp", "saveH", "previewH", "saveHelp", "brief", "afterSave"]) $("t-" + k).textContent = s[k];
  $("t-draftAsk").textContent = s.draftAsk.replace("{date}", pendingDraft ? dateOf(pendingDraft.info.savedAt) : "");
  $("draft-mine").textContent = s.draftMine; $("draft-not").textContent = s.draftNot; $("after-wipe").textContent = s.afterSaveWipe;
  $("lang").textContent = s.other; $("age-yes").textContent = s.yes; $("age-no").textContent = s.no; $("age-back").textContent = s.ageBack;
  $("save").textContent = s.save; $("wipe").textContent = s.wipe; $("code-bad").textContent = s.codeBad;
  $("dirty").textContent = dirty ? s.unsaved : "";
  const N = NOTICE[st.lang], C = CONSENT[st.lang];
  $("n-title").textContent = N.title; $("n-draft").textContent = N.draft; $("n-ack").textContent = N.ack;
  $("n-body").replaceChildren(...N.parts.flatMap(([h, ps]) => [el("h3", { textContent: h }), el("ul", {}, ...ps.map(p => el("li", { textContent: p })))]));
  $("c-title").textContent = CORE_CONSENT ? C.titleCore : C.title;
  $("c-intro").replaceChildren(...(CORE_CONSENT ? [C.introCore, ...C.intro.slice(1)] : C.intro).map(p => el("p", { textContent: p })));
  $("c-quotes-t").textContent = C.quotes; $("c-core-t").textContent = C.core; $("c-core-box").hidden = !CORE_CONSENT;
  for (const w of document.querySelectorAll(".free-warn")) w.textContent = s.freeWarn;
}
function stages() {
  const g = pendingDraft ? "draft" : stage(st);
  $("s-draft").hidden = g !== "draft";
  $("s-age").hidden = g !== "age"; $("s-minor").hidden = g !== "minor";
  $("s-notice").hidden = g !== "notice" && g !== "form";
  $("s-consent").hidden = g !== "form"; $("s-form").hidden = g !== "form";
  $("ack").checked = st.noticeRead; $("c-quotes").checked = st.consent.quotes; $("c-core").checked = st.consent.core === true;
  $("code").value = st.code; $("general").value = st.general;
  $("restored").hidden = !restored; $("restored").textContent = t().restored;
  $("stopped").hidden = !stoppedNote; $("stopped").textContent = stoppedNote ? t().stopped.replace("{what}", stoppedNote) : "";
  $("after-save").hidden = !savedOnce;
  $("save").disabled = !canSave(st).ok;
}
function partRow(l, p) {
  const x = st.lessons[l.n].parts[p], s = t(), est = p === "questions" ? null : l.est[p];
  return el("tr", { data: { part: p } }, el("th", { textContent: s.parts[p] }), el("td", { className: "clock", textContent: "0:00" }),
    el("td", {}, el("button", { className: "btn small go", type: "button" })),
    el("td", {}, el("label", {}, s.typed + " ", el("input", { type: "number", className: "typed", min: 0, max: 6000, step: 1, value: x.typed ?? "" }))),
    el("td", { className: "quiet", textContent: est ? "≈ " + est + " " + s.min : s.noEst }));
}
function stuckRow(n, i) {
  const r = st.lessons[n].stuck[i], s = t();
  return el("div", { className: "stuck-row", data: { i } },
    el("p", {}, el("label", {}, s.stuckPart + " ", el("select", { className: "s-part" }, ...PARTS.map(p => el("option", { value: p, textContent: s.parts[p], selected: r.part === p })))), " ",
      el("label", {}, s.stuckStep + " ", el("input", { type: "text", className: "s-step", inputMode: "numeric", maxLength: 12, size: 5, autocomplete: "off", value: r.step ?? "" })), " ",
      el("button", { className: "btn small ghost s-remove", type: "button", textContent: s.remove })),
    el("p", { className: "free-warn", textContent: s.freeWarn }), el("textarea", { className: "s-text", rows: 2, value: r.text ?? "" }));
}
function fileItem(f, i, name) {
  const s = t();
  return el("li", { data: { i } }, el("div", { className: "fhead" }, el("b", { textContent: name.replace(/^.*\//, "") }), el("span", { className: "quiet", textContent: s.kinds[f.kind] + " · " + Math.ceil(f.data.length / 1024) + " KB" }),
      el("button", { className: "btn small ghost f-remove", type: "button", textContent: s.remove })),
    f.found.length ? el("div", { className: "found" }, el("p", { textContent: s.found }), el("ul", {}, ...f.found.map(x => el("li", { textContent: x.where + " · " + x.key + ": " + x.value }))),
      el("label", { className: "check" }, el("input", { type: "checkbox", className: "f-clear", checked: f.clear }), " ", el("span", { textContent: s.clearBox })))
      : el("p", { className: "quiet", textContent: s.noneFound }),
    f.kind === "pdf" ? el("p", { className: "note", textContent: s.pdfNote }) : "");
}
function fileList(n) {
  const names = fileNames(files, st.code);
  return files.map((f, i) => [f, i]).filter(([f]) => f.lesson === n).map(([f, i]) => fileItem(f, i, names[i]));
}
function lessonBox(l) {
  const s = t(), x = st.lessons[l.n];
  return el("details", { className: "lesson", data: { n: l.n } },
    el("summary", {}, el("span", { textContent: s.lesson + " " + l.n + ": " + l.name[st.lang] }), el("span", { className: "lsum quiet" })),
    l.needsAll ? el("p", { className: "note", textContent: s.l18Needs }) : "",
    el("p", { className: "quiet", textContent: s.est + " " + l.est.tutorial + " + " + l.est.reading + " = " + estimateOf(l) + " " + s.min + "; " + s.parts.questions.toLowerCase() + ": " + s.noEst }),
    el("table", { className: "times" }, el("tbody", {}, ...PARTS.map(p => partRow(l, p)))),
    el("h3", { textContent: s.stuckH }), el("div", { className: "stuck-list" }, ...x.stuck.map((_, i) => stuckRow(l.n, i))),
    el("p", {}, el("button", { className: "btn small stuck-add", type: "button", textContent: s.stuckAdd })),
    el("h3", { textContent: s.checkH }),
    ...(l.check ? [el("p", { className: "quiet", textContent: s.checkHelp }),
      el("p", {}, el("select", { className: "result" }, ...RESULTS.map(r => el("option", { value: r, textContent: s.results[r], selected: x.check.result === r })))),
      el("h4", { textContent: s.checkTextH }), el("p", { className: "free-warn", textContent: s.freeWarn }), el("textarea", { className: "check-text", rows: 2, value: x.check.text })]
      : [el("p", { className: "quiet", textContent: s.checkNone })]),
    el("h3", { textContent: s.diffH }),
    el("p", { className: "diff" }, ...[1, 2, 3, 4, 5].map(k => el("label", {}, el("input", { type: "radio", name: "diff-" + l.n, value: k, className: "d", checked: x.difficulty === k }), " " + k)), el("span", { className: "quiet", textContent: s.diffHelp })),
    el("h3", { textContent: s.qH }),
    el("p", {}, el("input", { type: "number", className: "q-correct", min: 0, max: l.questions, step: 1, value: x.correct ?? "" }), " " + s.of + " " + l.questions),
    el("h3", { textContent: s.filesH }), el("p", { className: "quiet", textContent: s.filesHelp }),
    el("p", {}, el("input", { type: "file", className: "files-in", multiple: true, accept: ".json,.ifc,.pdf,.txt,.csv" })),
    el("ul", { className: "files" }, ...fileList(l.n)),
    el("h3", { textContent: s.commentH }), el("p", { className: "free-warn", textContent: s.freeWarn }), el("textarea", { className: "comment", rows: 3, value: x.comment }));
}
function lessons() {
  const open = new Set([...document.querySelectorAll("details.lesson[open]")].map(d => d.dataset.n));
  $("lessons").replaceChildren(...PILOT_LESSONS.map(l => { const d = lessonBox(l); d.open = open.has(l.n); return d; }));
  tick(); previewList();
}
function previewList() {
  const s = t(), names = fileNames(files, st.code);
  $("preview").replaceChildren(el("li", { textContent: "answers.json · " + (st.lang === "en" ? "your answers" : "yanıtlarınız") }),
    el("li", { textContent: "aydinlatma-metni.txt · " + NOTICE[st.lang].title }),
    ...files.map((f, i) => el("li", { textContent: names[i] + " · " + s.kinds[f.kind] + (f.found.length ? " · " + (f.clear ? (st.lang === "en" ? "cleared" : "temizlenecek") : (st.lang === "en" ? "NOT cleared" : "TEMİZLENMEYECEK")) : "") })));
}
// the clocks, the start/stop words and each lesson's sum, once a second
function tick() {
  const now = Date.now(), s = t();
  for (const d of document.querySelectorAll("details.lesson")) {
    const x = st.lessons[d.dataset.n]; let sum = 0;
    for (const tr of d.querySelectorAll("tr[data-part]")) {
      const p = x.parts[tr.dataset.part], run = p.since !== null;
      tr.querySelector(".clock").textContent = clock(elapsed(p, now)); tr.classList.toggle("running", run);
      const b = tr.querySelector(".go"); b.textContent = run ? s.stop : s.start; b.classList.toggle("on", run);
      sum += minutes(p, now);
    }
    d.querySelector(".lsum").textContent = sum ? "· " + sum + " " + s.min : "";
  }
}
const running = () => Object.values(st.lessons).some(l => Object.values(l.parts).some(p => p.since !== null));
function draw() { words(); stages(); lessons(); }

$("lang").onclick = () => { st.lang = st.lang === "tr" ? "en" : "tr"; draw(); if (canDraft(st)) writeDraft(); };
$("age-yes").onclick = () => { st.adult = true; stages(); };
// "no": nothing else is asked and nothing is kept
$("age-no").onclick = () => { st = { ...newState(st.lang), adult: false }; files = []; stages(); };
$("age-back").onclick = () => { st.adult = null; stages(); };
$("ack").onchange = (e) => { st.noticeRead = e.target.checked; if (!st.noticeRead) { store && store.removeItem(DRAFT_KEY); } stages(); if (st.noticeRead) touch(); };
$("c-quotes").onchange = (e) => { st.consent.quotes = e.target.checked; touch(); };
$("c-core").onchange = (e) => { st.consent.core = e.target.checked; $("save").disabled = !canSave(st).ok; touch(); };
$("draft-mine").onclick = () => { takeDraft(); draw(); };
$("draft-not").onclick = () => { if (store) store.removeItem(DRAFT_KEY); pendingDraft = null; st = newState(st.lang); draw(); };
$("code").oninput = (e) => { st.code = e.target.value; $("code-bad").hidden = !e.target.value || !!normCode(e.target.value); $("save").disabled = !canSave(st).ok; previewList(); touch(); };
$("code").onchange = (e) => { const c = normCode(e.target.value); if (c) { st.code = c; e.target.value = c; previewList(); touch(); } };
$("general").oninput = (e) => { st.general = e.target.value; touch(); };
$("lessons").addEventListener("click", (e) => {
  const d = e.target.closest("details.lesson"); if (!d) return; const n = d.dataset.n, x = st.lessons[n], now = Date.now();
  if (e.target.matches(".go")) { const part = e.target.closest("tr").dataset.part, p = x.parts[part]; if (p.since === null) startOnly(st, n, part, now); else stop(p, now); touch(); tick(); }
  else if (e.target.matches(".stuck-add")) { x.stuck.push({ part: "tutorial", step: "", text: "" }); d.querySelector(".stuck-list").append(stuckRow(n, x.stuck.length - 1)); touch(); }
  else if (e.target.matches(".s-remove")) { x.stuck.splice(+e.target.closest(".stuck-row").dataset.i, 1); d.querySelector(".stuck-list").replaceChildren(...x.stuck.map((_, i) => stuckRow(n, i))); touch(); }
  else if (e.target.matches(".f-remove")) { files.splice(+e.target.closest("li[data-i]").dataset.i, 1); dirty = true; lessons(); }
});
$("lessons").addEventListener("input", (e) => {
  const d = e.target.closest("details.lesson"); if (!d) return; const l = PILOT_LESSONS.find(z => z.n === d.dataset.n), x = st.lessons[l.n], v = e.target.value, c = e.target.classList;
  if (c.contains("typed")) x.parts[e.target.closest("tr").dataset.part].typed = v === "" ? null : +v;
  else if (c.contains("check-text")) x.check.text = v;
  else if (c.contains("comment")) x.comment = v;
  else if (c.contains("q-correct")) x.correct = v === "" ? null : Math.min(l.questions, Math.max(0, +v));
  else if (c.contains("s-step") || c.contains("s-text")) x.stuck[+e.target.closest(".stuck-row").dataset.i][c.contains("s-step") ? "step" : "text"] = v;
  else return;
  touch(); tick();
});
$("lessons").addEventListener("change", async (e) => {
  const d = e.target.closest("details.lesson"); if (!d) return; const n = d.dataset.n, x = st.lessons[n], c = e.target.classList;
  if (c.contains("result")) x.check.result = e.target.value;
  else if (c.contains("d")) x.difficulty = +e.target.value;
  else if (c.contains("s-part")) x.stuck[+e.target.closest(".stuck-row").dataset.i].part = e.target.value;
  else if (c.contains("f-clear")) { files[+e.target.closest("li[data-i]").dataset.i].clear = e.target.checked; previewList(); return; }
  else if (c.contains("files-in")) {
    const bad = [];
    // the sizes are checked before a file is read into memory
    for (const f of e.target.files) {
      const total = files.reduce((k, x) => k + x.data.length, 0);
      if (f.size > MAX_BYTES) { bad.push(t().refused.tooBig); continue; }
      if (total + f.size > MAX_TOTAL) { bad.push(t().refused.tooMuch); continue; }
      const a = attach(n, f.name, new Uint8Array(await f.arrayBuffer())); if (a.refused) bad.push(t().refused[a.refused]); else files.push(a);
    }
    e.target.value = ""; dirty = true; lessons();
    const box = document.querySelector(`details.lesson[data-n="${n}"]`); if (box) box.open = true;
    status(bad.join(" "), !!bad.length);
    return;
  } else return;
  touch();
});
$("save").onclick = () => {
  const ok = canSave(st); if (!ok.ok) { status(t()[ok.why], true); return; }
  const now = Date.now(), name = zipName(st.code, now), blob = new Blob([saveZip(st, files, now)], { type: "application/zip" });
  const a = el("a", { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  dirty = false; $("dirty").textContent = ""; writeDraft(); savedOnce = true; $("after-save").hidden = false; status(t().saved + " " + name);
};
function wipe() {
  clearTimeout(pending);
  if (store) store.removeItem(DRAFT_KEY);
  st = newState(st.lang); files = []; dirty = false; restored = false; stoppedNote = ""; savedOnce = false; pendingDraft = null; draw(); status(t().wiped);
}
$("wipe").onclick = () => { if (confirm(t().wipeAsk)) wipe(); };
// after the zip is saved: one press, the zip is already on this computer
$("after-wipe").onclick = () => wipe();
addEventListener("beforeunload", (e) => { writeDraft(); if (dirty && files.length) { e.preventDefault(); e.returnValue = ""; } });
setInterval(() => { tick(); }, 1000);
setInterval(() => { if (running()) writeDraft(); }, 30000);
findDraft();
draw();
document.documentElement.dataset.ready = "1";
