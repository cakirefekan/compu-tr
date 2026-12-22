// compu.tr: System.in for the browser. TeaVM's own version always reports end of input; this one
// reads the page's console. Each byte comes from the "computrStdin" import of the worker running the
// program (runtime/run-worker.js), which blocks until the user has typed a line (SharedArrayBuffer +
// Atomics.wait), so a program really stops at Scanner.nextLine() and waits.
package org.teavm.classlib.java.lang;

import java.io.IOException;
import org.teavm.classlib.java.io.TInputStream;
import org.teavm.interop.Import;

class TConsoleInputStream extends TInputStream {
    /** The next byte of input, waiting for the user if there is none yet; -1 at end of input. */
    @Import(module = "computrStdin", name = "read")
    private static native int readByte();

    /** How many bytes can be read without waiting. */
    @Import(module = "computrStdin", name = "available")
    private static native int availableBytes();

    @Override
    public int read() throws IOException {
        return readByte();
    }

    @Override
    public int read(byte[] b) throws IOException {
        return read(b, 0, b.length);
    }

    // Like a terminal: waits for at least one byte, then returns what has already been typed.
    @Override
    public int read(byte[] b, int off, int len) throws IOException {
        if (len == 0) {
            return 0;
        }
        int c = readByte();
        if (c < 0) {
            return -1;
        }
        b[off] = (byte) c;
        int n = 1;
        while (n < len && availableBytes() > 0) {
            int d = readByte();
            if (d < 0) {
                break;
            }
            b[off + n++] = (byte) d;
        }
        return n;
    }

    @Override
    public int available() throws IOException {
        return availableBytes();
    }
}
