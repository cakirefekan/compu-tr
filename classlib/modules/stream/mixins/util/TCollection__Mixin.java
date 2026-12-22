// compu.tr: Collection.spliterator/stream/parallelStream (default methods) as in the JDK.
package org.teavm.classlib.java.util;

final class TCollection__Mixin {
    public java.util.Spliterator<Object> spliterator() {
        return java.util.Spliterators.spliterator((java.util.Collection<Object>) (Object) this, 0);
    }

    public java.util.stream.Stream<Object> stream() {
        return java.util.stream.StreamSupport.stream(((java.util.Collection<Object>) (Object) this).spliterator(), false);
    }

    public java.util.stream.Stream<Object> parallelStream() {
        return java.util.stream.StreamSupport.stream(((java.util.Collection<Object>) (Object) this).spliterator(), true);
    }
}
