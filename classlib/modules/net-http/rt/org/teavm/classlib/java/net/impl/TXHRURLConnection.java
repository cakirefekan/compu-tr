// compu.tr: HttpURLConnection, and so URL.openStream() / URL.openConnection() for http and https,
// on the page's HTTP bridge (TComputrHttp) instead of TeaVM's XMLHttpRequest, which does not exist
// in a WebAssembly worker. The request is made once, when the program first asks for the answer
// (getInputStream, getResponseCode, a header...), and waits like on a JVM. As in the JDK: an answer
// of 400 or more makes getInputStream throw (FileNotFoundException for 404 and 410) and its body is
// getErrorStream(); writing a body (setDoOutput(true)) turns a GET into a POST.
// The page answers /onizle/<folder>/<path> from the projects (app/serve.js), localhost:11434 with
// compu.tr AI, and fetches the rest (the server must allow it: CORS).
package org.teavm.classlib.java.net.impl;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ProtocolException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.teavm.classlib.java.net.TConnectException;
import org.teavm.classlib.java.net.THttpURLConnection;
import org.teavm.classlib.java.net.TURL;

public class TXHRURLConnection extends THttpURLConnection {
    private ByteArrayOutputStream outputStream;
    private byte[] body;
    private final List<String> keys = new ArrayList<>();
    private final List<String> values = new ArrayList<>();
    private Map<String, List<String>> headerFields;
    private boolean performed;

    public TXHRURLConnection(TURL url) {
        super(url);
    }

    @Override
    public void disconnect() {
    }

    @Override
    public void connect() throws IOException {
        connected = true;
    }

    private void perform() throws IOException {
        if (performed) {
            return;
        }
        performed = true;
        String m = getRequestMethod();
        if (outputStream != null && "GET".equals(m)) {
            m = "POST";
            method = m;
        }
        StringBuilder b = new StringBuilder();
        b.append(m).append('\n').append(url.toString()).append('\n');
        b.append(getReadTimeout() > 0 ? getReadTimeout() : -1).append('\n');
        b.append(getConnectTimeout() > 0 ? getConnectTimeout() : -1).append('\n');
        for (Map.Entry<String, List<String>> e : getRequestProperties().entrySet()) {
            for (String v : e.getValue()) {
                b.append(e.getKey()).append(": ").append(v).append('\n');
            }
        }
        b.append('\n');
        if (outputStream != null) {
            b.append(new String(outputStream.toByteArray(), StandardCharsets.UTF_8));
        }
        connected = true;
        int status = TComputrHttp.call(b.toString());
        String text = TComputrHttp.answer();
        if (status < 0) {
            if (status == TComputrHttp.REFUSED) {
                throw new TConnectException(text);
            }
            throw new IOException(status == TComputrHttp.TIMEOUT || status == TComputrHttp.CONNECT_TIMEOUT ? "Read timed out: " + text : text);
        }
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
                keys.add(line.substring(0, colon).trim());
                values.add(line.substring(colon + 1).trim());
            }
            pos = end + 1;
        }
        body = text.substring(Math.min(pos, text.length())).getBytes(StandardCharsets.UTF_8);
        responseCode = status;
        responseMessage = reason(status);
    }

    private static String reason(int code) {
        switch (code) {
            case 200: return "OK";
            case 201: return "Created";
            case 204: return "No Content";
            case 301: return "Moved Permanently";
            case 302: return "Found";
            case 304: return "Not Modified";
            case 400: return "Bad Request";
            case 401: return "Unauthorized";
            case 403: return "Forbidden";
            case 404: return "Not Found";
            case 405: return "Method Not Allowed";
            case 409: return "Conflict";
            case 429: return "Too Many Requests";
            case 500: return "Internal Server Error";
            case 502: return "Bad Gateway";
            case 503: return "Service Unavailable";
            default: return "";
        }
    }

    private String statusLine() {
        return "HTTP/1.1 " + responseCode + (responseMessage.isEmpty() ? "" : " " + responseMessage);
    }

    @Override
    public InputStream getInputStream() throws IOException {
        if (!doInput) {
            throw new ProtocolException("Cannot read from URLConnection if doInput=false (call setDoInput(true))");
        }
        perform();
        if (responseCode >= 400) {
            if (responseCode == 404 || responseCode == 410) {
                throw new FileNotFoundException(url.toString());
            }
            throw new IOException("Server returned HTTP response code: " + responseCode + " for URL: " + url);
        }
        return new ByteArrayInputStream(body);
    }

    @Override
    public InputStream getErrorStream() {
        return performed && responseCode >= 400 && body != null ? new ByteArrayInputStream(body) : null;
    }

    @Override
    public OutputStream getOutputStream() throws IOException {
        if (!doOutput) {
            throw new ProtocolException("cannot write to a URLConnection if doOutput=false - call setDoOutput(true)");
        }
        if (performed) {
            throw new ProtocolException("Cannot write output after reading input.");
        }
        if (outputStream == null) {
            outputStream = new ByteArrayOutputStream();
        }
        return outputStream;
    }

    @Override
    public int getResponseCode() throws IOException {
        perform();
        return responseCode;
    }

    @Override
    public String getResponseMessage() throws IOException {
        perform();
        return responseMessage;
    }

    private boolean tryPerform() {
        try {
            perform();
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    @Override
    public String getHeaderField(String name) {
        if (!tryPerform()) {
            return null;
        }
        if (name == null) {
            return statusLine();
        }
        String found = null;
        for (int i = 0; i < keys.size(); i++) {
            if (keys.get(i).equalsIgnoreCase(name)) {
                found = values.get(i);
            }
        }
        return found;
    }

    @Override
    public String getHeaderFieldKey(int n) {
        if (!tryPerform() || n <= 0 || n > keys.size()) {
            return null;
        }
        return keys.get(n - 1);
    }

    @Override
    public String getHeaderField(int n) {
        if (!tryPerform() || n < 0 || n > keys.size()) {
            return null;
        }
        return n == 0 ? statusLine() : values.get(n - 1);
    }

    @Override
    public Map<String, List<String>> getHeaderFields() {
        if (!tryPerform()) {
            return Collections.emptyMap();
        }
        if (headerFields == null) {
            Map<String, List<String>> map = new LinkedHashMap<>();
            map.put(null, Collections.singletonList(statusLine()));
            for (int i = 0; i < keys.size(); i++) {
                map.computeIfAbsent(keys.get(i), k -> new ArrayList<>()).add(values.get(i));
            }
            headerFields = Collections.unmodifiableMap(map);
        }
        return headerFields;
    }
}
