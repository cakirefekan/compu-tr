// compu.tr: java.lang.ThreadGroup for TeaVM. As in JDK 21+, a thread group is a name, a parent and
// a maximum priority; groups no longer track or control their threads (the methods that did are
// gone or do nothing). Every thread is in the "main" group.
package org.teavm.classlib.java.lang;

public class TThreadGroup implements Thread.UncaughtExceptionHandler {
    static final TThreadGroup MAIN = new TThreadGroup(null, "main", Thread.MAX_PRIORITY);

    private final TThreadGroup parent;
    private final String name;
    private int maxPriority;
    private boolean daemon;

    private TThreadGroup(TThreadGroup parent, String name, int maxPriority) {
        this.parent = parent;
        this.name = name;
        this.maxPriority = maxPriority;
    }

    public TThreadGroup(String name) {
        this(MAIN, name);
    }

    public TThreadGroup(TThreadGroup parent, String name) {
        this(java.util.Objects.requireNonNull(parent), name, parent.maxPriority);
    }

    public final String getName() {
        return name;
    }

    public final TThreadGroup getParent() {
        return parent;
    }

    public final int getMaxPriority() {
        return maxPriority;
    }

    public final void setMaxPriority(int pri) {
        if (pri >= Thread.MIN_PRIORITY && pri <= Thread.MAX_PRIORITY) {
            maxPriority = parent != null ? Math.min(pri, parent.maxPriority) : pri;
        }
    }

    @Deprecated
    public final boolean isDaemon() {
        return daemon;
    }

    @Deprecated
    public final void setDaemon(boolean daemon) {
        this.daemon = daemon;
    }

    public final boolean parentOf(TThreadGroup g) {
        for (; g != null; g = g.parent) {
            if (g == this) {
                return true;
            }
        }
        return false;
    }

    public int activeCount() {
        return 0;
    }

    public int activeGroupCount() {
        return 0;
    }

    @Override
    public void uncaughtException(Thread t, Throwable e) {
        if (parent != null) {
            parent.uncaughtException(t, e);
        } else {
            Thread.UncaughtExceptionHandler h = Thread.getDefaultUncaughtExceptionHandler();
            if (h != null) {
                h.uncaughtException(t, e);
            } else {
                System.err.print("Exception in thread \"" + t.getName() + "\" ");
                e.printStackTrace(System.err);
            }
        }
    }

    @Override
    public String toString() {
        return getClass().getName() + "[name=" + getName() + ",maxpri=" + getMaxPriority() + "]";
    }
}
