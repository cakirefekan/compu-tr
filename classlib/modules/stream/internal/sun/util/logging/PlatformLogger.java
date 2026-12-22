// compu.tr: the part of OpenJDK's sun.util.logging.PlatformLogger that java.util.stream uses
// (Tripwire's warnings, when the org.openjdk.java.util.stream.tripwire property is set): to stderr.
package sun.util.logging;

public final class PlatformLogger {
    private final String name;

    private PlatformLogger(String name) {
        this.name = name;
    }

    public static PlatformLogger getLogger(String name) {
        return new PlatformLogger(name);
    }

    public void warning(String msg, Object... params) {
        String text = msg;
        for (int i = 0; params != null && i < params.length; i++) {
            text = text.replace("{" + i + "}", String.valueOf(params[i]));
        }
        System.err.println("WARNING: " + name + ": " + text);
    }
}
