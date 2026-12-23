// compu.tr: java.net.http.HttpRequest, made by its Builder.
package org.teavm.classlib.java.net.http;

import java.net.URI;
import java.util.Optional;
import java.time.Duration;

public class THttpRequest {
    private final URI uri;
    private final String method;
    private final THttpRequest$BodyPublisher body;
    private final Duration timeout;
    private final THttpClient$Version version;
    private final boolean expectContinue;
    private final THttpHeaders headers;

    THttpRequest(THttpRequest$BuilderImpl b) {
        uri = b.uri;
        method = b.method;
        body = b.body;
        timeout = b.timeout;
        version = b.version;
        expectContinue = b.expectContinue;
        headers = THttpHeaders.of(b.headers);
    }

    public static THttpRequest$Builder newBuilder() {
        return new THttpRequest$BuilderImpl();
    }

    public static THttpRequest$Builder newBuilder(URI uri) {
        return new THttpRequest$BuilderImpl().uri(uri);
    }

    public Optional<THttpRequest$BodyPublisher> bodyPublisher() {
        return Optional.ofNullable(body);
    }

    public String method() {
        return method;
    }

    public Optional<Duration> timeout() {
        return Optional.ofNullable(timeout);
    }

    public boolean expectContinue() {
        return expectContinue;
    }

    public URI uri() {
        return uri;
    }

    public Optional<THttpClient$Version> version() {
        return Optional.ofNullable(version);
    }

    public THttpHeaders headers() {
        return headers;
    }

    // the body as text for the page (null: none)
    String bodyText() {
        return body instanceof THttpRequest$TextBody t ? t.text : null;
    }

    @Override
    public String toString() {
        return uri + " " + method;
    }
}
