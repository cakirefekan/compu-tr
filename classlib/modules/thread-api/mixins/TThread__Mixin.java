// compu.tr: Thread API of later JDKs that TeaVM's Thread lacks: getState (a thread is NEW until
// started, RUNNABLE while alive, TERMINATED after; TeaVM does not expose finer states), thread
// groups (every thread is in "main"), onSpinWait (gives the other threads a turn: TeaVM's threads
// only switch when one waits, so a spin loop would otherwise never end) and sleep with nanoseconds.
package org.teavm.classlib.java.lang;

final class TThread__Mixin {
    public boolean computrStarted;
    // the threads started so far (for getAllStackTraces, and for ending the program as a JVM does:
    // once main and every non-daemon thread have finished)
    public static java.util.ArrayList<Thread> computrThreads;

    private void start$orig() {
    }

    public void start() {
        computrStarted = true;
        if (computrThreads == null) {
            computrThreads = new java.util.ArrayList<>();
        }
        computrThreads.add((Thread) (Object) this);
        start$orig();
    }

    public static java.util.Map<Thread, StackTraceElement[]> getAllStackTraces() {
        java.util.Map<Thread, StackTraceElement[]> out = new java.util.HashMap<>();
        out.put(Thread.currentThread(), new StackTraceElement[0]);
        if (computrThreads != null) {
            for (java.util.Iterator<Thread> it = computrThreads.iterator(); it.hasNext(); ) {
                Thread t = it.next();
                if (t.isAlive()) {
                    out.put(t, new StackTraceElement[0]);
                } else {
                    it.remove();
                }
            }
        }
        return out;
    }

    public Thread.State getState() {
        TThread t = (TThread) (Object) this;
        if (!computrStarted && t != (Object) Thread.currentThread()) {
            return Thread.State.NEW;
        }
        return t.isAlive() || t == (Object) Thread.currentThread() ? Thread.State.RUNNABLE : Thread.State.TERMINATED;
    }

    public final ThreadGroup getThreadGroup() {
        TThread t = (TThread) (Object) this;
        return computrStarted && !t.isAlive() ? null : (ThreadGroup) (Object) TThreadGroup.MAIN;
    }

    public static void onSpinWait() {
        Thread.yield();
    }

    public void setContextClassLoader(ClassLoader cl) {
    }

    public static void sleep(long millis, int nanos) throws InterruptedException {
        if (millis < 0) {
            throw new IllegalArgumentException("timeout value is negative");
        }
        if (nanos < 0 || nanos > 999999) {
            throw new IllegalArgumentException("nanosecond timeout value out of range");
        }
        if (nanos > 0 && millis < Long.MAX_VALUE) {
            millis++;
        }
        Thread.sleep(millis);
    }
}
