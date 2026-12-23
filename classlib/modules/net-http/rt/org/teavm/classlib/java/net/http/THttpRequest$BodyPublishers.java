// compu.tr: java.net.http.HttpRequest.BodyPublishers: text bodies (JSON, forms) and no body.
package org.teavm.classlib.java.net.http;

import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.Objects;

public final class THttpRequest$BodyPublishers {
    private THttpRequest$BodyPublishers() {
    }

    public static THttpRequest$BodyPublisher ofString(String s) {
        return ofString(s, StandardCharsets.UTF_8);
    }

    public static THttpRequest$BodyPublisher ofString(String s, Charset charset) {
        Objects.requireNonNull(s);
        Objects.requireNonNull(charset);
        return new THttpRequest$TextBody(s, s.getBytes(charset).length);
    }

    public static THttpRequest$BodyPublisher ofByteArray(byte[] buf) {
        return new THttpRequest$TextBody(new String(buf, StandardCharsets.UTF_8), buf.length);
    }

    public static THttpRequest$BodyPublisher noBody() {
        return new THttpRequest$TextBody(null, 0);
    }
}
