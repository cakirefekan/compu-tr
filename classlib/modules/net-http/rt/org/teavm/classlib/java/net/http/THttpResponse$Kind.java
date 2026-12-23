// compu.tr: a handler of BodyHandlers: what the body becomes (0 text, 1 bytes, 2 nothing).
package org.teavm.classlib.java.net.http;

final class THttpResponse$Kind<T> implements THttpResponse$BodyHandler<T> {
    static final int TEXT = 0, BYTES = 1, NONE = 2;
    final int kind;

    THttpResponse$Kind(int kind) {
        this.kind = kind;
    }

    @Override
    public THttpResponse$BodySubscriber<T> apply(THttpResponse$ResponseInfo info) {
        throw new UnsupportedOperationException("compu.tr: BodyHandlers are used by HttpClient.send");
    }
}
