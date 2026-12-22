// compu.tr kernel: the file system and open files (docs/kernel.md).
// One file system for all processes: {files: Map<path, {data, mtime, buf?}>, dirs: Map<path, mtime>},
// absolute paths ("/" is the project's folder), mtime in ms; the same object terminal.js uses.
// An open file description is shared by the descriptors that dup() and fork() make, with its
// offset, as on Unix: {kind: "file" | "dir" | "pipe" | "tty", path?, pos, append, refs, ...}.
// A file may carry access: [patterns], the programs that may read it (a hidden file a course lets
// only some commands use): to every other program, and to the page, it does not exist (stat,
// open, readdir, exec), and no one may change it. `may(file)` answers for the program asking now
// (the kernel sets it); the kernel's own reads (fs.files) do not ask.

export const E = { SUCCESS: 0, TOOBIG: 1, ACCES: 2, AGAIN: 6, BADF: 8, CHILD: 10, EXIST: 20, INTR: 27, INVAL: 28, IO: 29, ISDIR: 31, MFILE: 33,
  NOENT: 44, NOMEM: 48, NOEXEC: 45, NOSYS: 52, NOTDIR: 54, NOTEMPTY: 55, NOTSUP: 58, NOTTY: 59, PERM: 63, PIPE: 64, SPIPE: 70, SRCH: 71, XDEV: 75 };
export const FT = { UNKNOWN: 0, CHAR: 2, DIR: 3, FILE: 4, FIFO: 6 };

export function norm(p) {
  const out = [];
  for (const part of p.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop(); else out.push(part);
  }
  return "/" + out.join("/");
}
export const parentOf = (p) => (p === "/" ? "/" : p.slice(0, p.lastIndexOf("/")) || "/");

export class VFS {
  constructor(fs) {
    this.fs = fs || { files: new Map(), dirs: new Map([["/", Date.now()]]) };
    if (!this.fs.dirs.has("/")) this.fs.dirs.set("/", Date.now());
    this.inodes = new Map();
    this.nextIno = 2;
    this.onChange = null;          // (path) => void: a file or folder changed (the page syncs the project)
    this.may = () => false;        // (file) => the program asking now may read this restricted file
  }
  // a restricted file the program asking now may not see
  hidden(p) { const f = this.fs.files.get(p); return !!(f && f.access && !this.may(f)); }
  restricted(p) { return !!this.fs.files.get(p)?.access; }
  ino(p) { if (!this.inodes.has(p)) this.inodes.set(p, this.nextIno++); return this.inodes.get(p); }
  isDir(p) { return this.fs.dirs.has(p); }
  isFile(p) { return this.fs.files.has(p) && !this.hidden(p); }
  touchDir(p) { this.fs.dirs.set(parentOf(p), Date.now()); }
  changed(p) { this.onChange?.(p); }

