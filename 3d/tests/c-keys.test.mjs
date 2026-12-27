// node 3d/tests/c-keys.test.mjs: one way of writing a key on one computer (palette.js keyLabel): ⌘ glyphs on a Mac,
// "Ctrl+" words elsewhere, whatever way a module wrote it ("Cmd+Z", "⌘C", "Ctrl+O", "⇧⌘V"); what is not a key comes
// back as it was. And the words the retest fixes added, in both languages with the same placeholders.
import assert from "node:assert/strict";
import { keyLabel } from "../public/app/palette.js";
import { S } from "../public/app/strings.js";
import { WORDS as VW } from "../public/app/views.js";

// a Mac
for (const [k, want] of [["Ctrl+Z", "⌘Z"], ["Cmd+Z", "⌘Z"], ["⌘C", "⌘C"], ["Ctrl+Shift+Z", "⇧⌘Z"], ["Cmd+Shift+Z", "⇧⌘Z"], ["⇧⌘V", "⇧⌘V"], ["Shift+H", "⇧H"], ["Alt+H", "⌥H"], ["Ctrl+O", "⌘O"], ["Shift+F10", "⇧F10"], ["ctrl+k", "⌘K"]]) assert.equal(keyLabel(k, true), want, k);
// elsewhere
for (const [k, want] of [["Ctrl+Z", "Ctrl+Z"], ["Cmd+Z", "Ctrl+Z"], ["⌘C", "Ctrl+C"], ["⌘X", "Ctrl+X"], ["Cmd+Shift+Z", "Ctrl+Shift+Z"], ["⇧⌘V", "Ctrl+Shift+V"], ["Shift+H", "Shift+H"], ["Alt+H", "Alt+H"], ["Cmd+G", "Ctrl+G"]]) assert.equal(keyLabel(k, false), want, k);
// keys that are only a key, and what is no key at all
for (const k of ["H", "F2", "/", "?", "Esc", "⌫", "Del", "0-9 , -", "Delete or ⌫", "Num 1", "Boşluk", ""]) for (const mac of [true, false]) assert.equal(keyLabel(k, mac), k, k);
assert.equal(keyLabel("x5  /5", false), "x5  /5");
assert.equal(keyLabel("X  Y  Z", true), "X  Y  Z");
// two keys side by side (Çoğalt: D, and Cmd+D)
assert.equal(keyLabel("D  Cmd+D", true), "D  ⌘D");
assert.equal(keyLabel("D  Cmd+D", false), "D  Ctrl+D");
assert.equal(keyLabel(null), ""); assert.equal(keyLabel(undefined), "");
// a word that is not a modifier leaves the whole as it was
assert.equal(keyLabel("Drag+drop", false), "Drag+drop");

// the new words, in both languages, the same placeholders
const holes = (t) => (t.match(/\{[a-z]\}/g) || []).sort().join();
for (const k of ["textsize", "ts_normal", "ts_big", "undone", "redone", "storey_as_copy", "run_short", "run_longer", "run_fit", "help_example", "example_open"]) {
  assert.ok(S.tr[k] && S.en[k], "a word in both languages: " + k);
  assert.equal(holes(S.tr[k]), holes(S.en[k]), k + ": the same placeholders");
}
assert.ok(VW.tr.film && VW.en.film, "Görünümler: Yapım sürecini izle");
// one name for the example: the help, the toast and the start card say "Örnek ev"
assert.equal(S.tr.help_example, "Örnek ev"); assert.ok(S.tr.example_open.startsWith("Örnek ev açıldı"));
assert.equal(S.en.help_example, "Example house"); assert.ok(S.en.example_open.startsWith("The example house"));
console.log("c-keys ok");
