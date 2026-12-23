// compu.tr: the response HttpClient.send returns.
package org.teavm.classlib.java.net.http;

import java.net.URI;
import java.util.Optional;

final class THttpResponse$Impl<T> implements THttpResponse<T> {
    private final int status;
    private final T body;
    private final THttpHeaders headers;
    private final THttpRequest request;
    private final THttpClient$Version version;

    THttpResponse$Impl(int status, T body, THttpHeaders headers, THttpRequest request, THttpClient$Version version) {
        this.status = status;
        this.body = body;
        this.headers = headers;
        this.request = request;
        this.version = version;
    }

    @Override
    public int statusCode() {
        return status;
    }

    @Override
    public THttpRequest request() {
        return request;
    }

    @Override
    public Optional<THttpResponse<T>> previousResponse() {
        return Optional.empty();
    }

    @Override
    public THttpHeaders headers() {
        return headers;
    }

    @Override
    public T body() {
        return body;
    }

    @Override
    public URI uri() {
        return request.uri();
    }

    @Override
    public THttpClient$Version version() {
        return version;
    }

    @Override
    public String toString() {
        return "(" + request.method() + " " + request.uri() + ") " + status;
    }
}
