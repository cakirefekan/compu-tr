// compu.tr: ClassLoader.loadClass: TeaVM compiles every class ahead of time, so loading is looking
// up a class that was compiled in.
package org.teavm.classlib.java.lang;

final class TClassLoader__Mixin {
    public Class<?> loadClass(String name) throws ClassNotFoundException {
        return Class.forName(name);
    }
}
