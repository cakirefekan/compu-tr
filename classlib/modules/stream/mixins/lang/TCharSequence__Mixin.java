// compu.tr: CharSequence.chars/codePoints (default methods) on OpenJDK's java.util.stream.
package org.teavm.classlib.java.lang;

final class TCharSequence__Mixin {
    public java.util.stream.IntStream chars() {
        return org.teavm.classlib.impl.ComputrStreams.chars((CharSequence) (Object) this);
    }

    public java.util.stream.IntStream codePoints() {
        return org.teavm.classlib.impl.ComputrStreams.codePoints((CharSequence) (Object) this);
    }
}
