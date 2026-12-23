// compu.tr: java.net.http.HttpClient.Builder (the settings compu.tr's HttpClient uses).
package org.teavm.classlib.java.net.http;

import java.time.Duration;

public interface THttpClient$Builder {
    THttpClient$Builder connectTimeout(Duration duration);

    THttpClient$Builder version(THttpClient$Version version);

    THttpClient$Builder followRedirects(THttpClient$Redirect policy);

    THttpClient$Builder priority(int priority);

    THttpClient build();
}
