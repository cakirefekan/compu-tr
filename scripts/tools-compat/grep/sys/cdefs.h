/* compu.tr: the FreeBSD macros grep uses, for wasi-libc (musl) */
#ifndef COMPAT_SYS_CDEFS_H
#define COMPAT_SYS_CDEFS_H
#include <stdint.h>
#define __FBSDID(x)
#define __unused __attribute__((unused))
#define __dead2 __attribute__((noreturn))
#define __printflike(a, b) __attribute__((format(printf, a, b)))
#define __DECONST(type, var) ((type)(uintptr_t)(const void *)(var))
#define __nonstring
#ifndef nitems
#define nitems(x) (sizeof((x)) / sizeof((x)[0]))
#endif
#endif
