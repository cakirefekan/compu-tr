// compu.tr: the builder HttpClient.newBuilder() returns.
package org.teavm.classlib.java.net.http;

import java.util.Objects;
import java.time.Duration;

class THttpClient$BuilderImpl implements THttpClient$Builder {
    Duration connectTimeout;
    THttpClient$Version version = THttpClient$Version.HTTP_2;
    THttpClient$Redirect redirect = THttpClient$Redirect.NEVER;

    @Override
    public THttpClient$Builder connectTimeout(Duration duration) {
        Objects.requireNonNull(duration);
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException("Invalid duration: " + duration);
        }
        connectTimeout = duration;
        return this;
    }

    @Override
    public THttpClient$Builder version(THttpClient$Version v) {
        version = Objects.requireNonNull(v);
        return this;
    }

    @Override
    public THttpClient$Builder followRedirects(THttpClient$Redirect policy) {
        redirect = Objects.requireNonNull(policy);
        return this;
    }

    @Override
    public THttpClient$Builder priority(int priority) {
        if (priority < 1 || priority > 256) {
            throw new IllegalArgumentException("priority must be between 1 and 256");
        }
        return this;
    }

    @Override
    public THttpClient build() {
        return new THttpClient(this);
    }
}
