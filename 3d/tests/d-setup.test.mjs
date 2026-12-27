// node 3d/tests/d-setup.test.mjs: Yeni bina kur's Ada and Parsel no are written where Proje bilgileri keeps them
import assert from "node:assert/strict";
import * as SU from "../public/app/setup.js";
const s = { ...SU.START, ada: " 101 ", parsel: "5" };
assert.deepEqual(SU.factsWith(s, { name: "Ev" }), { name: "Ev", ada: "101", parsel: "5" }, "added to what is there, trimmed");
assert.equal(SU.factsWith({ ...SU.START }, { name: "Ev" }), null, "nothing typed: nothing written (a field left empty takes nothing away)");
assert.equal(SU.factsWith({ ...s, plot: false }, {}), null, "no plot: no plot numbers");
assert.equal(SU.factsWith(s, { ada: "101", parsel: "5" }), null, "the same: no step");
assert.deepEqual(SU.factsWith({ ...SU.START, parsel: "12" }, null), { parsel: "12" });
for (const l of ["tr", "en"]) for (const k of ["adaparsel", "ada", "parsel", "optional"]) assert.ok(SU.WORDS[l][k], k + " in " + l);
console.log("d-setup ok");
