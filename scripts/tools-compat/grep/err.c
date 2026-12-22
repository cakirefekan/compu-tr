/* compu.tr: err(3) and warn(3), which wasi-libc declares but does not have */
#include <errno.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void out(int with_errno, int code, const char *fmt, va_list ap) {
	fputs("grep: ", stderr);
	if (fmt) vfprintf(stderr, fmt, ap);
	if (with_errno) fprintf(stderr, "%s%s", fmt ? ": " : "", strerror(code));
	fputc('\n', stderr);
}
void vwarn(const char *fmt, va_list ap) { out(1, errno, fmt, ap); }
void vwarnx(const char *fmt, va_list ap) { out(0, 0, fmt, ap); }
void warn(const char *fmt, ...) { va_list ap; va_start(ap, fmt); vwarn(fmt, ap); va_end(ap); }
void warnx(const char *fmt, ...) { va_list ap; va_start(ap, fmt); vwarnx(fmt, ap); va_end(ap); }
void verr(int st, const char *fmt, va_list ap) { vwarn(fmt, ap); exit(st); }
void verrx(int st, const char *fmt, va_list ap) { vwarnx(fmt, ap); exit(st); }
void err(int st, const char *fmt, ...) { va_list ap; va_start(ap, fmt); verr(st, fmt, ap); }
void errx(int st, const char *fmt, ...) { va_list ap; va_start(ap, fmt); verrx(st, fmt, ap); }
#include <stddef.h>
/* no paging under WASI: the advice is ignored */
int madvise(void *addr, size_t len, int advice) { (void)addr; (void)len; (void)advice; return 0; }
