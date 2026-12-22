// compu.tr: the signature of the enum registry; the build replaces this class with the one
// tools/EnumRegistry.java generates for the enums of the ported classes.
package jdk.internal.computr;

public final class EnumRegistry {
    private EnumRegistry() {
    }

    public static Enum<?>[] constants(Class<?> c) {
        return null;
    }

    public static Enum<?>[] constantsOf(Class<?> c) {
        return null;
    }
}
