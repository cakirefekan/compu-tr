// compu.tr: String.chars/codePoints/lines on OpenJDK's java.util.stream.
package org.teavm.classlib.java.lang;

final class TString__Mixin {
    public java.util.stream.IntStream chars() {
        return org.teavm.classlib.impl.ComputrStreams.chars((String) (Object) this);
    }

    public java.util.stream.IntStream codePoints() {
        return org.teavm.classlib.impl.ComputrStreams.codePoints((String) (Object) this);
    }

    public java.util.stream.Stream<String> lines() {
        return org.teavm.classlib.impl.ComputrStreams.lines((String) (Object) this);
    }
}
