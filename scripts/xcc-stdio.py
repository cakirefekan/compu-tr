"""Adds compu.tr's console behaviour to xcc's stdio.h in public/runtime/vendor/xcc/sysroot.bin.

xcc's wasm libc keeps printf output in stdout's buffer until a newline or the program's end, so a
prompt such as printf("Number: ") was shown only after the input was read. A C library on a
terminal shows it first (input from a terminal flushes stdout). Here every function that reads
stdin flushes stdout first: fgetc (so getc, getchar), fgets, fread, getline, scanf, fscanf,
vfscanf. Run again after replacing sysroot.bin or changing ADD (it does nothing when the change is there).
sysroot.bin: [u16 name length][name][u32 size][bytes] entries, big-endian, not compressed."""
import os, struct

PATH = os.path.join(os.path.dirname(__file__), "..", "public", "runtime", "vendor", "xcc", "sysroot.bin")
MARK = "// compu.tr: console input"
ADD = MARK + """ (scripts/xcc-stdio.py): like a C library on a terminal, what the program
// printed is shown before it reads stdin (a prompt such as printf("Number: ") before scanf).
#if defined(__wasm)
static inline int __computr_fgetc(FILE *fp) { if (fp == stdin) fflush(stdout); return fgetc(fp); }
static inline char *__computr_fgets(char *s, int n, FILE *fp) { if (fp == stdin) fflush(stdout); return fgets(s, n, fp); }
static inline size_t __computr_fread(void *b, size_t size, size_t count, FILE *fp) { if (fp == stdin) fflush(stdout); return fread(b, size, count, fp); }
static inline ssize_t __computr_getline(char **line, size_t *n, FILE *fp) { if (fp == stdin) fflush(stdout); return getline(line, n, fp); }
static inline int __computr_vfscanf(FILE *restrict fp, const char *restrict f, va_list ap) { if (fp == stdin) fflush(stdout); return vfscanf(fp, f, ap); }
static inline int __computr_fscanf(FILE *restrict fp, const char *restrict f, ...) { va_list ap; va_start(ap, f); int r = __computr_vfscanf(fp, f, ap); va_end(ap); return r; }
static inline int __computr_scanf(const char *restrict f, ...) { va_list ap; va_start(ap, f); int r = __computr_vfscanf(stdin, f, ap); va_end(ap); return r; }
#define fgetc __computr_fgetc
#define fgets __computr_fgets
#define fread __computr_fread
#define getline __computr_getline
#define vfscanf __computr_vfscanf
#define fscanf __computr_fscanf
#define scanf __computr_scanf
#endif
"""

data = open(PATH, "rb").read()
entries, i = [], 0
while i < len(data):
    n = struct.unpack(">H", data[i:i + 2])[0]
    name = data[i + 2:i + 2 + n].decode()
    size = struct.unpack(">I", data[i + 2 + n:i + 6 + n])[0]
    entries.append([name, data[i + 6 + n:i + 6 + n + size]])
    i += 6 + n + size
for e in entries:
    if e[0] == "usr/include/stdio.h":
        text = e[1].decode()
        if MARK in text:          # an earlier version of the change: replace it
            text = text[:text.index(MARK)]
        new = (text.rstrip("\n") + "\n\n" + ADD).encode()
        if new == e[1]:
            print("stdio.h already has the change")
            raise SystemExit
        e[1] = new
out = b"".join(struct.pack(">H", len(n.encode())) + n.encode() + struct.pack(">I", len(b)) + b for n, b in entries)
open(PATH, "wb").write(out)
print("stdio.h changed; sysroot.bin", len(data), "->", len(out), "bytes")
