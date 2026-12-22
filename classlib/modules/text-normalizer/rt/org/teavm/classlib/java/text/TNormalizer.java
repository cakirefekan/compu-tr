// compu.tr: java.text.Normalizer for TeaVM (which has none). The normalization itself is the
// browser's (String.prototype.normalize, Unicode standard NFC/NFD/NFKC/NFKD), reached through the
// "computrText" imports of the worker running the program (runtime/run-worker.js). The API and the
// argument checks follow OpenJDK 25's java.text.Normalizer.
package org.teavm.classlib.java.text;

import org.teavm.interop.Import;

public final class TNormalizer {
    private TNormalizer() {
    }

    public enum Form {
        NFD,
        NFC,
        NFKD,
        NFKC
    }

    @Import(module = "computrText", name = "normalizeBegin")
    private static native void begin();

    @Import(module = "computrText", name = "normalizeChar")
    private static native void put(char c);

    @Import(module = "computrText", name = "normalizeEnd")
    private static native int end(int form);

    @Import(module = "computrText", name = "normalizedChar")
    private static native char get(int index);

    public static String normalize(CharSequence src, Form form) {
        if (src == null || form == null) {
            throw new NullPointerException();
        }
        begin();
        for (int i = 0; i < src.length(); i++) {
            put(src.charAt(i));
        }
        int n = end(form.ordinal());
        char[] out = new char[n];
        for (int i = 0; i < n; i++) {
            out[i] = get(i);
        }
        return new String(out);
    }

    public static boolean isNormalized(CharSequence src, Form form) {
        return normalize(src, form).contentEquals(src);
    }
}
