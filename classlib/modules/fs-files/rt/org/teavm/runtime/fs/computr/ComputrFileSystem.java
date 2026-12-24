// compu.tr: the terminal's files as a program's file system (see ComputrFs).
package org.teavm.runtime.fs.computr;

import org.teavm.runtime.fs.VirtualFile;
import org.teavm.runtime.fs.VirtualFileSystem;

public class ComputrFileSystem implements VirtualFileSystem {
    private final String userDir;

    public ComputrFileSystem() {
        String c = ComputrFs.cwd();
        userDir = c.isEmpty() ? "/" : c;
    }

    @Override
    public String getUserDir() {
        return userDir;
    }

    @Override
    public VirtualFile getFile(String path) {
        return new ComputrFile(canonicalize(path));
    }

    @Override
    public boolean isWindows() {
        return false;
    }

    // an absolute path without ".", ".." or empty parts ("/" for the root)
    @Override
    public String canonicalize(String path) {
        if (!path.startsWith("/")) {
            path = userDir + "/" + path;
        }
        String[] parts = path.split("/");
        String[] stack = new String[parts.length];
        int n = 0;
        for (String p : parts) {
            if (p.isEmpty() || p.equals(".")) {
                continue;
            }
            if (p.equals("..")) {
                if (n > 0) {
                    n--;
                }
                continue;
            }
            stack[n++] = p;
        }
        if (n == 0) {
            return "/";
        }
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < n; i++) {
            b.append('/').append(stack[i]);
        }
        return b.toString();
    }

    @Override
    public String[] getRoots() {
        return new String[] { "/" };
    }
}
