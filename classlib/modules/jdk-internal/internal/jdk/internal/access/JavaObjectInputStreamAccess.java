// compu.tr: the signature of OpenJDK's jdk.internal.access.JavaObjectInputStreamAccess (used by
// readObject methods, which cannot run here: there is no object deserialization).
package jdk.internal.access;

public interface JavaObjectInputStreamAccess {
    void checkArray(java.io.ObjectInputStream ois, Class<?> arrayType, int arrayLength) throws java.io.InvalidClassException;
}
