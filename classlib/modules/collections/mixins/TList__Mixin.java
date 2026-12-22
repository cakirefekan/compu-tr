// compu.tr: List.sort (a default method) as in the JDK: sort a copy, then write it back through a
// ListIterator. TeaVM's called Collections.sort, which (OpenJDK's Collections) calls List.sort, so
// sorting a list without its own sort (LinkedList, sublists, ...) recursed until the stack overflowed.
package org.teavm.classlib.java.util;

final class TList__Mixin {
    @SuppressWarnings({"unchecked", "rawtypes"})
    public void sort(java.util.Comparator<Object> c) {
        java.util.List<Object> self = (java.util.List<Object>) (Object) this;
        Object[] a = self.toArray();
        java.util.Arrays.sort(a, (java.util.Comparator) c);
        java.util.ListIterator<Object> i = self.listIterator();
        for (Object e : a) {
            i.next();
            i.set(e);
        }
    }
}
