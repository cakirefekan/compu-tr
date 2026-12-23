// compu.tr: java.net.http.HttpRequest.Builder.
package org.teavm.classlib.java.net.http;

import java.net.URI;
import java.time.Duration;

public interface THttpRequest$Builder {
    THttpRequest$Builder uri(URI uri);

    THttpRequest$Builder expectContinue(boolean enable);

    THttpRequest$Builder version(THttpClient$Version version);

    THttpRequest$Builder header(String name, String value);

    THttpRequest$Builder headers(String... headers);

    THttpRequest$Builder timeout(Duration duration);

    THttpRequest$Builder setHeader(String name, String value);

    THttpRequest$Builder GET();

    THttpRequest$Builder POST(THttpRequest$BodyPublisher bodyPublisher);

    THttpRequest$Builder PUT(THttpRequest$BodyPublisher bodyPublisher);

    THttpRequest$Builder DELETE();

    THttpRequest$Builder HEAD();

    THttpRequest$Builder method(String method, THttpRequest$BodyPublisher bodyPublisher);

    THttpRequest build();

    THttpRequest$Builder copy();
}
