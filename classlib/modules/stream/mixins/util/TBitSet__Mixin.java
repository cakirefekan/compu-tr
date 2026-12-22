// compu.tr: BitSet.stream() as in the JDK (the indices of the set bits, in order).
package org.teavm.classlib.java.util;

final class TBitSet__Mixin {
    public java.util.stream.IntStream stream() {
        return org.teavm.classlib.impl.ComputrStreams.setBits((java.util.BitSet) (Object) this);
    }
}
