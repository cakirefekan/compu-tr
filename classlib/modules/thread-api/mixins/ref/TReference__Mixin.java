// compu.tr: Reference.reachabilityFence (Java 9): keeps an object reachable up to this point. TeaVM's
// collector does not reclaim objects a method still holds, so there is nothing to do.
package org.teavm.classlib.java.lang.ref;

final class TReference__Mixin {
    public static void reachabilityFence(Object ref) {
    }
}
