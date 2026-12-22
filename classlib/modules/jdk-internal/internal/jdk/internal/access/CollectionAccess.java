// compu.tr: JavaUtilCollectionAccess on TeaVM: unmodifiable lists over an array that nothing else
// holds (Stream.toList and Collectors.toUnmodifiableList hand it over), as the JDK's do. The
// stable (lazily computed) collections of later JDKs are computed at once.
package jdk.internal.access;

import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.IntFunction;

final class CollectionAccess implements JavaUtilCollectionAccess {
    @Override
    @SuppressWarnings("unchecked")
    public <E> List<E> listFromTrustedArray(Object[] array) {
        for (Object o : array) {
            if (o == null) {
                throw new NullPointerException();
            }
        }
        return (List<E>) Collections.unmodifiableList(Arrays.asList(array));
    }

    @Override
    @SuppressWarnings("unchecked")
    public <E> List<E> listFromTrustedArrayNullsAllowed(Object[] array) {
        return (List<E>) Collections.unmodifiableList(Arrays.asList(array));
    }

    @Override
    @SuppressWarnings("unchecked")
    public <E> List<E> stableList(int size, IntFunction<? extends E> mapper) {
        Object[] a = new Object[size];
        for (int i = 0; i < size; i++) {
            a[i] = mapper.apply(i);
        }
        return (List<E>) Collections.unmodifiableList(Arrays.asList(a));
    }

    @Override
    public <K, V> Map<K, V> stableMap(Set<K> keys, Function<? super K, ? extends V> mapper) {
        Map<K, V> m = new LinkedHashMap<>();
        for (K k : keys) {
            m.put(k, mapper.apply(k));
        }
        return Collections.unmodifiableMap(m);
    }
}
