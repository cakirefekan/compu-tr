// compu.tr: OpenJDK's jdk.internal.vm.SharedThreadContainer reduced to what ThreadPoolExecutor and
// ForkJoinPool use: a named container whose start(thread) starts the thread.
package jdk.internal.vm;

import java.util.stream.Stream;

public class SharedThreadContainer extends ThreadContainer implements AutoCloseable {
    private SharedThreadContainer(String name) {
        super(name);
    }

    public static SharedThreadContainer create(ThreadContainer parent, String name) {
        return new SharedThreadContainer(name);
    }

    public static SharedThreadContainer create(String name) {
        return new SharedThreadContainer(name);
    }

    @Override
    public Stream<Thread> threads() {
        return Stream.empty();
    }

    public void start(Thread thread) {
        thread.start();
    }

    @Override
    public void close() {
    }
}
