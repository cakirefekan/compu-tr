// compu.tr: the first day of the week and the minimal days in the first week from JDK 25's data.
package org.teavm.classlib.java.util;

import org.teavm.classlib.impl.unicode.LocaleDataStore;

final class TCalendar__Mixin {
    private static int resolveFirstDayOfWeek$orig(TLocale locale) {
        return 0;
    }

    private static int resolveMinimalDaysInFirstWeek$orig(TLocale locale) {
        return 0;
    }

    private static int resolveFirstDayOfWeek(TLocale locale) {
        String v = LocaleDataStore.value(locale.getLanguage(), locale.getCountry(), "week", 0);
        return v != null ? Integer.parseInt(v) : resolveFirstDayOfWeek$orig(locale);
    }

    private static int resolveMinimalDaysInFirstWeek(TLocale locale) {
        String v = LocaleDataStore.value(locale.getLanguage(), locale.getCountry(), "week", 1);
        return v != null ? Integer.parseInt(v) : resolveMinimalDaysInFirstWeek$orig(locale);
    }
}
