// compu.tr: java.net.http.HttpResponse.
package org.teavm.classlib.java.net.http;

import java.net.URI;
import java.util.Optional;

public interface THttpResponse<T> {
    int statusCode();

    THttpRequest request();

    Optional<THttpResponse<T>> previousResponse();

    THttpHeaders headers();

    T body();

    URI uri();

    THttpClient$Version version();
}
