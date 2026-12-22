// Generator (runs on JDK 25): locale data for the browser, taken from JDK 25 itself (its CLDR data)
// by asking its java.text and java.util APIs, so a program formats as on JDK 25.
//   java LocaleData.java <javaOutDir> <dataOutDir>
// Writes org/teavm/classlib/impl/unicode/IsoCodes.java (the ISO language and country codes) and <dataOutDir>/locale/<tag>.txt for every locale of the JDK (tag: Locale.toLanguageTag,
// "und" for the root locale) and <dataOutDir>/locale/index.txt. A file holds only the lines that
// differ from its parent's data (the tag without its last subtag; "und" last); the browser merges
// the chain (runtime/run-worker.js). A line is a key and its values, separated by tabs:
//   dfs     zero group decimal permill percent digit patternSeparator minus exponent infinity NaN
//           monetaryDecimal monetaryGrouping currencySymbol intlCurrencySymbol
//           percentText perMillText minusText
//   numpat  number integer percent currency
//   eras / ampm / months / shortMonths / weekdays / shortWeekdays   (DateFormatSymbols, as arrays)
//   date / time   full long medium short   (SimpleDateFormat patterns)
//   datetime      full long medium short   ("{1}" for the date part, "{0}" for the time part)
//   week          firstDayOfWeek minimalDaysInFirstWeek
//   lang.<code> / country.<code>   display names in this locale
//   cur.<code>    currency symbol in this locale (where it is not the code)
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.text.*;
import java.util.*;

public class LocaleData {
    static String tag(Locale l) {
        return l.equals(Locale.ROOT) ? "und" : l.toLanguageTag();
    }

    static String parent(String tag) {
        int i = tag.lastIndexOf('-');
        return tag.equals("und") ? null : i < 0 ? "und" : tag.substring(0, i);
    }

    static String clean(String s) {
        return s == null ? "" : s.replace('\t', ' ').replace('\n', ' ');
    }

    static String line(String key, Object... values) {
        StringBuilder b = new StringBuilder(key);
        for (Object v : values) {
            if (v instanceof String[] a) {
                for (String x : a) b.append('\t').append(clean(x));
            } else {
                b.append('\t').append(clean(String.valueOf(v)));
            }
        }
        return b.toString();
    }

    static String pattern(Format f) {
        return f instanceof SimpleDateFormat s ? s.toPattern() : f instanceof DecimalFormat d ? d.toPattern() : "";
    }

    static Map<String, String> data(Locale l) {
        Map<String, String> m = new LinkedHashMap<>();
        DecimalFormatSymbols s = DecimalFormatSymbols.getInstance(l);
        Currency cur = s.getCurrency();
        m.put("dfs", line("dfs", String.valueOf(s.getZeroDigit()), String.valueOf(s.getGroupingSeparator()), String.valueOf(s.getDecimalSeparator()),
                String.valueOf(s.getPerMill()), String.valueOf(s.getPercent()), String.valueOf(s.getDigit()), String.valueOf(s.getPatternSeparator()),
                String.valueOf(s.getMinusSign()), s.getExponentSeparator(), s.getInfinity(), s.getNaN(),
                String.valueOf(s.getMonetaryDecimalSeparator()), String.valueOf(s.getMonetaryGroupingSeparator()),
                s.getCurrencySymbol(), s.getInternationalCurrencySymbol(),
                // the texts the JDK writes for %, per mille and minus (more than one char in some
                // locales: Arabic "٪؜"), as DecimalFormat expands them
                new DecimalFormat("0%", s).getPositiveSuffix(), new DecimalFormat("0\u2030", s).getPositiveSuffix(),
                new DecimalFormat("0", s).getNegativePrefix()));
        m.put("numpat", line("numpat", pattern(NumberFormat.getNumberInstance(l)), pattern(NumberFormat.getIntegerInstance(l)),
                pattern(NumberFormat.getPercentInstance(l)), pattern(NumberFormat.getCurrencyInstance(l))));
        DateFormatSymbols d = DateFormatSymbols.getInstance(l);
        m.put("eras", line("eras", (Object) d.getEras()));
        m.put("ampm", line("ampm", (Object) d.getAmPmStrings()));
        m.put("months", line("months", (Object) d.getMonths()));
        m.put("shortMonths", line("shortMonths", (Object) d.getShortMonths()));
        m.put("weekdays", line("weekdays", (Object) d.getWeekdays()));
        m.put("shortWeekdays", line("shortWeekdays", (Object) d.getShortWeekdays()));
        int[] styles = {DateFormat.FULL, DateFormat.LONG, DateFormat.MEDIUM, DateFormat.SHORT};
        String[] date = new String[4], time = new String[4], glue = new String[4];
        for (int i = 0; i < 4; i++) {
            date[i] = pattern(DateFormat.getDateInstance(styles[i], l));
            time[i] = pattern(DateFormat.getTimeInstance(styles[i], l));
            String both = pattern(DateFormat.getDateTimeInstance(styles[i], styles[i], l));
            glue[i] = both.contains(date[i]) && both.contains(time[i]) ? both.replace(date[i], "{1}").replace(time[i], "{0}") : "{1} {0}";
        }
        m.put("date", line("date", (Object) date));
        m.put("time", line("time", (Object) time));
        m.put("datetime", line("datetime", (Object) glue));
        Calendar c = Calendar.getInstance(l);
        m.put("week", line("week", c.getFirstDayOfWeek(), c.getMinimalDaysInFirstWeek()));
        for (String code : Locale.getISOLanguages()) {
            String n = Locale.of(code).getDisplayLanguage(l);
            if (!n.isEmpty() && !n.equals(code)) m.put("lang." + code, line("lang." + code, n));
        }
        for (String code : Locale.getISOCountries()) {
            String n = Locale.of("", code).getDisplayCountry(l);
            if (!n.isEmpty() && !n.equals(code)) m.put("country." + code, line("country." + code, n));
        }
        for (Currency x : Currency.getAvailableCurrencies()) {
            String sym = x.getSymbol(l);
            if (!sym.equals(x.getCurrencyCode())) m.put("cur." + x.getCurrencyCode(), line("cur." + x.getCurrencyCode(), sym));
        }
        return m;
    }

