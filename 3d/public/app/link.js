// 3d.compu.tr: a scene in a link (#x=...): the JSON {v: 1, scene, task, check, title, tools},
// deflate-raw, then base64url (as compu.tr's links). The link itself carries it, so that a page that
// isolates itself (COOP same-origin) can hand a scene to a new tab all the same.
const MAX = 8 << 20;
function toB64url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(text) {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
export async function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, ...obj }));
  const z = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer();
  return toB64url(new Uint8Array(z));
}
// the text after "#x=" -> the object, or null
export async function unpack(text) {
  try {
    const reader = new Blob([fromB64url(text)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const parts = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX) { reader.cancel(); return null; }
      parts.push(value);
    }
    const all = new Uint8Array(size);
    let at = 0;
    for (const p of parts) { all.set(p, at); at += p.length; }
    const o = JSON.parse(new TextDecoder().decode(all));
    return o && o.v === 1 ? o : null;
  } catch { return null; }
}
