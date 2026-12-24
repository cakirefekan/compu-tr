// compu.tr: reading and writing a file of the terminal's (see ComputrFs), at a position.
package org.teavm.runtime.fs.computr;

import java.io.IOException;
import org.teavm.runtime.fs.VirtualFileAccessor;

public class ComputrAccessor implements VirtualFileAccessor {
    private final String path;
    private int pos;
    private boolean dirty;

    ComputrAccessor(String path, boolean append) {
        this.path = path;
        if (append) {
            ComputrFs.path(0, path);
            pos = Math.max(0, ComputrFs.size());
        }
    }

    @Override
    public int read(byte[] buffer, int offset, int limit) throws IOException {
        ComputrFs.path(0, path);
        int n = ComputrFs.read(pos, limit);
        if (n < 0) {
            throw new IOException("Could not read " + path);
        }
        for (int i = 0; i < n; i++) {
            buffer[offset + i] = (byte) ComputrFs.byteAt(i);
        }
        pos += n;
        return n;
    }

    @Override
    public void write(byte[] buffer, int offset, int limit) throws IOException {
        ComputrFs.writeBegin();
        for (int i = 0; i < limit; i++) {
            ComputrFs.writeByte(buffer[offset + i]);
        }
        ComputrFs.path(0, path);
        if (ComputrFs.writeAt(pos) < 0) {
            throw new IOException("Could not write " + path);
        }
        pos += limit;
        dirty = true;
    }

    @Override
    public int tell() {
        return pos;
    }

    @Override
    public void seek(int target) {
        pos = target;
    }

    @Override
    public void skip(int amount) {
        pos += amount;
    }

    @Override
    public int size() {
        ComputrFs.path(0, path);
        return Math.max(0, ComputrFs.size());
    }

    @Override
    public void resize(int size) throws IOException {
        ComputrFs.path(0, path);
        if (ComputrFs.resize(size) < 0) {
            throw new IOException("Could not resize " + path);
        }
        dirty = true;
    }

    @Override
    public void close() {
        flush();
    }

    @Override
    public void flush() {
        if (dirty) {
            dirty = false;
            ComputrFs.commit();
        }
    }
}
