// compu.tr: BufferedReader.lines() as in the JDK, on OpenJDK's java.util.stream.
package org.teavm.classlib.java.io;

final class TBufferedReader__Mixin {
    public java.util.stream.Stream<String> lines() {
        return org.teavm.classlib.impl.ComputrStreams.lines((java.io.BufferedReader) (Object) this);
    }
}
