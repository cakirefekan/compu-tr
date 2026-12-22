// compu.tr: signatures javac sees for java.util.Locale (the compile library holds no code that runs).
package java.util;

final class Locale__ApiMixin {
    public static Locale getDefault(Locale.Category category) {
        throw new UnsupportedOperationException();
    }

    public static synchronized void setDefault(Locale.Category category, Locale newLocale) {
        throw new UnsupportedOperationException();
    }
}
