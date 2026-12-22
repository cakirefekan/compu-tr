// compu.tr: DecimalFormat writes the locale's text for this symbol (LocaleDataStore.symbolText),
// which is more than one char in some locales (Arabic percent "٪؜", minus "؜-"), as in the JDK.
package org.teavm.classlib.java.text;

import org.teavm.classlib.impl.unicode.LocaleDataStore;
import org.teavm.classlib.java.util.TLocale;

final class TDecimalFormat$MinusField__Mixin {
    public void render(TDecimalFormat format, StringBuffer buffer) {
        TDecimalFormatSymbols s = format.symbols;
        TLocale l = s.getLocale();
        buffer.append(l == null ? String.valueOf(s.getMinusSign())
                : LocaleDataStore.symbolText(l.getLanguage(), l.getCountry(), 2, s.getMinusSign()));
    }
}
