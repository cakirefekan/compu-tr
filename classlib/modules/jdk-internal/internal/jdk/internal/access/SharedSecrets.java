// compu.tr: the part of OpenJDK's jdk.internal.access.SharedSecrets that ported OpenJDK code uses.
// In the JDK it hands one package's internals to another; here the JVM-side ones (JavaLangAccess)
// come from compu.tr, and the library-side ones (set by ForkJoinPool, ThreadLocalRandom) are kept
// as in the JDK.
package jdk.internal.access;

public final class SharedSecrets {
    private SharedSecrets() {
    }

    private static final JavaLangAccess LANG = new LangAccess();
    private static JavaUtilConcurrentFJPAccess fjpAccess;
    private static JavaUtilConcurrentTLRAccess tlrAccess;

    public static JavaLangAccess getJavaLangAccess() {
        return LANG;
    }

    public static void setJavaUtilConcurrentFJPAccess(JavaUtilConcurrentFJPAccess access) {
        fjpAccess = access;
    }

    public static JavaUtilConcurrentFJPAccess getJavaUtilConcurrentFJPAccess() {
        return fjpAccess;
    }

    public static void setJavaUtilConcurrentTLRAccess(JavaUtilConcurrentTLRAccess access) {
        tlrAccess = access;
    }

    public static JavaUtilConcurrentTLRAccess getJavaUtilConcurrentTLRAccess() {
        return tlrAccess;
    }

    private static final JavaUtilCollectionAccess COLLECTIONS = new CollectionAccess();

    public static JavaUtilCollectionAccess getJavaUtilCollectionAccess() {
        return COLLECTIONS;
    }

    public static JavaObjectInputStreamAccess getJavaObjectInputStreamAccess() {
        throw new UnsupportedOperationException("compu.tr: object deserialization is not supported");
    }
}
