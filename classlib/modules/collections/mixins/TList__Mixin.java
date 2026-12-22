// compu.tr: List.sort (a default method) as in the JDK: sort a copy, then write it back through a
// ListIterator. TeaVM's called Collections.sort, which (OpenJDK's Collections) calls List.sort, so
// sorting a list without its own sort (LinkedList, sublists, ...) recursed until the stack overflowed.
// The loops count to size() instead of asking hasNext(): with the hasNext() loops of toArray() and
// of the JDK's body, TeaVM's inlining of this method into some programs produced code that ran past
// the end of the array (ArrayIndexOutOfBoundsException; e.g. LinkedList.sort together with
// stream().distinct().sorted().collect(toCollection(ArrayDeque::new))).
package org.teavm.classlib.java.util;

final class TList__Mixin {
    @SuppressWarnings({"unchecked", "rawtypes"})
    public void sort(java.util.Comparator<Object> c) {
        java.util.List<Object> self = (java.util.List<Object>) (Object) this;
        int n = self.size();
        Object[] a = new Object[n];
        java.util.ListIterator<Object> i = self.listIterator();
        for (int k = 0; k < n; k++) {
            a[k] = i.next();
        }
        java.util.Arrays.sort(a, (java.util.Comparator) c);
        i = self.listIterator();
        for (int k = 0; k < n; k++) {
            i.next();
            i.set(a[k]);
        }
    }
}
