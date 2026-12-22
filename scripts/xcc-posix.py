"""Adds the process calls of compu.tr's terminal (docs/kernel.md) to xcc's headers in
public/runtime/vendor/xcc/sysroot.bin.

xcc's libc declares fork, exec, waitpid, pipe, dup2, kill, signal ... only for native targets, not
for WebAssembly. compu.tr's terminal runs C programs as processes of its kernel, whose process calls
a program imports from the module "computr" (public/app/kernel/proc-worker.js). Here they become
static inline functions in unistd.h, sys/wait.h, signal.h, sys/types.h and termios-like calls, so a
program written for Linux compiles as it is. Each call returns -1 and sets errno (Linux numbers,
errno.h) on failure. Run again after replacing sysroot.bin or changing a block (idempotent).
sysroot.bin: [u16 name length][name][u32 size][bytes] entries, big-endian, not compressed."""
import os, struct

PATH = os.path.join(os.path.dirname(__file__), "..", "public", "runtime", "vendor", "xcc", "sysroot.bin")
MARK = "// compu.tr: processes"

IMPORT = '__attribute__((import_module("computr"), import_name(#n)))'

TYPES = MARK + """ (scripts/xcc-posix.py)
#if defined(__wasm)
typedef int pid_t;
typedef unsigned int uid_t;
typedef unsigned int gid_t;
typedef unsigned int mode_t;
#endif
"""

# helpers shared by the headers (each header may come first)
COMMON = """#if defined(__wasm) && !defined(__COMPUTR_PROC)
#define __COMPUTR_PROC
#include <errno.h>
#define __COMPUTR(n) __attribute__((import_module("computr"), import_name(#n)))
static inline int __computr_ret(int r) { if (r < 0) { errno = -r; return -1; } return r; }
#endif
"""

UNISTD = MARK + """ (scripts/xcc-posix.py)
""" + COMMON + """#if defined(__wasm)
#include <stdarg.h>
/* fork saves the call stack here (Binaryen's asyncify, public/app/kernel/proc-worker.js) */
static long long __computr_fork_stack[8192];
int __computr_fork(void *, int) __COMPUTR(c_fork);
int __computr_execve(const char *, char *const[], char *const[]) __COMPUTR(c_execve);
int __computr_getpid(void) __COMPUTR(c_getpid);
int __computr_getppid(void) __COMPUTR(c_getppid);
int __computr_getpgid(int) __COMPUTR(c_getpgid);
int __computr_setpgid(int, int) __COMPUTR(c_setpgid);
int __computr_tcgetpgrp(void) __COMPUTR(c_tcgetpgrp);
int __computr_tcsetpgrp(int) __COMPUTR(c_tcsetpgrp);
int __computr_isatty(int) __COMPUTR(c_isatty);
int __computr_dup(int) __COMPUTR(c_dup);
int __computr_dup2(int, int) __COMPUTR(c_dup2);
int __computr_pipe(int *) __COMPUTR(c_pipe);
int __computr_chdir(const char *) __COMPUTR(c_chdir);
int __computr_getcwd(char *, size_t) __COMPUTR(c_getcwd);
int __computr_alarm(unsigned) __COMPUTR(c_alarm);
int __computr_pause(void) __COMPUTR(c_pause);
int __computr_sleep_ms(int) __COMPUTR(c_sleep_ms);

static inline pid_t fork(void) { return __computr_ret(__computr_fork(__computr_fork_stack, (int)sizeof __computr_fork_stack)); }
static inline pid_t vfork(void) { return fork(); }
static inline int execve(const char *path, char *const argv[], char *const envp[]) { return __computr_ret(__computr_execve(path, argv, envp)); }
static inline int execv(const char *path, char *const argv[]) { return __computr_ret(__computr_execve(path, argv, 0)); }
/* the kernel looks a name without a slash up in PATH (and the terminal's commands) */
static inline int execvp(const char *file, char *const argv[]) { return __computr_ret(__computr_execve(file, argv, 0)); }
static inline int execvpe(const char *file, char *const argv[], char *const envp[]) { return __computr_ret(__computr_execve(file, argv, envp)); }
#define __COMPUTR_ARGS(first, last) \\
  char *__a[64]; int __n = 0; va_list __ap; __a[__n++] = (char *)(first); \\
  va_start(__ap, last); while (__n < 63 && (__a[__n] = va_arg(__ap, char *)) != 0) __n++; va_end(__ap); __a[__n] = 0;
static inline int execl(const char *path, const char *arg, ...) { __COMPUTR_ARGS(arg, arg) return execv(path, __a); }
static inline int execlp(const char *file, const char *arg, ...) { __COMPUTR_ARGS(arg, arg) return execvp(file, __a); }
static inline pid_t getpid(void) { return __computr_getpid(); }
static inline pid_t getppid(void) { return __computr_getppid(); }
static inline pid_t getpgid(pid_t pid) { return __computr_ret(__computr_getpgid(pid)); }
static inline pid_t getpgrp(void) { return __computr_getpgid(0); }
static inline int setpgid(pid_t pid, pid_t pgid) { return __computr_ret(__computr_setpgid(pid, pgid)); }
static inline pid_t setsid(void) { return setpgid(0, 0) < 0 ? -1 : getpid(); }
static inline pid_t tcgetpgrp(int fd) { (void)fd; return __computr_tcgetpgrp(); }
static inline int tcsetpgrp(int fd, pid_t pgrp) { (void)fd; return __computr_ret(__computr_tcsetpgrp(pgrp)); }
static inline int isatty(int fd) { int r = __computr_isatty(fd); if (r < 0) { errno = -r; return 0; } if (!r) errno = 25; return r; }
static inline int dup(int fd) { return __computr_ret(__computr_dup(fd)); }
static inline int dup2(int fd, int to) { return __computr_ret(__computr_dup2(fd, to)); }
static inline int pipe(int fds[2]) { return __computr_ret(__computr_pipe(fds)); }
static inline int __computr_chdir_w(const char *p) { return __computr_ret(__computr_chdir(p)); }
static inline char *__computr_getcwd_w(char *buf, size_t size) { int r = __computr_getcwd(buf, size); if (r < 0) { errno = -r; return 0; } return buf; }
#define chdir __computr_chdir_w
#define getcwd __computr_getcwd_w
static inline unsigned alarm(unsigned sec) { return (unsigned)__computr_alarm(sec); }
static inline int pause(void) { return __computr_ret(__computr_pause()); }
static inline unsigned sleep(unsigned sec) { return __computr_sleep_ms((int)sec * 1000) < 0 ? sec : 0; }
static inline int usleep(unsigned usec) { return __computr_ret(__computr_sleep_ms((int)(usec / 1000))); }
/* _exit: end now, without flushing stdio (a child after a failed exec) */
__attribute__((import_module("wasi_snapshot_preview1"), import_name("proc_exit"))) _Noreturn void __computr_proc_exit(int);
static inline _Noreturn void _exit(int code) { __computr_proc_exit(code); }
static inline _Noreturn void _Exit(int code) { __computr_proc_exit(code); }
static inline uid_t getuid(void) { return 1000; }
static inline uid_t geteuid(void) { return 1000; }
static inline gid_t getgid(void) { return 1000; }
static inline gid_t getegid(void) { return 1000; }
#endif
"""

