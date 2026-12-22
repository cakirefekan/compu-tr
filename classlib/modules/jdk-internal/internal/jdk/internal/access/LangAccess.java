// compu.tr: JavaLangAccess on TeaVM.
package jdk.internal.access;

import jdk.internal.vm.ThreadContainer;

final class LangAccess implements JavaLangAccess {
    @Override
    public Thread currentCarrierThread() {
        return Thread.currentThread();
    }

    @Override
    public void parkVirtualThread() {
        throw new UnsupportedOperationException("compu.tr: virtual threads are not supported");
    }

    @Override
    public void parkVirtualThread(long nanos) {
        throw new UnsupportedOperationException("compu.tr: virtual threads are not supported");
    }

    @Override
    public void unparkVirtualThread(Thread thread) {
        throw new UnsupportedOperationException("compu.tr: virtual threads are not supported");
    }

    @Override
    public void start(Thread thread, ThreadContainer container) {
        container.onStart(thread);
        thread.start();
    }

    @Override
    public String join(String prefix, String suffix, String delimiter, String[] elements, int size) {
        StringBuilder b = new StringBuilder(prefix);
        for (int i = 0; i < size; i++) {
            if (i > 0) {
                b.append(delimiter);
            }
            b.append(elements[i]);
        }
        return b.append(suffix).toString();
    }
}
