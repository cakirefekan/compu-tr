// compu.tr: date and time patterns from JDK 25's locale data (LocaleDataStore). Styles: FULL 0,
// LONG 1, MEDIUM 2, SHORT 3, as in java.text.DateFormat.
package org.teavm.classlib.java.text;

import org.teavm.classlib.impl.unicode.LocaleDataStore;
import org.teavm.classlib.java.util.TLocale;

final class TDateFormat__Mixin {
    private static String getDateFormatString$orig(int style, TLocale locale) {
        return null;
    }

    private static String getTimeFormatString$orig(int style, TLocale locale) {
        return null;
    }

    public static String getDateTimeFormatString$orig(int style, TLocale locale) {
        return null;
    }

    private static String getDateFormatString(int style, TLocale locale) {
        String v = LocaleDataStore.value(locale.getLanguage(), locale.getCountry(), "date", style);
        return v != null ? v : getDateFormatString$orig(style, locale);
    }

    private static String getTimeFormatString(int style, TLocale locale) {
        String v = LocaleDataStore.value(locale.getLanguage(), locale.getCountry(), "time", style);
        return v != null ? v : getTimeFormatString$orig(style, locale);
    }

    public static String getDateTimeFormatString(int style, TLocale locale) {
        String v = LocaleDataStore.value(locale.getLanguage(), locale.getCountry(), "datetime", style);
        return v != null ? v : getDateTimeFormatString$orig(style, locale);
    }
}
