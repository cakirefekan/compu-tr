// compu.tr: Reader.transferTo (Java 10), as in OpenJDK 25.
package org.teavm.classlib.java.io;

final class TReader__Mixin {
    public long transferTo(java.io.Writer out) throws java.io.IOException {
        java.util.Objects.requireNonNull(out, "out");
        long transferred = 0;
        char[] buffer = new char[8192];
        int n;
        while ((n = ((java.io.Reader) (Object) this).read(buffer, 0, buffer.length)) >= 0) {
            out.write(buffer, 0, n);
            transferred += n;
        }
        return transferred;
    }
}
