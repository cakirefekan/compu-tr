/* compu.tr: FreeBSD functions and flags grep uses that wasi-libc (musl) does not have */
#ifndef COMPAT_FREEBSD_H
#define COMPAT_FREEBSD_H
#include <err.h>
#include <errno.h>
#include <stdarg.h>
#define getprogname() "grep"
#define MAP_NOCORE 0
#define MAP_NOSYNC 0
static inline void warnc(int code, const char *fmt, ...) {
	va_list ap;
	va_start(ap, fmt);
	errno = code;
	vwarn(fmt, ap);
	va_end(ap);
}
#endif
