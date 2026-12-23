// compu.tr: the builder HttpRequest.newBuilder() returns; checks as the JDK's does.
package org.teavm.classlib.java.net.http;

import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.time.Duration;

class THttpRequest$BuilderImpl implements THttpRequest$Builder {
    URI uri;
    String method = "GET";
    THttpRequest$BodyPublisher body;
    Duration timeout;
    THttpClient$Version version;
    boolean expectContinue;
    final Map<String, List<String>> headers = new LinkedHashMap<>();

    static void checkUri(URI uri) {
        Objects.requireNonNull(uri, "uri must be non-null");
        String scheme = uri.getScheme();
        if (scheme == null) {
            throw new IllegalArgumentException("URI with undefined scheme");
        }
        scheme = scheme.toLowerCase(java.util.Locale.ROOT);
        if (!scheme.equals("http") && !scheme.equals("https")) {
            throw new IllegalArgumentException("invalid URI scheme " + scheme);
        }
        if (uri.getHost() == null) {
            throw new IllegalArgumentException("unsupported URI " + uri);
        }
    }

    private static void checkHeader(String name, String value) {
        Objects.requireNonNull(name);
        Objects.requireNonNull(value);
        if (name.isEmpty()) {
            throw new IllegalArgumentException("empty header name");
        }
        for (int i = 0; i < name.length(); i++) {
            char c = name.charAt(i);
            if (c <= ' ' || c >= 127 || "()<>@,;:\\\"/[]?={}".indexOf(c) >= 0) {
                throw new IllegalArgumentException("invalid header name: \"" + name + "\"");
            }
        }
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c == '\r' || c == '\n' || c == 0) {
                throw new IllegalArgumentException("invalid header value for header \"" + name + "\"");
            }
        }
        String n = name.toLowerCase(java.util.Locale.ROOT);
        if (n.equals("connection") || n.equals("content-length") || n.equals("expect") || n.equals("host") || n.equals("upgrade")) {
            throw new IllegalArgumentException("restricted header name: \"" + name + "\"");
        }
    }

    @Override
    public THttpRequest$Builder uri(URI u) {
        checkUri(u);
        uri = u;
        return this;
    }

    @Override
    public THttpRequest$Builder expectContinue(boolean enable) {
        expectContinue = enable;
        return this;
    }

    @Override
    public THttpRequest$Builder version(THttpClient$Version v) {
        version = Objects.requireNonNull(v);
        return this;
    }

    @Override
    public THttpRequest$Builder header(String name, String value) {
        checkHeader(name, value);
        headers.computeIfAbsent(name, k -> new ArrayList<>()).add(value);
        return this;
    }

    @Override
    public THttpRequest$Builder headers(String... nv) {
        if (nv.length == 0 || nv.length % 2 != 0) {
            throw new IllegalArgumentException("wrong number, " + nv.length + ", of parameters");
        }
        for (int i = 0; i < nv.length; i += 2) {
            header(nv[i], nv[i + 1]);
        }
        return this;
    }

    @Override
    public THttpRequest$Builder timeout(Duration duration) {
        Objects.requireNonNull(duration);
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException("Invalid duration: " + duration);
        }
        timeout = duration;
        return this;
    }

    @Override
    public THttpRequest$Builder setHeader(String name, String value) {
        checkHeader(name, value);
        List<String> v = new ArrayList<>();
        v.add(value);
        headers.put(name, v);
        return this;
    }

    @Override
    public THttpRequest$Builder GET() {
        return method("GET", THttpRequest$BodyPublishers.noBody());
    }

    @Override
    public THttpRequest$Builder POST(THttpRequest$BodyPublisher b) {
        return method("POST", b);
    }

    @Override
    public THttpRequest$Builder PUT(THttpRequest$BodyPublisher b) {
        return method("PUT", b);
    }

    @Override
    public THttpRequest$Builder DELETE() {
        return method("DELETE", THttpRequest$BodyPublishers.noBody());
    }

    @Override
    public THttpRequest$Builder HEAD() {
        return method("HEAD", THttpRequest$BodyPublishers.noBody());
    }

    @Override
    public THttpRequest$Builder method(String m, THttpRequest$BodyPublisher b) {
        Objects.requireNonNull(m);
        Objects.requireNonNull(b);
        if (m.isEmpty()) {
            throw new IllegalArgumentException("illegal method <empty string>");
        }
        if (m.equals("CONNECT")) {
            throw new IllegalArgumentException("method CONNECT is not supported");
        }
        method = m;
        body = b;
        return this;
    }

    @Override
    public THttpRequest build() {
        if (uri == null) {
            throw new IllegalStateException("uri is null");
        }
        return new THttpRequest(this);
    }

    @Override
    public THttpRequest$Builder copy() {
        THttpRequest$BuilderImpl b = new THttpRequest$BuilderImpl();
        b.uri = uri;
        b.method = method;
        b.body = body;
        b.timeout = timeout;
        b.version = version;
        b.expectContinue = expectContinue;
        for (Map.Entry<String, List<String>> e : headers.entrySet()) {
            b.headers.put(e.getKey(), new ArrayList<>(e.getValue()));
        }
        return b;
    }
}
