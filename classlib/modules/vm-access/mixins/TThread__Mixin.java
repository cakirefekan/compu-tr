// compu.tr: what OpenJDK's java.util.concurrent asks of a Thread beyond TeaVM's: the fields it
// reaches through Unsafe (the park blocker, ThreadLocalRandom's seeds, the thread-local maps that
// a pool clears) and the methods of later JDKs. There are no virtual threads.
package org.teavm.classlib.java.lang;

final class TThread__Mixin {
    public volatile Object parkBlocker;
    public long threadLocalRandomSeed;
    public int threadLocalRandomProbe;
    public int threadLocalRandomSecondarySeed;
    public Object threadLocals;
    public Object inheritableThreadLocals;

    public boolean isVirtual() {
        return false;
    }

    public final long threadId() {
        return ((TThread) (Object) this).getId();
    }
}
