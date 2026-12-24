// compu.tr: a path of the terminal's files (see ComputrFs); it may name nothing yet.
package org.teavm.runtime.fs.computr;

import java.io.IOException;
import org.teavm.runtime.fs.VirtualFile;
import org.teavm.runtime.fs.VirtualFileAccessor;

public class ComputrFile implements VirtualFile {
    final String path;

    ComputrFile(String path) {
        this.path = path;
    }

    private int kind() {
        ComputrFs.path(0, path);
        return ComputrFs.kind();
    }

    private String child(String name) {
        return path.equals("/") ? "/" + name : path + "/" + name;
    }

    @Override
    public String getName() {
        return path.substring(path.lastIndexOf('/') + 1);
    }

    @Override
    public boolean isDirectory() {
        return kind() == ComputrFs.DIR;
    }

    @Override
    public boolean isFile() {
        return kind() == ComputrFs.FILE;
    }

    @Override
    public String[] listFiles() {
        ComputrFs.path(0, path);
        return ComputrFs.names();
    }

    @Override
    public VirtualFileAccessor createAccessor(boolean readable, boolean writable, boolean append) {
        if (kind() != ComputrFs.FILE) {
            return null;
        }
        if (writable && !append) {
            ComputrFs.path(0, path);
            if (ComputrFs.resize(0) < 0) {
                return null;
            }
        }
        return new ComputrAccessor(path, append);
    }

    @Override
    public boolean createFile(String fileName) throws IOException {
        ComputrFs.path(0, child(fileName));
        int r = ComputrFs.createFile();
        if (r < 0) {
            throw new IOException("Could not create file " + child(fileName));
        }
        return r > 0;
    }

    @Override
    public boolean createDirectory(String fileName) {
        ComputrFs.path(0, child(fileName));
        return ComputrFs.createDir() > 0;
    }

    @Override
    public boolean delete() {
        ComputrFs.path(0, path);
        return ComputrFs.remove() > 0;
    }

    @Override
    public boolean adopt(VirtualFile file, String fileName) {
        if (!(file instanceof ComputrFile)) {
            return false;
        }
        ComputrFs.path(0, ((ComputrFile) file).path);
        ComputrFs.path(1, child(fileName));
        return ComputrFs.rename() > 0;
    }

    @Override
    public boolean canRead() {
        return kind() != ComputrFs.NONE;
    }

    @Override
    public boolean canWrite() {
        return kind() != ComputrFs.NONE;
    }

    @Override
    public long lastModified() {
        ComputrFs.path(0, path);
        return (long) ComputrFs.mtime();
    }

    @Override
    public boolean setLastModified(long lastModified) {
        ComputrFs.path(0, path);
        return ComputrFs.setMtime(lastModified) > 0;
    }

    @Override
    public boolean setReadOnly(boolean readOnly) {
        return kind() != ComputrFs.NONE;
    }

    @Override
    public int length() {
        ComputrFs.path(0, path);
        return Math.max(0, ComputrFs.size());
    }
}
