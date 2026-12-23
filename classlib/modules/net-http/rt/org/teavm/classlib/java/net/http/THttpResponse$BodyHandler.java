// compu.tr: java.net.http.HttpResponse.BodyHandler. compu.tr's HttpClient takes the handlers of
// BodyHandlers (text, bytes, nothing); a handler of one's own is not supported.
package org.teavm.classlib.java.net.http;

public interface THttpResponse$BodyHandler<T> {
    THttpResponse$BodySubscriber<T> apply(THttpResponse$ResponseInfo responseInfo);
}
