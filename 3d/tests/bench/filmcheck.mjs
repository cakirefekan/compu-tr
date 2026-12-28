// node --experimental-websocket 3d/tests/bench/filmcheck.mjs [http://localhost:8095] [--out DIR] [--full] [--background]
// The video of the phases made through the tool itself in a headless Chrome (not a unit test): the example house
// opened, the timeline opened, its "Video" button pressed, 720p and 1.5 s a phase picked in the dialog, the film
// made and its .mp4 caught where the page hands it to the browser to save. Then ffprobe (codec, size, fps, frames,
// duration within a frame of the plan), ffmpeg decoding every frame (no errors), and a few frames written as PNG to
// look at (the card, a middle phase with its caption, the finished building). The editor's view, camera, phase and
// the rest must be as they were. --full: also a 1080p film, timed. --background: a film made with the tab behind
// another one (focus emulation off, a second tab in front before Make is pressed), timed against the same one in front.
// Needs the dev server (php -S localhost:8095 3d/scripts/dev-router.php) and ffmpeg / ffprobe on the PATH.
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { page, sleep } from "./chrome.mjs";

const args = process.argv.slice(2), base = args.find(a => /^http/.test(a)) || "http://localhost:8095";
const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : join(tmpdir(), "filmcheck"); mkdirSync(out, { recursive: true });
const FULL = args.includes("--full"), BACK = args.includes("--background");
const sh = (cmd, a) => execFileSync(cmd, a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

await page(async ({ run, send }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  // (the first visit's tour would open over the page and take the clicks: this check is not about it)
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("compu3d:tour", "1"); sessionStorage.removeItem("compu3d:tour-resume"); } catch (e) {}` });
  await send("Page.navigate", { url: base + "/" }); await sleep(2500);
  await run(`await (async () => {
    const SC = await import("/app/scene.js"); window.ed = compu3dTest.ed; window.ctx = compu3dTest.app.ctx;
    ed.replace(SC.parse(await (await fetch("/examples/iki-katli-ev.json", { cache: "no-store" })).json(), {})); ed.showSaved();
    // the file the page hands to the browser to save, caught as bytes (base64)
    window.filmLog = []; const info = console.info; console.info = (...a) => { window.filmLog.push(a.join(" ")); info(...a); };
    window.caught = []; const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download && this.href.startsWith("blob:")) { const name = this.download; window.caught.push(fetch(this.href).then(r => r.blob()).then(b => new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok({ name, b64: fr.result.split(",")[1], size: b.size }); fr.readAsDataURL(b); }))); return; } return click.call(this); };
  })()`);
  await sleep(2500);
  const click = async (sel) => {
    const r = await run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    if (!r) throw new Error("no " + sel);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r[0], y: r[1], button: "left", clickCount: 1 });
  };
  const state = () => run(`JSON.stringify({ view0: ed.captureView(), phase: ed.phase, wall: ed.wallView, ghost: ed.siteGhost, view: ed.view, inside: ed.inside, filming: ed.filming, size: [ed.canvas.width, ed.canvas.height], tl: !document.querySelector(".c3-timeline").hidden, tlAt: document.querySelector("[data-tl-range]")?.value })`);
  // one film through the dialog: -> {name, file, ms, codec}
  async function film(size, per, tag, during) {
    if (await run(`document.querySelector(".c3-timeline").hidden`)) { await run(`ctx.runStep("watch")`); await sleep(400); }
    await click(".c3-tl-video");
    await run(`await (async () => { for (let i = 0; i < 100 && (!document.querySelector(".c3-film") || document.querySelector('[data-f="go"]').disabled); i++) await new Promise(r => setTimeout(r, 50)); })()`);
    await run(`(() => { const set = (k, v) => { const e = document.querySelector('.c3-film [data-f="' + k + '"]'); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }; set("size", ${JSON.stringify(size)}); set("per", "${per}"); })()`);
    const before = await state();
    await run(`window.filmLog.length = 0; window.caught.length = 0`);
    if (during) await during();
    const t0 = Date.now();
    await click('.c3-film [data-f="go"]');
    await run(`await (async () => { for (let i = 0; i < 6000 && document.querySelector(".c3-film-shade"); i++) await new Promise(r => setTimeout(r, 100)); })()`);
    const ms = Date.now() - t0, got = await run(`await (async () => { const x = (await Promise.all(window.caught))[0]; if (!x) return null; window.got = x; return { name: x.name, size: x.size, n: x.b64.length }; })()`);
    assert.ok(got, tag + ": no file was handed over: " + await run(`document.querySelector(".c3-toast")?.textContent`));
    // (the bytes in pieces: one long answer stalls the DevTools socket)
    const b64 = []; for (let i = 0; i < got.n; i += 4e6) b64.push(await run(`window.got.b64.slice(${i}, ${i + 4e6})`));
    got.b64 = b64.join("");
    const after = await state();
    assert.deepEqual(JSON.parse(after), JSON.parse(before), tag + ": the editor as it was");
    const file = join(out, `${tag}.mp4`); writeFileSync(file, Buffer.from(got.b64, "base64"));
    const toast = await run(`document.querySelector(".c3-toast")?.textContent`), said = await run(`window.filmLog.join(" | ")`), inPage = Number((/(\d+) ms/.exec(said) || [])[1]);
    console.log(`${tag}: ${got.name}, ${(got.size / 1e6).toFixed(2)} MB; made in ${(inPage / 1000).toFixed(1)} s in the page (${said}), ${(ms / 1000).toFixed(1)} s from the click to the file; toast: ${toast}`);
    return { name: got.name, file, ms: inPage };
  }
  // what ffprobe says, against the plan
  function probe(f, W, H, per) {
    const j = JSON.parse(sh("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", f])), v = j.streams[0];
    const N = 11, seconds = 2.2 + N * per + 2.5, frames = Math.round(seconds * 30);
    assert.equal(j.streams.length, 1); assert.equal(v.codec_type, "video");
    assert.equal(v.width, W); assert.equal(v.height, H); assert.equal(v.r_frame_rate, "30/1"); assert.equal(Number(v.nb_read_frames), frames, "frames");
    assert.ok(Math.abs(Number(j.format.duration) - frames / 30) <= 1 / 30, "duration " + j.format.duration);
    if (v.codec_name === "h264") assert.equal(v.pix_fmt, "yuv420p");
    const err = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "null", "-"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.equal(err.trim(), "", "decode errors");
    // (the moov before the mdat: it plays while it loads)
    const head = sh("sh", ["-c", `head -c 64 "${f}" | xxd -p`]).replace(/\s/g, ""); assert.ok(head.indexOf("6d6f6f76") > 0 && head.indexOf("6d6f6f76") < 80, "moov after ftyp");
    console.log(`  ffprobe: ${v.codec_name} ${v.profile} ${v.pix_fmt} ${v.width}x${v.height} ${v.r_frame_rate} fps, ${v.nb_read_frames} frames, ${Number(j.format.duration).toFixed(3)} s (plan ${frames} frames, ${(frames / 30).toFixed(3)} s), ${Math.round(j.format.bit_rate / 1000)} kbit/s; decoded with no errors`);
    return { seconds, per };
  }
  const shots = (f, tag, times) => { for (const [k, t] of Object.entries(times)) { const png = join(out, `${tag}_${k}.png`); sh("ffmpeg", ["-v", "error", "-y", "-ss", String(t), "-i", f, "-frames:v", "1", png]); console.log("  frame " + k + " at " + t + " s: " + png); } };

  const s0 = await state();
  const a = await film("720", 1.5, "film720");
  probe(a.file, 1280, 720, 1.5);
  // the card (1 s), phase 6 in its middle (its caption), the finished building at the end
  shots(a.file, "film720", { card: 1, phase6: 2.2 + 5 * 1.5 + 1.0, last: 2.2 + 10 * 1.5 + 3.2 });
  await run(`compu3dTest.ed.canvas.focus()`);
  console.log("before and after the films: " + s0 + "\n  " + await state());
  if (FULL) {
    const b = await film("1080", 2.5, "film1080");
    probe(b.file, 1920, 1080, 2.5);
    shots(b.file, "film1080", { phase3: 2.2 + 2 * 2.5 + 1.5, last: 2.2 + 10 * 2.5 + 4 });
    const vert = await film("vert", 1.5, "filmvert"); probe(vert.file, 1080, 1920, 1.5); shots(vert.file, "filmvert", { phase8: 2.2 + 7 * 1.5 + 1.0 });
  }
  if (BACK) {
    // the same 1080p film in front, then with the tab behind a second one
    const front = await film("1080", 1.5, "front");
    let seen = null;
    const back = await film("1080", 1.5, "background", async () => {
      await send("Emulation.setFocusEmulationEnabled", { enabled: false });
      await send("Page.setWebLifecycleState", { state: "active" });
      const { targetId } = await send("Target.createTarget", { url: "about:blank", background: false });
      await send("Target.activateTarget", { targetId });
      await sleep(1500);
      // (is it really behind? what the page says of itself, and how often a screen frame still comes)
      seen = await run(`await (async () => { let n = 0; const t = performance.now(); await new Promise(r => { const f = () => { n++; if (performance.now() - t < 1000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); setTimeout(r, 3000); }); return { visibility: document.visibilityState, hidden: document.hidden, focus: document.hasFocus(), rafPerSecond: n }; })()`);
      globalThis.__other = targetId;
    });
    probe(back.file, 1920, 1080, 1.5);
    console.log(`  in front ${(front.ms / 1000).toFixed(1)} s, behind another tab ${(back.ms / 1000).toFixed(1)} s; the page behind said ${JSON.stringify(seen)}`);
    if (globalThis.__other) await send("Target.closeTarget", { targetId: globalThis.__other });
  }
});
console.log("filmcheck ok, files in " + out);
