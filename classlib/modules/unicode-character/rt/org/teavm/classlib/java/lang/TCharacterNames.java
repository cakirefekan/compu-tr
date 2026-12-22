// compu.tr: Unicode character names for Character.getName / codePointOf. The name list
// (runtime/data/unicode-names.txt, generated from JDK 25) is large, so it is not compiled into the
// program: the worker running it loads the file the first time a name is asked for ("computrUnicode"
// imports, see runtime/run-worker.js). The behaviour around it follows OpenJDK 25's Character.
package org.teavm.classlib.java.lang;

import java.util.Locale;
import org.teavm.interop.Import;

final class TCharacterNames {
    private TCharacterNames() {
    }

    /** Length of the listed name of cp (then read with nameChar), or -1 if it has none. */
    @Import(module = "computrUnicode", name = "nameLength")
    private static native int nameLength(int cp);

    @Import(module = "computrUnicode", name = "nameChar")
    private static native char nameChar(int index);

    @Import(module = "computrUnicode", name = "lookupBegin")
    private static native void lookupBegin();

    @Import(module = "computrUnicode", name = "lookupChar")
    private static native void lookupChar(char c);

    /** Code point of the name sent with lookupBegin/lookupChar, or -1. */
    @Import(module = "computrUnicode", name = "lookupEnd")
    private static native int lookupEnd();

    static String listedName(int cp) {
        int n = nameLength(cp);
        if (n < 0) {
            return null;
        }
        char[] chars = new char[n];
        for (int i = 0; i < n; i++) {
            chars[i] = nameChar(i);
        }
        return new String(chars);
    }

    static int listedCodePoint(String name) {
        lookupBegin();
        for (int i = 0; i < name.length(); i++) {
            lookupChar(name.charAt(i));
        }
        return lookupEnd();
    }

    // OpenJDK 25 Character.getName
    static String getName(int codePoint) {
        if (!Character.isValidCodePoint(codePoint)) {
            throw new IllegalArgumentException(String.format("Not a valid Unicode code point: 0x%X", codePoint));
        }
        String name = listedName(codePoint);
        if (name != null) {
            return name;
        }
        if (Character.getType(codePoint) == Character.UNASSIGNED) {
            return null;
        }
        Character.UnicodeBlock block = Character.UnicodeBlock.of(codePoint);
        if (block != null) {
            return block.toString().replace('_', ' ') + " " + Integer.toHexString(codePoint).toUpperCase(Locale.ROOT);
        }
        return Integer.toHexString(codePoint).toUpperCase(Locale.ROOT);
    }

    // OpenJDK 25 Character.codePointOf
    static int codePointOf(String name) {
        name = name.trim().toUpperCase(Locale.ROOT);
        int cp = listedCodePoint(name);
        if (cp != -1) {
            return cp;
        }
        try {
            int off = name.lastIndexOf(' ');
            if (off != -1) {
                cp = Integer.parseInt(name, off + 1, name.length(), 16);
                if (Character.isValidCodePoint(cp) && name.equals(getName(cp))) {
                    return cp;
                }
            }
        } catch (Exception x) {
            // fall through
        }
        throw new IllegalArgumentException("Unrecognized character name :" + name);
    }
}
