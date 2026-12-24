/* sqlite3 shell for WASI (compu.tr's terminal): WASI has no processes. The shell's test runner
   still calls popen/pclose even with SQLITE_OMIT_POPEN; these say "no subprocess" instead. */
#include <stdio.h>
static inline FILE *popen(const char *cmd, const char *mode) { (void)cmd; (void)mode; return 0; }
static inline int pclose(FILE *f) { (void)f; return -1; }
