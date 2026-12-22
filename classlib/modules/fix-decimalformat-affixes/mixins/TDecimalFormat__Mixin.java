// compu.tr: replaces TeaVM's private DecimalFormat.fieldsToText(FormatField[]), which the four affix
// getters use, so an affix the pattern does not set reads as "" (JDK behaviour) instead of null.
package org.teavm.classlib.java.text;

final class TDecimalFormat__Mixin {
    private String fieldsToText(TDecimalFormat.FormatField[] fields) {
        if (fields == null) {
            return "";
        }
        TDecimalFormat self = (TDecimalFormat) (Object) this;
        StringBuffer sb = new StringBuffer();
        for (TDecimalFormat.FormatField field : fields) {
            field.render(self, sb);
        }
        return sb.toString();
    }
}
