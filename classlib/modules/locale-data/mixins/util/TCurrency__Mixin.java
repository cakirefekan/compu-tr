// compu.tr: Currency.getSymbol(Locale) from JDK 25's data (the code itself where the locale has no
// symbol for it, as in the JDK).
package org.teavm.classlib.java.util;

import org.teavm.classlib.impl.unicode.LocaleDataStore;

final class TCurrency__Mixin {
    public String getSymbol(TLocale locale) {
        String code = ((TCurrency) (Object) this).getCurrencyCode();
        String v = LocaleDataStore.value(locale.getLanguage(), locale.getCountry(), "cur." + code, 0);
        return v != null ? v : code;
    }
}
