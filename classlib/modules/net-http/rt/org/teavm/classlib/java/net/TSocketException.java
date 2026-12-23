// compu.tr: java.net.SocketException (OpenJDK 25's API), for ConnectException.
package org.teavm.classlib.java.net;

public class TSocketException extends java.io.IOException {
    public TSocketException() {
    }

    public TSocketException(String message) {
        super(message);
    }

    public TSocketException(String message, Throwable cause) {
        super(message, cause);
    }

    public TSocketException(Throwable cause) {
        super(cause);
    }
}
