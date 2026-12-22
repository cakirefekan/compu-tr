// compu.tr: what OpenJDK code asks of MethodHandles.Lookup: its class and VarHandles on fields.
// TeaVM has no caller-sensitive MethodHandles.lookup(); tools/MemoryAccess.java turns that call
// into computrOf(TheCallingClass.class). Fields are found in the field table generated at build time.
package org.teavm.classlib.java.lang.invoke;

import java.lang.invoke.MethodHandles;
import java.lang.invoke.VarHandle;
import org.teavm.classlib.jdk.internal.computr.FieldTable;

final class TMethodHandles$Lookup__Mixin {
    public Class<?> computrLookupClass;

    public static MethodHandles.Lookup computrOf(Class<?> c) {
        Object lookup = new TMethodHandles.Lookup();
        ((TMethodHandles$Lookup__Mixin) lookup).computrLookupClass = c;
        return (MethodHandles.Lookup) lookup;
    }

    public Class<?> lookupClass() {
        return computrLookupClass;
    }

    public VarHandle findVarHandle(Class<?> recv, String name, Class<?> type) throws NoSuchFieldException, IllegalAccessException {
        int id = FieldTable.id(recv, name);
        if (id < 0 || FieldTable.isStatic(id)) {
            throw new NoSuchFieldException(name);
        }
        return (VarHandle) (Object) new FieldHandle(id);
    }

    public VarHandle findStaticVarHandle(Class<?> decl, String name, Class<?> type) throws NoSuchFieldException, IllegalAccessException {
        int id = FieldTable.id(decl, name);
        if (id < 0 || !FieldTable.isStatic(id)) {
            throw new NoSuchFieldException(name);
        }
        return (VarHandle) (Object) new FieldHandle(id);
    }
}