    public static void main(String[] args) throws Exception {
        Path out = Path.of(args[1], "locale");
        Files.createDirectories(out);
        Map<String, Locale> locales = new TreeMap<>();
        for (Locale l : Locale.getAvailableLocales()) {
            if (l.getVariant().isEmpty() && !l.hasExtensions()) locales.put(tag(l), l);
        }
        // parents of every tag, so that each chain is complete
        for (String t : new ArrayList<>(locales.keySet())) {
            for (String p = parent(t); p != null; p = parent(p)) locales.putIfAbsent(p, p.equals("und") ? Locale.ROOT : Locale.forLanguageTag(p));
        }
        Map<String, Map<String, String>> full = new HashMap<>();
        long bytes = 0;
        for (var e : locales.entrySet()) full.put(e.getKey(), data(e.getValue()));
        for (var e : locales.entrySet()) {
            String t = e.getKey();
            Map<String, String> own = full.get(t);
            // what the chain of parents gives, merged as the browser merges it
            Map<String, String> inherited = new HashMap<>();
            List<String> chain = new ArrayList<>();
            for (String p = parent(t); p != null; p = parent(p)) chain.add(0, p);
            for (String p : chain) inherited.putAll(full.get(p));
            StringBuilder b = new StringBuilder();
            for (var x : own.entrySet()) if (!x.getValue().equals(inherited.get(x.getKey()))) b.append(x.getValue()).append('\n');
            // a key the parent has and this locale lacks is cleared
            for (String k : inherited.keySet()) if (!own.containsKey(k)) b.append(k).append('\n');
            byte[] data = b.toString().getBytes(StandardCharsets.UTF_8);
            Files.write(out.resolve(t + ".txt"), data);
            bytes += data.length;
        }
        Files.writeString(out.resolve("index.txt"), String.join("\n", locales.keySet()) + "\n");
        // the ISO codes, as Locale.getISOLanguages/getISOCountries give them
        Path java = Path.of(args[0], "org/teavm/classlib/impl/unicode/IsoCodes.java");
        Files.createDirectories(java.getParent());
        Files.writeString(java, "// Generated by classlib/modules/locale-data/gen/LocaleData.java from JDK " + Runtime.version() + ". Do not edit.\n"
                + "package org.teavm.classlib.impl.unicode;\n\npublic final class IsoCodes {\n    private IsoCodes() {\n    }\n\n"
                + "    public static final String LANGUAGES = \"" + String.join(" ", Locale.getISOLanguages()) + "\";\n"
                + "    public static final String COUNTRIES = \"" + String.join(" ", Locale.getISOCountries()) + "\";\n}\n");
        System.out.println(locales.size() + " locales, " + bytes / 1024 + " KiB");
    }
}
