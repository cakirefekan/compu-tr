// compu.tr: OpenJDK's jdk.internal.ref.CleanerFactory: the library's shared Cleaner.
package jdk.internal.ref;

import java.lang.ref.Cleaner;

public final class CleanerFactory {
    private CleanerFactory() {
    }

    private static Cleaner cleaner;

    public static Cleaner cleaner() {
        if (cleaner == null) {
            cleaner = Cleaner.create();
        }
        return cleaner;
    }
}
