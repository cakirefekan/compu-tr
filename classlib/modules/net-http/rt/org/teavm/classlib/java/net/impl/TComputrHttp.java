// compu.tr: the page's side of a Java program's HTTP request, shared by HttpURLConnection and
// URL.openStream (TXHRURLConnection). The same "computrHttp" import as java.net.http.HttpClient
// (runtime/run-worker.js waits until the page, app/ai/http.js, has the answer). The request:
// method, URL, timeout and connect timeout in ms (-1 none), "name: value" header lines, an empty
// line, the body. The answer: a status (negative: a failure, the text its message) and the text:
// header lines, an empty line, the body.
package org.teavm.classlib.java.net.impl;

import org.teavm.interop.Import;

final class TComputrHttp {
    static final int REFUSED = -1, TIMEOUT = -2, FAILED = -3, CONNECT_TIMEOUT = -4;

    private TComputrHttp() {
    }

    @Import(module = "computrHttp", name = "begin")
    private static native void begin();

    @Import(module = "computrHttp", name = "put")
    private static native void put(int c);

    @Import(module = "computrHttp", name = "send")
    private static native int sendRequest();

    @Import(module = "computrHttp", name = "length")
    private static native int answerLength();

    @Import(module = "computrHttp", name = "charAt")
    private static native int answerChar(int i);

    // sends the request; the answer's text is then answer()
    static int call(String request) {
        begin();
        for (int i = 0; i < request.length(); i++) {
            put(request.charAt(i));
        }
        return sendRequest();
    }

    static String answer() {
        int n = answerLength();
        char[] chars = new char[n];
        for (int i = 0; i < n; i++) {
            chars[i] = (char) answerChar(i);
        }
        return new String(chars);
    }
}