  // {ft, size, mtime, ino} or an errno
  stat(p) {
    if (this.isDir(p)) return { ft: FT.DIR, size: 4096, mtime: this.fs.dirs.get(p), ino: this.ino(p) };
    const f = this.fs.files.get(p);
    if (!f || this.hidden(p)) return E.NOENT;
    return { ft: FT.FILE, size: f.data.length, mtime: f.mtime, ino: this.ino(p), mode: f.mode };
  }
  // WASI oflags: 1 CREAT, 2 DIRECTORY, 4 EXCL, 8 TRUNC; fdflags: 1 APPEND
  open(p, oflags, fdflags) {
    if (this.isDir(p)) {
      if ((oflags & 5) === 5) return E.EXIST;
      return { kind: "dir", path: p, pos: 0, refs: 0 };
    }
    if (oflags & 2) return this.isFile(p) ? E.NOTDIR : E.NOENT;
    if (this.restricted(p)) {
      // not seen: as if it were not there, but it cannot be made either; seen: read only
      if (this.hidden(p)) return oflags & 1 ? E.ACCES : E.NOENT;
      if (oflags & 8) return E.ACCES;
    }
    let file = this.fs.files.get(p);
    if (file && (oflags & 4) && (oflags & 1)) return E.EXIST;
    if (!file) {
      if (!(oflags & 1)) return E.NOENT;
      const parent = parentOf(p);
      if (!this.isDir(parent)) return this.isFile(parent) ? E.NOTDIR : E.NOENT;
      file = { data: new Uint8Array(0), mtime: Date.now() };
      this.fs.files.set(p, file); this.touchDir(p); this.changed(p);
    }
    if (oflags & 8) { file.data = new Uint8Array(0); file.buf = null; file.mtime = Date.now(); this.changed(p); }
    return { kind: "file", path: p, pos: 0, append: !!(fdflags & 1), refs: 0 };
  }
  read(of, len, at = null) {
    const data = this.fs.files.get(of.path)?.data || new Uint8Array(0);
    const pos = at ?? of.pos;
    const out = data.slice(pos, Math.min(data.length, pos + len));
    if (at === null) of.pos += out.length;
    return out;
  }
  write(of, bytes, at = null) {
    const file = this.fs.files.get(of.path);
    if (!file) return E.BADF;
    if (file.access) return E.ACCES;
    let pos = at ?? (of.append ? file.data.length : of.pos);
    const end = pos + bytes.length;
    if (file.data.length < end) {
      const cap = file.buf && file.buf.length >= end ? file.buf : new Uint8Array(Math.max(end, (file.buf?.length || 0) * 2, 256));
      if (cap !== file.buf) cap.set(file.data);
      file.buf = cap;
      file.data = cap.subarray(0, end);
    }
    file.data.set(bytes, pos);
    file.mtime = Date.now();
    if (at === null) of.pos = end;
    this.changed(of.path);
    return bytes.length;
  }
  truncate(of, size) {
    const file = this.fs.files.get(of.path);
    if (!file) return E.BADF;
    if (file.access) return E.ACCES;
    if (size <= file.data.length) { file.data = file.data.slice(0, size); file.buf = null; }
    else { const d = new Uint8Array(size); d.set(file.data); file.data = d; file.buf = null; }
    file.mtime = Date.now();
    this.changed(of.path);
    return E.SUCCESS;
  }
  // [[name, ft, ino]] with "." and ".."
  readdir(p) {
    const prefix = p === "/" ? "/" : p + "/";
    const names = [];
    for (const d of this.fs.dirs.keys()) if (d !== p && d.startsWith(prefix) && !d.slice(prefix.length).includes("/")) names.push([d.slice(prefix.length), FT.DIR, this.ino(d)]);
    for (const f of this.fs.files.keys()) if (f.startsWith(prefix) && !f.slice(prefix.length).includes("/") && !this.hidden(f)) names.push([f.slice(prefix.length), FT.FILE, this.ino(f)]);
    names.sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return [[".", FT.DIR, this.ino(p)], ["..", FT.DIR, this.ino(parentOf(p))], ...names];
  }
  unlink(p) {
    if (this.isDir(p)) return E.ISDIR;
    if (this.restricted(p)) return this.hidden(p) ? E.NOENT : E.ACCES;
    if (!this.fs.files.delete(p)) return E.NOENT;
    this.touchDir(p); this.changed(p);
    return E.SUCCESS;
  }
  mkdir(p) {
    if (this.isDir(p) || this.fs.files.has(p)) return E.EXIST;
    if (!this.isDir(parentOf(p))) return E.NOENT;
    this.fs.dirs.set(p, Date.now()); this.touchDir(p); this.changed(p);
    return E.SUCCESS;
  }
  rmdir(p, busy = []) {
    if (this.isFile(p)) return E.NOTDIR;
    if (!this.isDir(p)) return E.NOENT;
    if (p === "/" || busy.includes(p)) return E.ACCES;
    const pre = p + "/";
    for (const k of this.fs.files.keys()) if (k.startsWith(pre)) return E.NOTEMPTY;
    for (const k of this.fs.dirs.keys()) if (k.startsWith(pre)) return E.NOTEMPTY;
    this.fs.dirs.delete(p); this.touchDir(p); this.changed(p);
    return E.SUCCESS;
  }
  rename(a, b) {
    if (a === b) return E.SUCCESS;
    if (!this.isDir(parentOf(b))) return E.NOENT;
    const { files, dirs } = this.fs;
    if (this.restricted(a)) return this.hidden(a) ? E.NOENT : E.ACCES;
    if (this.restricted(b)) return E.ACCES;
    if (this.isFile(a)) {
      if (this.isDir(b)) return E.ISDIR;
      files.set(b, files.get(a)); files.delete(a);
    } else if (this.isDir(a)) {
      if (b.startsWith(a + "/")) return E.INVAL;
      if (this.isFile(b)) return E.NOTDIR;
      if (this.isDir(b)) for (const k of [...files.keys(), ...dirs.keys()]) if (k.startsWith(b + "/")) return E.NOTEMPTY;
      const pre = a + "/";
      dirs.set(b, dirs.get(a)); dirs.delete(a);
      for (const k of [...dirs.keys()]) if (k.startsWith(pre)) { dirs.set(b + k.slice(a.length), dirs.get(k)); dirs.delete(k); }
      for (const k of [...files.keys()]) if (k.startsWith(pre)) { files.set(b + k.slice(a.length), files.get(k)); files.delete(k); }
    } else return E.NOENT;
    if (this.inodes.has(a)) { this.inodes.set(b, this.inodes.get(a)); this.inodes.delete(a); }
    this.touchDir(a); this.touchDir(b); this.changed(a); this.changed(b);
    return E.SUCCESS;
  }
  setTimes(p, mtimeMs) {
    if (this.restricted(p)) return this.hidden(p) ? E.NOENT : E.ACCES;
    if (this.isDir(p)) this.fs.dirs.set(p, mtimeMs);
    else if (this.isFile(p)) this.fs.files.get(p).mtime = mtimeMs;
    else return E.NOENT;
    return E.SUCCESS;
  }
  chmod(p, mode) {
    if (this.restricted(p)) return this.hidden(p) ? E.NOENT : E.ACCES;
    const f = this.fs.files.get(p);
    if (!f) return this.isDir(p) ? E.SUCCESS : E.NOENT;
    f.mode = mode & 0o7777;
    this.changed(p);
    return E.SUCCESS;
  }
}
