// compu.tr: OpenJDK's jdk.internal.vm.ThreadContainer reduced to what thread pools use. In the JDK,
// containers let tools list the threads of an executor (thread dumps); there are no such tools in
// the browser, so a container keeps no threads.
package jdk.internal.vm;

import java.util.stream.Stream;

public abstract class ThreadContainer {
    private final String name;

    protected ThreadContainer(boolean shared) {
        this.name = null;
    }

    protected ThreadContainer(String name) {
        this.name = name;
    }

    public String name() {
        return name;
    }

    public ThreadContainer parent() {
        return null;
    }

    public Thread owner() {
        return null;
    }

    public long threadCount() {
        return threads().count();
    }

    public abstract Stream<Thread> threads();

    public void onStart(Thread thread) {
    }

    public void onExit(Thread thread) {
    }

    public final void add(Thread thread) {
    }

    public final void remove(Thread thread) {
    }

    @Override
    public String toString() {
        return name != null ? name : getClass().getName() + "@" + Integer.toHexString(System.identityHashCode(this));
    }
}
