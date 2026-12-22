// compu.tr: java.lang.Thread.State (as in OpenJDK 25) for TeaVM's Thread.
package org.teavm.classlib.java.lang;

public enum TThread$State {
    NEW,
    RUNNABLE,
    BLOCKED,
    WAITING,
    TIMED_WAITING,
    TERMINATED
}
