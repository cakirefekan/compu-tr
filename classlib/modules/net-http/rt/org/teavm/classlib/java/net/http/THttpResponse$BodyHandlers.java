// compu.tr: java.net.http.HttpResponse.BodyHandlers: the body as text, as bytes, or not at all.
package org.teavm.classlib.java.net.http;

import java.nio.charset.Charset;
import java.util.Objects;

public final class THttpResponse$BodyHandlers {
    private THttpResponse$BodyHandlers() {
    }

    public static THttpResponse$BodyHandler<String> ofString() {
        return new THttpResponse$Kind<>(THttpResponse$Kind.TEXT);
    }

    public static THttpResponse$BodyHandler<String> ofString(Charset charset) {
        Objects.requireNonNull(charset);
        return new THttpResponse$Kind<>(THttpResponse$Kind.TEXT);
    }

    public static THttpResponse$BodyHandler<byte[]> ofByteArray() {
        return new THttpResponse$Kind<>(THttpResponse$Kind.BYTES);
    }

    public static THttpResponse$BodyHandler<Void> discarding() {
        return new THttpResponse$Kind<>(THttpResponse$Kind.NONE);
    }
}