WAIT = MARK + """ (scripts/xcc-posix.py)
""" + COMMON + """#if defined(__wasm)
#include <sys/types.h>
#define WNOHANG     1
#define WUNTRACED   2
#define WCONTINUED  8
#define WEXITSTATUS(x)  (((x) >> 8) & 0xff)
#define WTERMSIG(x)     ((x) & 0x7f)
#define WSTOPSIG(x)     WEXITSTATUS(x)
#define WIFEXITED(x)    (WTERMSIG(x) == 0)
#define WIFSIGNALED(x)  (((signed char)(((x) & 0x7f) + 1) >> 1) > 0)
#define WIFSTOPPED(x)   (((x) & 0xff) == 0x7f)
#define WIFCONTINUED(x) ((x) == 0xffff)
#define WCOREDUMP(x)    ((x) & 0x80)
int __computr_waitpid(int, int *, int) __COMPUTR(c_waitpid);
static inline pid_t waitpid(pid_t pid, int *status, int options) { return __computr_ret(__computr_waitpid(pid, status, options)); }
static inline pid_t wait(int *status) { return waitpid(-1, status, 0); }
#endif
"""

SIGNAL = MARK + """ (scripts/xcc-posix.py)
""" + COMMON + """#if defined(__wasm)
#include <sys/types.h>
#define SIGHUP     1
#define SIGINT     2
#define SIGQUIT    3
#define SIGILL     4
#define SIGTRAP    5
#define SIGABRT    6
#define SIGBUS     7
#define SIGFPE     8
#define SIGKILL    9
#define SIGUSR1    10
#define SIGSEGV    11
#define SIGUSR2    12
#define SIGPIPE    13
#define SIGALRM    14
#define SIGTERM    15
#define SIGCHLD    17
#define SIGCONT    18
#define SIGSTOP    19
#define SIGTSTP    20
#define SIGTTIN    21
#define SIGTTOU    22
#define SIGURG     23
#define SIGWINCH   28
#define NSIG       32
typedef void (*sighandler_t)(int);
/* a handler is a function index in the program's table (from 1 on): SIG_IGN must be none of them */
#define SIG_DFL  ((sighandler_t)0)
#define SIG_IGN  ((sighandler_t)0x7ffffffe)
#define SIG_ERR  ((sighandler_t)-1)
/* to the kernel: 0 default, 1 ignore, index + 2 a handler; -1 asks without changing */
static inline int __computr_sigcode(sighandler_t h) { return h == SIG_DFL ? 0 : h == SIG_IGN ? 1 : (int)h + 2; }
static inline sighandler_t __computr_sigh(int c) { return c == 0 ? SIG_DFL : c == 1 ? SIG_IGN : (sighandler_t)(c - 2); }
typedef unsigned long sigset_t;
struct sigaction {
  sighandler_t sa_handler;
  sigset_t sa_mask;
  int sa_flags;
  void (*sa_restorer)(void);
};
#define SA_RESTART   0x10000000
#define SA_NOCLDSTOP 1
#define SA_NODEFER   0x40000000
#define SA_RESETHAND 0x80000000
#define SIG_BLOCK    0
#define SIG_UNBLOCK  1
#define SIG_SETMASK  2
int __computr_kill(int, int) __COMPUTR(c_kill);
int __computr_signal(int, int) __COMPUTR(c_signal);
static inline int kill(pid_t pid, int sig) { return __computr_ret(__computr_kill(pid, sig)); }
int __computr_getpid(void) __COMPUTR(c_getpid);
static inline int raise(int sig) { return kill(__computr_getpid(), sig); }
/* a handler is the program's function index: the terminal compiles with --export-table */
static inline sighandler_t signal(int sig, sighandler_t h) {
  int r = __computr_signal(sig, __computr_sigcode(h));
  if (r < 0) { errno = -r; return SIG_ERR; }
  return __computr_sigh(r);
}
static inline int sigaction(int sig, const struct sigaction *act, struct sigaction *old) {
  int r = __computr_signal(sig, act ? __computr_sigcode(act->sa_handler) : -1);
  if (r < 0) { errno = -r; return -1; }
  if (old) { old->sa_handler = __computr_sigh(r); old->sa_mask = 0; old->sa_flags = 0; old->sa_restorer = 0; }
  return 0;
}
static inline int sigemptyset(sigset_t *s) { *s = 0; return 0; }
static inline int sigfillset(sigset_t *s) { *s = ~0UL; return 0; }
static inline int sigaddset(sigset_t *s, int n) { *s |= 1UL << n; return 0; }
static inline int sigdelset(sigset_t *s, int n) { *s &= ~(1UL << n); return 0; }
static inline int sigismember(const sigset_t *s, int n) { return (*s >> n) & 1; }
/* signals are not blocked: delivery happens when a system call returns */
static inline int sigprocmask(int how, const sigset_t *set, sigset_t *old) { (void)how; (void)set; if (old) *old = 0; return 0; }
static inline int killpg(pid_t pgrp, int sig) { return kill(-pgrp, sig); }
#endif
"""

