// compu.tr: a VarHandle on a field, by its number in the field table generated at build time
// (tools/MemoryAccess.java).
package org.teavm.classlib.java.lang.invoke;

import org.teavm.classlib.jdk.internal.computr.FieldTable;

public final class FieldHandle extends TVarHandle {
    private final int id;

    public FieldHandle(int id) {
        this.id = id;
    }

    @Override
    public int getInt(Object c, int i) {
        return FieldTable.getInt(id, c);
    }

    @Override
    public void setInt(Object c, int i, int v) {
        FieldTable.setInt(id, c, v);
    }

    @Override
    public long getLong(Object c, int i) {
        return FieldTable.getLong(id, c);
    }

    @Override
    public void setLong(Object c, int i, long v) {
        FieldTable.setLong(id, c, v);
    }

    @Override
    public Object getRef(Object c, int i) {
        return FieldTable.getRef(id, c);
    }

    @Override
    public void setRef(Object c, int i, Object v) {
        FieldTable.setRef(id, c, v);
    }
}
