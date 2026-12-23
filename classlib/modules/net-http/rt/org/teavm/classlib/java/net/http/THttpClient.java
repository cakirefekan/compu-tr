// compu.tr: java.net.http.HttpClient for the browser. A request goes to the page through the
// "computrHttp" import of the worker running the program (runtime/run-worker.js), which waits
// (SharedArrayBuffer + Atomics.wait) until the page has the answer, so send() blocks as on a JVM.
// The page (app/ai/http.js) answers http://localhost:11434 with compu.tr AI, a small Ollama API on
// the language models running in the browser (computrai); other addresses are fetched by the
// browser (they must allow it: CORS).
// What goes to the page: method, URL, timeout and connect timeout (ms, -1 none), "name: value"
// header lines, an empty line, the body. What comes back: the status code (a negative one is a
// failure, the text then its message) and the text: header lines, an empty line, the body.
package org.teavm.classlib.java.net.http;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.teavm.classlib.java.net.TConnectException;
import java.time.Duration;
import org.teavm.interop.Import;

public class THttpClient implements AutoCloseable {
    static final int REFUSED = -1, TIMEOUT = -2, FAILED = -3, CONNECT_TIMEOUT = -4;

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

    private final Duration connectTimeout;
    private final THttpClient$Version version;
    private final THttpClient$Redirect redirect;
    private boolean closed;

    protected THttpClient() {
        this(new THttpClient$BuilderImpl());
    }

    THttpClient(THttpClient$BuilderImpl b) {
        connectTimeout = b.connectTimeout;
        version = b.version;
        redirect = b.redirect;
    }

    public static THttpClient newHttpClient() {
        return new THttpClient$BuilderImpl().build();
    }

    public static THttpClient$Builder newBuilder() {
        return new THttpClient$BuilderImpl();
    }

    public Optional<Duration> connectTimeout() {
        return Optional.ofNullable(connectTimeout);
    }

    public THttpClient$Redirect followRedirects() {
        return redirect;
    }

    public THttpClient$Version version() {
        return version;
    }

    public <T> THttpResponse<T> send(THttpRequest request, THttpResponse$BodyHandler<T> handler) throws IOException, InterruptedException {
        if (request == null || handler == null) {
            throw new NullPointerException();
        }
        if (!(handler instanceof THttpResponse$Kind)) {
            throw new UnsupportedOperationException("compu.tr: HttpClient takes BodyHandlers.ofString(), ofByteArray() or discarding()");
        }
        if (closed) {
            throw new IOException("closed");
        }
        URI uri = request.uri();
        StringBuilder b = new StringBuilder();
        b.append(request.method()).append('\n').append(uri.toString()).append('\n');
        b.append(request.timeout().isPresent() ? request.timeout().get().toMillis() : -1).append('\n');
        b.append(connectTimeout != null ? connectTimeout.toMillis() : -1).append('\n');
        for (Map.Entry<String, List<String>> e : request.headers().map().entrySet()) {
            for (String v : e.getValue()) {
                b.append(e.getKey()).append(": ").append(v).append('\n');
            }
        }
        b.append('\n');
        String body = request.bodyText();
        if (body != null) {
            b.append(body);
        }
        begin();
        for (int i = 0; i < b.length(); i++) {
            put(b.charAt(i));
        }
        int status = sendRequest();
        int n = answerLength();
        char[] chars = new char[n];
        for (int i = 0; i < n; i++) {
            chars[i] = (char) answerChar(i);
        }
        String text = new String(chars);
        if (status < 0) {
            switch (status) {
                case REFUSED:
                    throw new TConnectException(text);
                case TIMEOUT:
                    throw new THttpTimeoutException(text);
                case CONNECT_TIMEOUT:
                    throw new THttpConnectTimeoutException(text);
                default:
                    throw new IOException(text);
            }
        }
        // header lines, an empty line, the body
        Map<String, List<String>> headers = new LinkedHashMap<>();
        int pos = 0;
        while (pos < text.length()) {
            int end = text.indexOf('\n', pos);
            if (end < 0) {
                end = text.length();
            }
            if (end == pos) {
                pos++;
                break;
            }
            String line = text.substring(pos, end);
            int colon = line.indexOf(':');
            if (colon > 0) {
                headers.computeIfAbsent(line.substring(0, colon).trim(), k -> new ArrayList<>()).add(line.substring(colon + 1).trim());
            }
            pos = end + 1;
        }
        String content = pos <= text.length() ? text.substring(Math.min(pos, text.length())) : "";
        Object value;
        switch (((THttpResponse$Kind<?>) handler).kind) {
            case THttpResponse$Kind.BYTES:
                value = content.getBytes(StandardCharsets.UTF_8);
                break;
            case THttpResponse$Kind.NONE:
                value = null;
                break;
            default:
                value = content;
        }
        @SuppressWarnings("unchecked")
        T result = (T) value;
        return new THttpResponse$Impl<>(status, result, THttpHeaders.of(headers), request, THttpClient$Version.HTTP_1_1);
    }

    public void shutdown() {
        closed = true;
    }

    public void shutdownNow() {
        closed = true;
    }

    public boolean isTerminated() {
        return closed;
    }

    @Override
    public void close() {
        closed = true;
    }
}
