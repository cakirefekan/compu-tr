// compu.tr: Locale with JDK 25's locale list and display names (LocaleDataStore), and the parts of
// its API TeaVM lacked: forLanguageTag, getISOLanguages/getISOCountries, getScript and the
// extension methods. TeaVM's Locale has no script or extensions, so a tag's script and extensions
// are left out (zh-Hant-TW becomes zh_TW).
// The default locale is the one chosen where the program runs (the page's locale setting, as a
// JVM takes the computer's), read when the program first asks for it; Locale.setDefault wins.
package org.teavm.classlib.java.util;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.teavm.classlib.impl.unicode.IsoCodes;
import org.teavm.classlib.impl.unicode.LocaleDataStore;

final class TLocale__Mixin {
    private transient String countryCode;
    private transient String languageCode;

    // after every constructor: language in lower case, country in upper case, ASCII only, as the
    // JDK's Locale(String, String, String) does (TeaVM kept them as given)
    private void computrNormalize() {
        if (languageCode != null) {
            languageCode = LocaleDataStore.ascii(languageCode, false);
        }
        if (countryCode != null) {
            countryCode = LocaleDataStore.ascii(countryCode, true);
        }
    }

    private static TLocale defaultLocale;
    private static boolean computrDefaultChosen;

    public static TLocale getDefault$orig() {
        return null;
    }

    public static void setDefault$orig(TLocale locale) {
    }

    public static TLocale getDefault() {
        if (!computrDefaultChosen) {
            computrDefaultChosen = true;
            String tag = LocaleDataStore.defaultTag();
            if (tag != null) {
                defaultLocale = forLanguageTag(tag);
            }
        }
        return getDefault$orig();
    }

    public static void setDefault(TLocale locale) {
        computrDefaultChosen = true;
        setDefault$orig(locale);
    }

    public static TLocale[] getAvailableLocales() {
        Set<String> seen = new LinkedHashSet<>();
        List<TLocale> out = new ArrayList<>();
        for (String tag : LocaleDataStore.tags()) {
            TLocale l = forLanguageTag(tag);
            if (seen.add(l.toString())) {
                out.add(l);
            }
        }
        return out.toArray(new TLocale[0]);
    }

    // key: the display locale ("tr-TR" or "tr"); null where there is no name
    private static String getDisplayLanguage(String key, String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        String[] parts = key.split("[-_]", -1);
        return LocaleDataStore.value(parts[0], parts.length > 1 ? parts[1] : "", "lang." + code, 0);
    }

    private static String getDisplayCountry(String key, String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        String[] parts = key.split("[-_]", -1);
        return LocaleDataStore.value(parts[0], parts.length > 1 ? parts[1] : "", "country." + code, 0);
    }

    public static TLocale forLanguageTag(String tag) {
        String language = "", region = "";
        StringBuilder variant = new StringBuilder();
        String[] parts = tag.replace('_', '-').split("-");
        int i = 0;
        if (i < parts.length && parts[i].matches("[A-Za-z]{2,8}")) {
            language = LocaleDataStore.ascii(parts[i++], false);
            if (language.equals("und")) {
                language = "";
            }
            // extended language subtags
            while (i < parts.length && parts[i].matches("[A-Za-z]{3}") && i <= 3) {
                i++;
            }
        }
        if (i < parts.length && parts[i].matches("[A-Za-z]{4}")) {
            i++;   // script: TeaVM's Locale has none
        }
        if (i < parts.length && parts[i].matches("[A-Za-z]{2}|[0-9]{3}")) {
            region = LocaleDataStore.ascii(parts[i++], true);
        }
        while (i < parts.length && parts[i].matches("[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3}")) {
            if (variant.length() > 0) {
                variant.append('_');
            }
            variant.append(parts[i++]);
        }
        return new TLocale(language, region, variant.toString());
    }

    public static String[] getISOLanguages() {
        return IsoCodes.LANGUAGES.split(" ");
    }

    public static String[] getISOCountries() {
        return IsoCodes.COUNTRIES.split(" ");
    }

    public String getScript() {
        return "";
    }

    public String getDisplayScript() {
        return "";
    }

    public String getDisplayScript(TLocale inLocale) {
        return "";
    }

    public boolean hasExtensions() {
        return false;
    }

    public TLocale stripExtensions() {
        return (TLocale) (Object) this;
    }

    public String getExtension(char key) {
        return null;
    }
}
