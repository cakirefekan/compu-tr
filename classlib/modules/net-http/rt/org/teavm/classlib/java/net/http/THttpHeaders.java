// compu.tr: java.net.http.HttpHeaders: header names compared without case, values in order.
package org.teavm.classlib.java.net.http;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalLong;
import java.util.TreeMap;
import java.util.function.BiPredicate;

public final class THttpHeaders {
    private final Map<String, List<String>> map;

    private THttpHeaders(Map<String, List<String>> map) {
        this.map = map;
    }

    public static THttpHeaders of(Map<String, List<String>> headerMap, BiPredicate<String, String> filter) {
        Map<String, List<String>> m = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        for (Map.Entry<String, List<String>> e : headerMap.entrySet()) {
            List<String> values = new ArrayList<>();
            for (String v : e.getValue()) {
                if (filter.test(e.getKey(), v)) {
                    values.add(v);
                }
            }
            if (!values.isEmpty()) {
                m.computeIfAbsent(e.getKey(), k -> new ArrayList<>()).addAll(values);
            }
        }
        for (Map.Entry<String, List<String>> e : m.entrySet()) {
            e.setValue(Collections.unmodifiableList(e.getValue()));
        }
        return new THttpHeaders(Collections.unmodifiableMap(m));
    }

    static THttpHeaders of(Map<String, List<String>> headerMap) {
        return of(headerMap, (a, b) -> true);
    }

    public Optional<String> firstValue(String name) {
        List<String> v = map.get(name);
        return v == null || v.isEmpty() ? Optional.empty() : Optional.of(v.get(0));
    }

    public OptionalLong firstValueAsLong(String name) {
        Optional<String> v = firstValue(name);
        return v.isPresent() ? OptionalLong.of(Long.parseLong(v.get())) : OptionalLong.empty();
    }

    public List<String> allValues(String name) {
        List<String> v = map.get(name);
        return v == null ? List.of() : v;
    }

    public Map<String, List<String>> map() {
        return map;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof THttpHeaders h && h.map.equals(map);
    }

    @Override
    public int hashCode() {
        return map.hashCode();
    }

    @Override
    public String toString() {
        return super.toString() + " { " + map + " }";
    }
}
