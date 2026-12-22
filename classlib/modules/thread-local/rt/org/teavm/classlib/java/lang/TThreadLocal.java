// compu.tr: java.lang.ThreadLocal for TeaVM's threads. TeaVM's own version fails to compile in the
// in-browser compiler as soon as a program calls get() (its main-thread fast path). Each thread's
// values are kept per thread, as in the JDK; a value is created by initialValue() on the first get()
// of each thread, and remove() makes the next get() create it again.
package org.teavm.classlib.java.lang;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.Objects;
import java.util.function.Supplier;

public class TThreadLocal<T> {
    // thread -> (thread local -> value); entries of threads that have ended are dropped as new
    // threads come
    private static final Map<Thread, Map<TThreadLocal<?>, Object>> VALUES = new HashMap<>();

    public TThreadLocal() {
    }

    protected T initialValue() {
        return null;
    }

    public static <S> TThreadLocal<S> withInitial(Supplier<? extends S> supplier) {
        Objects.requireNonNull(supplier);
        return new TThreadLocal<S>() {
            @Override
            protected S initialValue() {
                return supplier.get();
            }
        };
    }

    // (keyed by identity: ThreadLocal keeps Object's equals and hashCode)
    private static Map<TThreadLocal<?>, Object> values(boolean create) {
        Thread t = Thread.currentThread();
        Map<TThreadLocal<?>, Object> m = VALUES.get(t);
        if (m == null && create) {
            for (Iterator<Thread> it = VALUES.keySet().iterator(); it.hasNext(); ) {
                Thread other = it.next();
                if (other != t && !other.isAlive()) {
                    it.remove();
                }
            }
            m = new HashMap<>();
            VALUES.put(t, m);
        }
        return m;
    }

    @SuppressWarnings("unchecked")
    public T get() {
        Map<TThreadLocal<?>, Object> m = values(true);
        if (m.containsKey(this)) {
            return (T) m.get(this);
        }
        T value = initialValue();
        m.put(this, value);
        return value;
    }

    public void set(T value) {
        values(true).put(this, value);
    }

    public void remove() {
        Map<TThreadLocal<?>, Object> m = values(false);
        if (m != null) {
            m.remove(this);
        }
    }

}
