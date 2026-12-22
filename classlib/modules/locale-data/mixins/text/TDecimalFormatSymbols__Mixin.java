// compu.tr: DecimalFormatSymbols from JDK 25's locale data (LocaleDataStore); TeaVM's own lookup
// stays as the fallback.
package org.teavm.classlib.java.text;

import org.teavm.classlib.impl.unicode.LocaleDataStore;

final class TDecimalFormatSymbols__Mixin {
    private org.teavm.classlib.java.util.TLocale locale;

    private void initData$orig() {
    }

    private void initData() {
        initData$orig();
        String[] v = LocaleDataStore.values(locale.getLanguage(), locale.getCountry(), "dfs");
        if (v == null || v.length < 13) {
            return;
        }
        TDecimalFormatSymbols s = (TDecimalFormatSymbols) (Object) this;
        s.setZeroDigit(v[0].charAt(0));
        s.setGroupingSeparator(v[1].charAt(0));
        s.setDecimalSeparator(v[2].charAt(0));
        s.setPerMill(v[3].charAt(0));
        s.setPercent(v[4].charAt(0));
        s.setDigit(v[5].charAt(0));
        s.setPatternSeparator(v[6].charAt(0));
        s.setMinusSign(v[7].charAt(0));
        s.setExponentSeparator(v[8]);
        s.setInfinity(v[9]);
        s.setNaN(v[10]);
        s.setMonetaryDecimalSeparator(v[11].charAt(0));
    }
}
