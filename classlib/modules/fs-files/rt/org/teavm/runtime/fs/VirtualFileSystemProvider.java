// compu.tr: the file system of a program is the terminal's (ComputrFileSystem) when the page gave
// it files, else TeaVM's in-memory one, empty at start.
package org.teavm.runtime.fs;

import org.teavm.runtime.fs.computr.ComputrFileSystem;
import org.teavm.runtime.fs.computr.ComputrFs;
import org.teavm.runtime.fs.memory.InMemoryVirtualFileSystem;

public final class VirtualFileSystemProvider {
    private static VirtualFileSystem instance;

    private VirtualFileSystemProvider() {
    }

    public static VirtualFileSystem getInstance() {
        if (instance == null) {
            instance = create();
        }
        return instance;
    }

    private static VirtualFileSystem create() {
        // two returns, not a ?: (the build rebuilds stack maps without TeaVM's class hierarchy)
        if (ComputrFs.enabled() != 0) {
            return new ComputrFileSystem();
        }
        return new InMemoryVirtualFileSystem();
    }

    public static void setInstance(VirtualFileSystem instance) {
        VirtualFileSystemProvider.instance = instance;
    }
}
