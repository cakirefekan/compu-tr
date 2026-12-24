// compu.tr: the page's files, through the "computrFs" import of the worker running the program
// (runtime/run-worker.js). A path is given a character at a time into one of two slots (0, and 1 for
// the target of a rename); bytes go through the worker's transfer buffer.
package org.teavm.runtime.fs.computr;

import org.teavm.interop.Import;

public final class ComputrFs {
    static final int NONE = 0, FILE = 1, DIR = 2;

    private ComputrFs() {
    }

    @Import(module = "computrFs", name = "enabled")
    public static native int enabled();

    @Import(module = "computrFs", name = "cwdLength")
    static native int cwdLength();

    @Import(module = "computrFs", name = "cwdChar")
    static native int cwdChar(int i);

    @Import(module = "computrFs", name = "pathBegin")
    static native void pathBegin(int slot);

    @Import(module = "computrFs", name = "pathChar")
    static native void pathChar(int slot, int c);

    // what is at path 0: NONE, FILE or DIR
    @Import(module = "computrFs", name = "kind")
    static native int kind();

    @Import(module = "computrFs", name = "size")
    static native int size();

    @Import(module = "computrFs", name = "mtime")
    static native double mtime();

    @Import(module = "computrFs", name = "setMtime")
    static native int setMtime(double ms);

    // the names in folder 0; then name(i) is in the transfer buffer as characters
    @Import(module = "computrFs", name = "list")
    static native int list();

    @Import(module = "computrFs", name = "nameLength")
    static native int nameLength(int i);

    @Import(module = "computrFs", name = "nameChar")
    static native int nameChar(int i, int j);

    // up to len bytes of file 0 from pos into the transfer buffer: how many
    @Import(module = "computrFs", name = "read")
    static native int read(int pos, int len);

    @Import(module = "computrFs", name = "byteAt")
    static native int byteAt(int i);

    @Import(module = "computrFs", name = "writeBegin")
    static native void writeBegin();

    @Import(module = "computrFs", name = "writeByte")
    static native void writeByte(int b);

    // the bytes given since writeBegin, into file 0 at pos (the file grows as needed)
    @Import(module = "computrFs", name = "writeAt")
    static native int writeAt(int pos);

    @Import(module = "computrFs", name = "resize")
    static native int resize(int size);

    // 1 made, 0 there already, -1 no such folder or not allowed
    @Import(module = "computrFs", name = "createFile")
    static native int createFile();

    @Import(module = "computrFs", name = "createDir")
    static native int createDir();

    @Import(module = "computrFs", name = "remove")
    static native int remove();

    // path 0 becomes path 1
    @Import(module = "computrFs", name = "rename")
    static native int rename();

    // hands the changes so far to the page (a stream was closed or flushed)
    @Import(module = "computrFs", name = "commit")
    static native void commit();

    static void path(int slot, String p) {
        pathBegin(slot);
        for (int i = 0; i < p.length(); i++) {
            pathChar(slot, p.charAt(i));
        }
    }

    static String cwd() {
        int n = cwdLength();
        char[] c = new char[n];
        for (int i = 0; i < n; i++) {
            c[i] = (char) cwdChar(i);
        }
        return new String(c);
    }

    static String[] names() {
        int n = list();
        if (n < 0) {
            return null;
        }
        String[] out = new String[n];
        for (int i = 0; i < n; i++) {
            int len = nameLength(i);
            char[] c = new char[len];
            for (int j = 0; j < len; j++) {
                c[j] = (char) nameChar(i, j);
            }
            out[i] = new String(c);
        }
        return out;
    }
}
