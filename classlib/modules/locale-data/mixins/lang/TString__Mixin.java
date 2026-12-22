// compu.tr: String.toLowerCase(Locale)/toUpperCase(Locale) with the Turkish and Azerbaijani rules of
// the JDK (dotted and dotless i): TeaVM used the same mapping for every locale. Lower case:
// I -> ı, İ -> i, I followed by a combining dot above (U+0307) -> i; upper case: i -> İ. Other
// locales keep TeaVM's mapping. As in the JDK, toLowerCase()/toUpperCase() use the default locale
// (with a Turkish default, "TITLE".toLowerCase() is "tıtle").
package org.teavm.classlib.java.lang;

final class TString__Mixin {
    private TString toLowerCase$orig(org.teavm.classlib.java.util.TLocale locale) {
        return null;
    }

    private TString toUpperCase$orig(org.teavm.classlib.java.util.TLocale locale) {
        return null;
    }

    private TString toLowerCase$orig() {
        return null;
    }

    private TString toUpperCase$orig() {
        return null;
    }

    public TString toLowerCase() {
        org.teavm.classlib.java.util.TLocale d = org.teavm.classlib.java.util.TLocale.getDefault();
        return turkic(d) ? toLowerCase(d) : toLowerCase$orig();
    }

    public TString toUpperCase() {
        org.teavm.classlib.java.util.TLocale d = org.teavm.classlib.java.util.TLocale.getDefault();
        return turkic(d) ? toUpperCase(d) : toUpperCase$orig();
    }

    private static boolean turkic(org.teavm.classlib.java.util.TLocale locale) {
        String lang = locale.getLanguage();
        return lang.equals("tr") || lang.equals("az");
    }

    public TString toLowerCase(org.teavm.classlib.java.util.TLocale locale) {
        if (!turkic(locale)) {
            return toLowerCase$orig(locale);
        }
        String s = (String) (Object) this;
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == 'I') {
                if (i + 1 < s.length() && s.charAt(i + 1) == '\u0307') {
                    b.append('i');
                    i++;
                } else {
                    b.append('\u0131');
                }
            } else if (c == '\u0130') {
                b.append('i');
            } else {
                b.append(c);
            }
        }
        // the rest by TeaVM's own mapping (toLowerCase() would come back here)
        return ((TString__Mixin) (Object) b.toString()).toLowerCase$orig();
    }

    public TString toUpperCase(org.teavm.classlib.java.util.TLocale locale) {
        if (!turkic(locale)) {
            return toUpperCase$orig(locale);
        }
        String s = (String) (Object) this;
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            b.append(c == 'i' ? '\u0130' : c);
        }
        return ((TString__Mixin) (Object) b.toString()).toUpperCase$orig();
    }
}
