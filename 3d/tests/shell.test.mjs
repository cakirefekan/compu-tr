// node 3d/tests/shell.test.mjs: the pure parts of the shell a newcomer meets. A stair's riser count (the panel's
// "Basamak sayısı") sets its risers and a run that keeps 2R + G inside the limits, as short as it can stay; and the
// glossary: "Çoğalt" duplicates, "Kopyala" only copies (the clipboard), the expert's set says what it is.
import assert from "node:assert/strict";
import * as R from "../public/app/recipes.js";
import { S, TIPS } from "../public/app/strings.js";

// the example's U stair: rise 300, 17 risers of 17,6 over a 28 cm tread; 19 risers bring the riser under 16
{
  const p = { rise: 300, run: 420, width: 100, shape: "U" }, lim = R.stairLimits("konut_ici", false);
  assert.equal(R.stairPlan(p).n, 17);
  // (two readings of a count the run cannot hold: the stair made as long as it needs, or, contract X2, nothing changed
  // and {err: "run", need, have} said, for the panel's choice; either way the length it needs is the same)
  const r = R.stairWith(p, 19, lim), run = r.err === "run" ? r.need : r.run;
  if (r.err === "run") { assert.equal(r.have, 420); assert.ok(r.need > r.have, "the run it needs is longer"); }
  else assert.ok(!r.err);
  assert.equal(r.risers, 19);
  assert.ok(r.riser < 16, "the riser under 16: " + r.riser);
  const blondel = 2 * r.riser + r.tread;
  assert.ok(blondel >= lim.lo - 1e-6 && blondel <= lim.hi + 1e-6, "2R+G inside the limits: " + blondel);
  assert.equal(r.tread, 28.5, "the nearest tread that fits, to half a centimetre");
  // what the stair is then made of
  const q = R.stairPlan({ ...p, risers: r.risers, run });
  assert.equal(q.n, 19); assert.ok(Math.abs(q.g - r.tread) < 1e-9);
  // a tread that still fits is kept: the stair does not grow for nothing
  const s = R.stairWith({ rise: 300, run: 15 * 30, shape: "U" }, 19, lim);
  assert.equal(s.tread, 30);
  // risers over 18 or under 14 are refused, and the counts that work are said
  assert.deepEqual(R.stairWith(p, 16, lim), { err: "risers", min: 17, max: 21 });
  assert.deepEqual(R.stairWith(p, 22, lim), { err: "risers", min: 17, max: 21 });
  // a straight flight with no landing has one tread fewer than its risers
  const t = R.stairWith({ rise: 280, run: 15 * 27 }, 17, lim);
  assert.equal(t.run, t.tread * 16);
}

// the glossary, in both languages
assert.equal(TIPS.tr.duplicate[0], "Çoğalt");
assert.equal(TIPS.en.duplicate[0], "Duplicate");
for (const l of ["tr", "en"]) {
  assert.ok(!/^Kopyala$/.test(TIPS[l].duplicate[0]));
  assert.ok(/Uzman|Expert/.test(S[l].set_all), "the expert's set says so: " + S[l].set_all);
  assert.ok(S[l].step_out && S[l].sec_close && S[l].next_wall && S[l].sum_hint, "the shell's words");
  for (const k of ["copy_to", "scope_this", "scope_all_n", "twins_changed", "room_stale", "risers_bad", "run_set", "riser_now", "sb_copied", "sb_moved", "downloaded", "undone", "redone", "run_short", "run_longer", "run_fit"]) {
    for (const x of (S[l][k].match(/\{[a-z]\}/g) || [])) assert.ok(S[l === "tr" ? "en" : "tr"][k].includes(x), `${k}: ${x} in both languages`);
  }
}
console.log("shell ok");
