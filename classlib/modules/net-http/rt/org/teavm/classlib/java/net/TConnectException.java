// compu.tr: java.net.ConnectException (OpenJDK 25's API): HttpClient throws it when nothing answers
// at the address (on a JVM: "Connection refused").
package org.teavm.classlib.java.net;

public class TConnectException extends TSocketException {
    public TConnectException() {
    }

    public TConnectException(String message) {
        super(message);
    }
}
