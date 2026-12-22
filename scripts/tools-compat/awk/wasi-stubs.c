/* compu.tr: no processes under WASI: system() and pipes to commands are not available */
#include <stdio.h>
#include <errno.h>
int system(const char *cmd) { (void)cmd; errno = ENOSYS; return -1; }
FILE *popen(const char *cmd, const char *mode) { (void)cmd; (void)mode; errno = ENOSYS; return NULL; }
int pclose(FILE *f) { return fclose(f); }
