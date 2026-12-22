// compu.tr: new SimpleDateFormat() uses the default locale's SHORT date and time, as in the JDK.
package org.teavm.classlib.java.text;

import org.teavm.classlib.impl.unicode.LocaleDataStore;
import org.teavm.classlib.java.util.TLocale;

final class TSimpleDateFormat__Mixin {
    private static String getDefaultPattern$orig() {
        return null;
    }

    private static String getDefaultPattern() {
        TLocale l = TLocale.getDefault();
        String date = LocaleDataStore.value(l.getLanguage(), l.getCountry(), "date", 3);
        String time = LocaleDataStore.value(l.getLanguage(), l.getCountry(), "time", 3);
        String glue = LocaleDataStore.value(l.getLanguage(), l.getCountry(), "datetime", 3);
        if (date == null || time == null || glue == null) {
            return getDefaultPattern$orig();
        }
        return glue.replace("{1}", date).replace("{0}", time);
    }
}
