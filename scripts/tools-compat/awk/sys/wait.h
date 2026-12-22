/* compu.tr: WASI has no processes; the status macros awk uses for system() */
#ifndef COMPAT_SYS_WAIT_H
#define COMPAT_SYS_WAIT_H
#define WIFEXITED(s) (((s) & 0x7f) == 0)
#define WEXITSTATUS(s) (((s) >> 8) & 0xff)
#define WIFSIGNALED(s) (((s) & 0x7f) != 0 && ((s) & 0x7f) != 0x7f)
#define WTERMSIG(s) ((s) & 0x7f)
#define WCOREDUMP(s) ((s) & 0x80)
#endif
