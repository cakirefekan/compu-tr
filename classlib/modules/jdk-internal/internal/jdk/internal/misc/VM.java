// compu.tr: the part of OpenJDK's jdk.internal.misc.VM that ported OpenJDK code uses.
package jdk.internal.misc;

public final class VM {
    private VM() {
    }

    public static String getSavedProperty(String key) {
        return System.getProperty(key);
    }

    public static boolean isBooted() {
        return true;
    }
}
