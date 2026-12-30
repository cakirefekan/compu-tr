// Lesson 18's Capstone check dialog (check/checks-capstone.js), in the sheets' dialog: choose a brief, check the open
// project against its requirement list, read one line per check and whether the automatic evidence is complete. The
// other deliverables (IFC, PDF, the schedules' texts, interim saves, the portfolio page) are checked together on the
// lesson file check page, which the dialog links to. Nothing leaves the computer.
import { h } from "./dom.js";
import { BRIEFS, checkProject, evidence } from "../check/checks-capstone.js";
import { project } from "./state.js";
import { dialogShell, dialogRow } from "./sheetdialogs.js";
import { t, lang } from "../i18n.js";

let chosen = "18-1", checked = null;
// the brief last checked here and the project it was checked on (this page's memory only): the Portfolio dialog
// starts that project's brief on it, so that the portfolio shows the brief's check report
export const lastChecked = () => checked;
export function openCapstone(id) {
  if (id && BRIEFS[id]) chosen = id;
  let result = null;
  const draw = () => {
    const L = lang() === "en" ? "en" : "tr", b = BRIEFS[chosen];
    const pick = h("select", { "data-key": "cap-brief", onchange: (e) => { chosen = e.target.value; result = null; draw(); } },
      Object.values(BRIEFS).map(x => h("option", { value: x.id, selected: x.id === chosen }, t("cap.b." + x.id))));
    const run = h("button", { type: "button", class: "btn", "data-act": "cap-run", onclick: () => { result = checkProject(project(), b); checked = { guid: project().guid, brief: b.id }; draw(); } }, t("cap.run"));
    const out = [];
    if (result) {
      const e = evidence(result);
      out.push(h("p", { "data-cap-head": result.ok ? "ok" : "bad" }, t(result.ok ? "cap.ok" : "cap.bad")),
        h("ul", { class: "cap-list" }, result.results.map(r => h("li", { class: "cap-" + r.severity, "data-check": r.id }, r.msg[L]))),
        h("p", { class: "cap-evidence", "data-complete": e.held ? "1" : "0" }, t(e.held ? (e.partial ? "cap.evidenceProject" : "cap.evidence") : "cap.noEvidence")));
    }
    dialogShell(t("cap.title"), [h("p", { class: "quiet" }, t("cap.intro")), h("div", { class: "cap-pick" }, dialogRow(t("cap.brief"), pick), run), ...out,
      h("p", { class: "note" }, t("cap.package"), " ", h("a", { href: "./app/check/?lesson=" + b.n + "&lang=" + L, target: "_blank", rel: "noopener", "data-act": "cap-page" }, t("cap.pageLink"))),
      h("p", { class: "note" }, t("cap.limit"))], null, "wide");
  };
  draw();
}
