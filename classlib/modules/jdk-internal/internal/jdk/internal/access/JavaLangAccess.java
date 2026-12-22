// compu.tr: the methods of OpenJDK's jdk.internal.access.JavaLangAccess that ported OpenJDK code
// calls. There are no virtual threads, so a thread is its own carrier.
package jdk.internal.access;

import jdk.internal.vm.ThreadContainer;

public interface JavaLangAccess {
    Thread currentCarrierThread();

    void parkVirtualThread();

    void parkVirtualThread(long nanos);

    void unparkVirtualThread(Thread thread);

    void start(Thread thread, ThreadContainer container);

    // StringJoiner: prefix, the first size elements separated by delimiter, suffix
    String join(String prefix, String suffix, String delimiter, String[] elements, int size);
}