PATCHES = {"usr/include/sys/types.h": TYPES, "usr/include/unistd.h": UNISTD, "usr/include/sys/wait.h": WAIT, "usr/include/signal.h": SIGNAL}

data = open(PATH, "rb").read()
entries, i = [], 0
while i < len(data):
    n = struct.unpack(">H", data[i:i + 2])[0]
    name = data[i + 2:i + 2 + n].decode()
    size = struct.unpack(">I", data[i + 2 + n:i + 6 + n])[0]
    entries.append([name, data[i + 6 + n:i + 6 + n + size]])
    i += 6 + n + size
changed = 0
for e in entries:
    add = PATCHES.get(e[0])
    if not add:
        continue
    text = e[1].decode()
    if MARK in text:                  # an earlier version of the block: replace it
        text = text[:text.index(MARK)]
    new = (text.rstrip("\n") + "\n\n" + add).encode()
    if new != e[1]:
        e[1] = new
        changed += 1
if not changed:
    print("the headers already have the change")
    raise SystemExit
out = b"".join(struct.pack(">H", len(n.encode())) + n.encode() + struct.pack(">I", len(b)) + b for n, b in entries)
open(PATH, "wb").write(out)
print(f"{changed} headers changed; sysroot.bin {len(data)} -> {len(out)} bytes")
