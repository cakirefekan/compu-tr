// compu.tr: java.net.http.HttpResponse.ResponseInfo.
package org.teavm.classlib.java.net.http;

public interface THttpResponse$ResponseInfo {
    int statusCode();

    THttpHeaders headers();

    THttpClient$Version version();
}
