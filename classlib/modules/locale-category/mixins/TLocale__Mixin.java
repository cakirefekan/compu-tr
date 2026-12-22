// compu.tr: members added to TeaVM's Locale (classlib/tools/Inject.java). The browser has a single
// locale, so each category reads and writes the default locale.
package org.teavm.classlib.java.util;

final class TLocale__Mixin {
    public static TLocale getDefault(TLocale$Category category) {
        if (category == null) {
            throw new NullPointerException("category");
        }
        return TLocale.getDefault();
    }

    public static void setDefault(TLocale$Category category, TLocale locale) {
        if (category == null || locale == null) {
            throw new NullPointerException();
        }
        TLocale.setDefault(locale);
    }
}
