/* compu.tr: musl's regexec has no REG_STARTEND; this wrapper searches the part
   [pmatch[0].rm_so, pmatch[0].rm_eo) of the string the way FreeBSD's does */
#ifndef COMPAT_REGEX_STARTEND_H
#define COMPAT_REGEX_STARTEND_H
#include <regex.h>
#include <stdlib.h>
#include <string.h>
#ifndef REG_STARTEND
#define REG_STARTEND 0x10000
static inline int compat_regexec(const regex_t *re, const char *s, size_t n, regmatch_t *pm, int flags) {
	if (!(flags & REG_STARTEND))
		return regexec(re, s, n, pm, flags);
	regoff_t so = pm[0].rm_so, eo = pm[0].rm_eo;
	size_t len = (size_t)(eo - so);
	char *buf = malloc(len + 1);
	if (buf == NULL)
		return REG_ESPACE;
	memcpy(buf, s + so, len);
	buf[len] = '\0';
	int r = regexec(re, buf, n, pm, (flags & ~REG_STARTEND) | (so > 0 && s[so - 1] != '\n' ? REG_NOTBOL : 0));
	free(buf);
	if (r == 0)
		for (size_t i = 0; i < n; i++)
			if (pm[i].rm_so >= 0) { pm[i].rm_so += so; pm[i].rm_eo += so; }
	return r;
}
#define regexec compat_regexec
#endif
#endif
