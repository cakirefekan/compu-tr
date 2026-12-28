// Measuring only (not product code): counts the WebGL objects and their bytes in this frame, and the WASM memories.
// window.__gl.report() -> {ctx: [...], tex, texMB, buf, bufMB, rb, rbMB, fbMB (drawing buffers), wasmMB}
(() => {
  if (window.__gl) return;
  const live = new Map();   // object -> {kind, bytes, gl}
  const ctxs = [], wasm = [];
  const G = window.__gl = { live, ctxs, wasm, lost: 0, restored: 0, created: 0 };
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    const c = orig.call(this, type, attrs);
    if (c && /webgl/.test(type) && !c.__m) {
      c.__m = 1; G.created++;
      ctxs.push({ canvas: this, gl: c, attrs: c.getContextAttributes ? c.getContextAttributes() : null });
      this.addEventListener("webglcontextlost", () => G.lost++);
      this.addEventListener("webglcontextrestored", () => G.restored++);
    }
    return c;
  };
  const bppOf = (gl, type, fmt) => {
    if (type === gl.FLOAT) return 16; if (type === gl.HALF_FLOAT || type === 0x8D61) return 8;
    if (fmt === gl.DEPTH_COMPONENT || fmt === gl.DEPTH_STENCIL || fmt === 0x81A6 || fmt === 0x88F0 || fmt === 0x8CAD) return 4;
    if (fmt === gl.RED || fmt === gl.LUMINANCE || fmt === gl.ALPHA || fmt === 0x8229) return 1;
    return 4;
  };
  const patch = (P) => {
    if (!P) return;
    const w = (name, after) => { const f = P.prototype[name]; if (!f) return; P.prototype[name] = function (...a) { const r = f.apply(this, a); try { after.call(this, r, a); } catch { } return r; }; };
    w("createTexture", function (t) { if (t) live.set(t, { kind: "tex", bytes: 0, gl: this, faces: {} }); });
    w("createBuffer", function (b) { if (b) live.set(b, { kind: "buf", bytes: 0, gl: this }); });
    w("createRenderbuffer", function (b) { if (b) live.set(b, { kind: "rb", bytes: 0, gl: this }); });
    for (const d of ["deleteTexture", "deleteBuffer", "deleteRenderbuffer"]) w(d, function (r, a) { live.delete(a[0]); });
    const texOf = (gl, target) => {
      const cube = target >= 0x8515 && target <= 0x851A;
      const b = cube ? gl.TEXTURE_BINDING_CUBE_MAP : target === gl.TEXTURE_2D ? gl.TEXTURE_BINDING_2D : target === 0x8C1A ? 0x8C1D : target === 0x806F ? 0x806A : gl.TEXTURE_BINDING_2D;
      return gl.getParameter(b);
    };
    w("texImage2D", function (r, a) {
      const t = live.get(texOf(this, a[0])); if (!t) return;
      let W, H, type, fmt;
      if (a.length >= 8) { W = a[3]; H = a[4]; fmt = a[6]; type = a[7]; } else { const s = a[5]; W = s.videoWidth || s.naturalWidth || s.width; H = s.videoHeight || s.naturalHeight || s.height; fmt = a[3]; type = a[4]; }
      t.faces[a[0] + ":" + a[1]] = W * H * bppOf(this, type, fmt); t.bytes = Object.values(t.faces).reduce((x, y) => x + y, 0);
    });
    w("texImage3D", function (r, a) { const t = live.get(texOf(this, a[0])); if (t) { t.faces[a[0] + ":" + a[1]] = a[3] * a[4] * a[5] * bppOf(this, a[8], a[7]); t.bytes = Object.values(t.faces).reduce((x, y) => x + y, 0); } });
    w("texStorage2D", function (r, a) { const t = live.get(texOf(this, a[0])); if (t) { let s = 0, W = a[3], H = a[4]; for (let i = 0; i < a[1]; i++) { s += W * H * 4; W = Math.max(1, W >> 1); H = Math.max(1, H >> 1); } t.bytes = s * (a[0] === this.TEXTURE_CUBE_MAP ? 6 : 1); } });
    w("texStorage3D", function (r, a) { const t = live.get(texOf(this, a[0])); if (t) t.bytes = a[3] * a[4] * a[5] * 4; });
    w("bufferData", function (r, a) {
      const b = this.getParameter(a[0] === this.ELEMENT_ARRAY_BUFFER ? this.ELEMENT_ARRAY_BUFFER_BINDING : a[0] === this.ARRAY_BUFFER ? this.ARRAY_BUFFER_BINDING : 0x8A28 /* UNIFORM_BUFFER_BINDING */);
      const t = live.get(b); if (t) t.bytes = typeof a[1] === "number" ? a[1] : a[1].byteLength;
    });
    const rbs = function (samples) { return function (r, a) { const t = live.get(this.getParameter(this.RENDERBUFFER_BINDING)); if (t) { const n = a.length === 5 ? a[1] : 1, W = a[a.length - 2], H = a[a.length - 1]; t.bytes = W * H * 4 * Math.max(1, n); } }; };
    w("renderbufferStorage", rbs()); w("renderbufferStorageMultisample", rbs());
  };
  patch(window.WebGLRenderingContext); patch(window.WebGL2RenderingContext);
  // the WASM memories made here
  const keepMem = (x) => { try { const inst = x && (x.instance || x); for (const v of Object.values(inst.exports || {})) if (v instanceof WebAssembly.Memory) wasm.push(new WeakRef(v)); } catch { } return x; };
  for (const k of ["instantiate", "instantiateStreaming"]) { const f = WebAssembly[k]; if (f) WebAssembly[k] = function (...a) { return f.apply(this, a).then(keepMem); }; }
  const MB = (b) => Math.round(b / 1048576 * 10) / 10;
  G.report = () => {
    const by = { tex: [0, 0], buf: [0, 0], rb: [0, 0] }, big = [];
    for (const [o, v] of live) { by[v.kind][0]++; by[v.kind][1] += v.bytes; if (v.bytes > 2e6) big.push(v.kind + " " + MB(v.bytes) + "MB"); }
    let fb = 0;
    const cx = ctxs.map(c => {
      const g = c.gl, W = g.drawingBufferWidth, H = g.drawingBufferHeight, aa = c.attrs && c.attrs.antialias, px = W * H;
      // a drawing buffer: the colour and depth/stencil (each 4 samples when antialiased) + the resolved colour + the one shown
      const bytes = px * (aa ? 4 * (4 + 4) + 4 + 4 : 4 + 4 + 4);
      const lost = g.isContextLost(), on = c.canvas.isConnected;
      if (!lost) fb += bytes;
      return { W, H, css: [c.canvas.clientWidth, c.canvas.clientHeight], dpr: devicePixelRatio, aa, lost, on, fbMB: MB(bytes) };
    });
    let wm = 0; for (const r of wasm) { const m = r.deref(); if (m) wm += m.buffer.byteLength; }
    return { ctx: cx, created: G.created, lostEvents: G.lost, tex: by.tex[0], texMB: MB(by.tex[1]), buf: by.buf[0], bufMB: MB(by.buf[1]), rb: by.rb[0], rbMB: MB(by.rb[1]), fbMB: MB(fb), gpuMB: MB(by.tex[1] + by.buf[1] + by.rb[1] + fb), wasmMB: MB(wm), wasmN: wasm.filter(r => r.deref()).length, big: big.slice(0, 12) };
  };
})();
// (measuring) a frame answers its parent with its report
addEventListener("message", (e) => { if (e.data && e.data.type === "__glreport" && window.__gl) { const rep = window.__gl.report(); rep.heapMB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null; rep.href = location.href; e.source.postMessage({ type: "__glrep", n: e.data.n, rep }, "*"); } });
