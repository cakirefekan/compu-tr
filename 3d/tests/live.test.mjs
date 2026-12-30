// node 3d/tests/live.test.mjs: every module of features.js follows a change of the language in place (export const
// live = true: docs/live-language.md), and main.js no longer reloads the page for a language (only for a lost 3D view)
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const app = (f) => readFileSync(new URL("../public/app/" + f, import.meta.url), "utf8");
const FEATURES = JSON.parse(app("features.js").match(/export const FEATURES = (\[[^\]]*\])/)[1]);
assert.ok(FEATURES.length >= 11, "the features' list read");
for (const f of FEATURES) assert.match(app(f + ".js"), /^export const live = true;/m, f + ".js: live = true");
// film.js is not one of features.js: it marks itself live; ui.js does not keep it pending
assert.match(app("film.js"), /I\.markLive\("film"\)/);
assert.doesNotMatch(app("ui.js"), /markPending\(/, "ui.js keeps nothing pending");
// main.js: a language never goes through location.reload(); the lost view (again) still may
const sw = app("main.js").match(/async function switchLang[\s\S]*?\n}\n/)[0];
const first = sw.indexOf("location.reload"), live = sw.indexOf("if (!again) {");
assert.ok(live > 0 && live < first && /if \(!again\) \{[^\n]*liveLang\(v\); return; \}/.test(sw), "switchLang: in place unless the 3D view was lost");
assert.doesNotMatch(app("main.js"), /langlive/, "no developer switch left");
console.log("live: all passed (" + FEATURES.length + " modules)");
