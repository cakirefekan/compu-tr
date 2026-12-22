// compu.tr: TeaVM's CLDR lookups answered from JDK 25's locale data (LocaleDataStore). TeaVM's
// compiler embeds CLDR data for one locale only, so every other locale formatted as English.
package org.teavm.classlib.impl.unicode;

final class CLDRHelper__Mixin {
    private static String resolveNumberFormat$orig(String language, String country) {
        return null;
    }

    private static String resolvePercentFormat$orig(String language, String country) {
        return null;
    }

    private static String resolveCurrencyFormat$orig(String language, String country) {
        return null;
    }

    public static String resolveNumberFormat(String language, String country) {
        String v = LocaleDataStore.value(language, country, "numpat", 0);
        return v != null ? v : resolveNumberFormat$orig(language, country);
    }

    public static String resolvePercentFormat(String language, String country) {
        String v = LocaleDataStore.value(language, country, "numpat", 2);
        return v != null ? v : resolvePercentFormat$orig(language, country);
    }

    public static String resolveCurrencyFormat(String language, String country) {
        String v = LocaleDataStore.value(language, country, "numpat", 3);
        return v != null ? v : resolveCurrencyFormat$orig(language, country);
    }

    private static String[] resolveEras$orig(String language, String country) {
        return null;
    }

    private static String[] resolveAmPm$orig(String language, String country) {
        return null;
    }

    private static String[] resolveMonths$orig(String language, String country) {
        return null;
    }

    private static String[] resolveShortMonths$orig(String language, String country) {
        return null;
    }

    private static String[] resolveWeekdays$orig(String language, String country) {
        return null;
    }

    private static String[] resolveShortWeekdays$orig(String language, String country) {
        return null;
    }

    public static String[] resolveEras(String language, String country) {
        String[] v = LocaleDataStore.slice(LocaleDataStore.values(language, country, "eras"), 0, 2);
        return v != null ? v : resolveEras$orig(language, country);
    }

    public static String[] resolveAmPm(String language, String country) {
        String[] v = LocaleDataStore.slice(LocaleDataStore.values(language, country, "ampm"), 0, 2);
        return v != null ? v : resolveAmPm$orig(language, country);
    }

    // the JDK's arrays have a 13th (empty) month, and weekdays from index 1 (Sunday)
    public static String[] resolveMonths(String language, String country) {
        String[] v = LocaleDataStore.slice(LocaleDataStore.values(language, country, "months"), 0, 12);
        return v != null ? v : resolveMonths$orig(language, country);
    }

    public static String[] resolveShortMonths(String language, String country) {
        String[] v = LocaleDataStore.slice(LocaleDataStore.values(language, country, "shortMonths"), 0, 12);
        return v != null ? v : resolveShortMonths$orig(language, country);
    }

    public static String[] resolveWeekdays(String language, String country) {
        String[] v = LocaleDataStore.slice(LocaleDataStore.values(language, country, "weekdays"), 1, 7);
        return v != null ? v : resolveWeekdays$orig(language, country);
    }

    public static String[] resolveShortWeekdays(String language, String country) {
        String[] v = LocaleDataStore.slice(LocaleDataStore.values(language, country, "shortWeekdays"), 1, 7);
        return v != null ? v : resolveShortWeekdays$orig(language, country);
    }
}
