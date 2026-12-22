// compu.tr: OpenJDK's jdk.internal.vm.ThreadContainers (the registry tools read) without the registry.
package jdk.internal.vm;

import java.util.stream.Stream;

public final class ThreadContainers {
    private ThreadContainers() {
    }

    private static final ThreadContainer ROOT = new ThreadContainer("<root>") {
        @Override
        public Stream<Thread> threads() {
            return Stream.empty();
        }
    };

    public static Object registerContainer(ThreadContainer container) {
        return container;
    }

    public static void deregisterContainer(Object key) {
    }

    public static ThreadContainer root() {
        return ROOT;
    }
}
