// compu.tr: the locale data of JDK 25 (CLDR), as classlib/modules/locale-data/gen/LocaleData.java
// writes it, for TeaVM's locale-sensitive classes. A locale's data is loaded from the worker running
// the program ("computrLocale" imports, runtime/run-worker.js) the first time it is used: the file of
// the locale's tag, merged over its parents (the tag without its last subtag, then "und"), so only
// the locales a program uses are fetched. The longest tag the JDK has data for is used
// (tr-TR -> tr-TR, xx-YY -> und).
package org.teavm.classlib.impl.unicode;

import java.util.HashMap;
import java.util.Map;
import org.teavm.interop.Import;

public final class LocaleDataStore {
    private LocaleDataStore() {
    }

    @Import(module = "computrLocale", name = "begin")
    private static native void begin();

    @Import(module = "computrLocale", name = "put")
    private static native void put(char c);

    /** Loads the data of the tag sent with begin/put; its length in chars (read with get). */
    @Import(module = "computrLocale", name = "load")
    private static native int load();

    /** The JDK's locale tags, one per line; its length in chars (read with get). */
    @Import(module = "computrLocale", name = "index")
    private static native int index();

    @Import(module = "computrLocale", name = "get")
    private static native char get(int i);

    /** The default locale chosen for this run (a tag such as "tr-TR"); its length, 0 for none. */
    @Import(module = "computrLocale", name = "defaultTag")
    private static native int defaultTagLength();

    /** The default locale chosen where the program runs (the page's setting), or null. */
    public static String defaultTag() {
        int n = defaultTagLength();
        return n > 0 ? text(n) : null;
    }

    private static final Map<String, Map<String, String[]>> CACHE = new HashMap<>();

    private static String text(int length) {
        char[] c = new char[length];
        for (int i = 0; i < length; i++) {
            c[i] = get(i);
        }
        return new String(c);
    }

    /** The tag of a locale as the JDK writes it (legacy ISO codes replaced). */
    public static String tag(String language, String country) {
        String lang = language == null ? "" : ascii(language, false);
        switch (lang) {
            case "iw" -> lang = "he";
            case "in" -> lang = "id";
            case "ji" -> lang = "yi";
            case "" -> lang = "und";
            default -> { }
        }
        return country == null || country.isEmpty() ? lang : lang + "-" + ascii(country, true);
    }

    /** ASCII-only case mapping, whatever the default locale (as the JDK does for locale codes). */
    public static String ascii(String s, boolean upper) {
        char[] c = s.toCharArray();
        for (int i = 0; i < c.length; i++) {
            if (upper && c[i] >= 'a' && c[i] <= 'z') {
                c[i] -= 32;
            } else if (!upper && c[i] >= 'A' && c[i] <= 'Z') {
                c[i] += 32;
            }
        }
        return new String(c);
    }

    public static Map<String, String[]> data(String language, String country) {
        String tag = tag(language, country);
        Map<String, String[]> m = CACHE.get(tag);
        if (m == null) {
            begin();
            for (int i = 0; i < tag.length(); i++) {
                put(tag.charAt(i));
            }
            m = new HashMap<>();
            for (String line : text(load()).split("\n")) {
                if (line.isEmpty()) {
                    continue;
                }
                String[] parts = line.split("\t", -1);
                String[] values = new String[parts.length - 1];
                System.arraycopy(parts, 1, values, 0, values.length);
                m.put(parts[0], values);
            }
            CACHE.put(tag, m);
        }
        return m;
    }

    /** The values of a key for a locale, or null. */
    public static String[] values(String language, String country, String key) {
        return data(language, country).get(key);
    }

    public static String value(String language, String country, String key, int i) {
        String[] v = values(language, country, key);
        return v != null && i < v.length ? v[i] : null;
    }

    /**
     * The text DecimalFormat writes for a symbol (0: percent, 1: per mille, 2: minus): the
     * locale's own text where the symbol is still the locale's (it is longer than one char in some
     * locales), else the symbol itself.
     */
    public static String symbolText(String language, String country, int which, char current) {
        String[] v = values(language, country, "dfs");
        int symbol = which == 0 ? 4 : which == 1 ? 3 : 7;
        if (v != null && v.length > 17 && v[symbol].length() == 1 && v[symbol].charAt(0) == current && !v[15 + which].isEmpty()) {
            return v[15 + which];
        }
        return String.valueOf(current);
    }

    public static String[] tags() {
        return text(index()).trim().split("\n");
    }

    /** a[from .. from + n), or null if a is null or shorter. */
    public static String[] slice(String[] a, int from, int n) {
        if (a == null || a.length < from + n) {
            return null;
        }
        String[] out = new String[n];
        System.arraycopy(a, from, out, 0, n);
        return out;
    }
}
