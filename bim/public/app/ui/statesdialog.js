// Lesson 17's Sheet states dialog (sheets/states.js), in the sheets' dialog: every sheet with its state and the moves
// it may make, one date and one note for the move, and the journal below (the archive: read only, oldest first).
import { h } from "./dom.js";
import * as SM from "../sheets/model.js";
import * as ST from "../sheets/states.js";
import { project, attempt, notify } from "./state.js";
import { dialogShell, dialogRow } from "./sheetdialogs.js";
import { t } from "../i18n.js";

const today = () => { const d = new Date(), z = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
export function openStates() {
  if (!SM.sheets(project()).length) { notify(t("ui.st.noSheets"), "error"); return; }
  let date = today(), note = "";
  const draw = () => {
    const p = project();
    const dateIn = h("input", { type: "text", class: "short", "data-key": "st-date", value: date, onchange: (e) => { date = e.target.value.trim(); } });
    const noteIn = h("input", { type: "text", "data-key": "st-note", value: note, maxlength: ST.NOTE_MAX, placeholder: t("ui.st.notePh"), oninput: (e) => { note = e.target.value; } });
    const rows = SM.sheets(p).map(s => {
      const st = ST.stateOf(p, s.id);
      return h("tr", { "data-st-row": s.id }, h("td", {}, s.number + " - " + s.name), h("td", { "data-st-state": s.id, class: "st-" + st }, t("st." + st)),
        h("td", { class: "row-acts" }, ST.MOVES[st].map(to => h("button", { type: "button", class: "btn small" + (to === "wip" ? " ghost" : ""), "data-st-move": to, "data-st-sheet": s.id, onclick: () => {
          if (attempt(q => ST.moveSheet(q, s.id, to, { date, note })) !== null) { note = ""; notify(t("ui.st.done", { sheet: s.number, state: t("st." + to) })); }
          draw();
        } }, t("st.to." + to)))));
    });
    const log = ST.journal(p).slice().reverse();
    dialogShell(t("ui.st.title"), [h("p", { class: "quiet" }, t("ui.st.intro")),
      h("table", { class: "rev-table st-table" }, h("thead", {}, h("tr", {}, ["ui.st.sheet", "ui.st.state", "ui.st.move"].map(k => h("th", {}, t(k))))), h("tbody", {}, rows)),
      h("div", { class: "st-move" }, dialogRow(t("ui.st.date"), dateIn), dialogRow(t("ui.st.note"), noteIn)),
      h("p", { class: "note" }, t("ui.st.pdfNote")),
      h("h3", { class: "cap" }, t("ui.st.journal")),
      log.length ? h("table", { class: "rev-table st-journal" }, h("thead", {}, h("tr", {}, ["ui.st.seq", "ui.st.date", "ui.st.sheet", "ui.st.fromTo", "ui.st.note"].map(k => h("th", {}, t(k))))),
        h("tbody", {}, log.map(j => h("tr", { "data-st-entry": String(j.seq) }, h("td", { class: "num" }, String(j.seq)), h("td", {}, j.date), h("td", {}, j.number + " - " + j.name), h("td", {}, t("st." + j.from) + " → " + t("st." + j.to)), h("td", {}, j.note)))))
        : h("p", { class: "quiet", "data-st-empty": "" }, t("ui.st.empty"))], null, "wide");
  };
  draw();
}
