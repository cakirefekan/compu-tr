// compu.tr: a request body of BodyPublishers: its text, or none.
package org.teavm.classlib.java.net.http;

final class THttpRequest$TextBody implements THttpRequest$BodyPublisher {
    final String text;
    private final long length;

    THttpRequest$TextBody(String text, long length) {
        this.text = text;
        this.length = length;
    }

    @Override
    public long contentLength() {
        return length;
    }
}
