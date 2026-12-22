// compu.tr: Unsafe.park/unpark (under LockSupport) on TeaVM's threads, with a permit per thread
// guarded by the permit object's monitor (Object.wait/notify, which TeaVM's threads support).
// As in the JDK, park returns when the permit is available, on unpark, on interrupt (keeping the
// interrupt flag) or when the time is up, and may return without a reason.
package jdk.internal.computr;

import java.util.HashMap;
import java.util.Map;

public final class Park {
    private Park() {
    }

    private static final class Permit {
        boolean available;
    }

    private static final Map<Thread, Permit> PERMITS = new HashMap<>();

    private static Permit permit(Thread t) {
        Permit p = PERMITS.get(t);
        if (p == null) {
            p = new Permit();
            PERMITS.put(t, p);
        }
        return p;
    }

    public static void park(boolean absolute, long time) {
        Thread t = Thread.currentThread();
        Permit p = permit(t);
        synchronized (p) {
            if (p.available) {
                p.available = false;
                return;
            }
            if (t.isInterrupted() || (absolute && time <= System.currentTimeMillis()) || (!absolute && time < 0)) {
                return;
            }
            try {
                if (!absolute && time == 0) {
                    p.wait();
                } else {
                    long ms = absolute ? time - System.currentTimeMillis() : (time + 999_999) / 1_000_000;
                    if (ms > 0) {
                        p.wait(ms);
                    }
                }
            } catch (InterruptedException e) {
                t.interrupt();
            }
            p.available = false;
        }
    }

    public static void unpark(Object thread) {
        if (thread == null) {
            return;
        }
        Permit p = permit((Thread) thread);
        synchronized (p) {
            p.available = true;
            p.notifyAll();
        }
    }
}
