// compu.tr: MethodHandles.arrayElementVarHandle for OpenJDK code (TeaVM's MethodHandles is empty).
package org.teavm.classlib.java.lang.invoke;

import java.lang.invoke.VarHandle;

final class TMethodHandles__Mixin {
    public static VarHandle arrayElementVarHandle(Class<?> arrayClass) {
        return (VarHandle) (Object) new ArrayHandle(arrayClass);
    }
}
