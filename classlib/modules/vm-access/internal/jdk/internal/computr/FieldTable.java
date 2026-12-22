// compu.tr: the signatures of the field table. The build replaces this class with the one
// tools/MemoryAccess.java generates for the fields the library's VarHandles and Unsafe offsets name.
package jdk.internal.computr;

public final class FieldTable {
    private FieldTable() {
    }

    public static int id(Class<?> c, String name) {
        return -1;
    }

    public static boolean isStatic(int id) {
        throw new IllegalStateException();
    }

    public static int getInt(int id, Object o) {
        throw new IllegalStateException();
    }

    public static void setInt(int id, Object o, int v) {
        throw new IllegalStateException();
    }

    public static long getLong(int id, Object o) {
        throw new IllegalStateException();
    }

    public static void setLong(int id, Object o, long v) {
        throw new IllegalStateException();
    }

    public static Object getRef(int id, Object o) {
        throw new IllegalStateException();
    }

    public static void setRef(int id, Object o, Object v) {
        throw new IllegalStateException();
    }
}
