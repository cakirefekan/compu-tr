// compu.tr: Character methods TeaVM's class library lacks (its compile library already declares
// them, so programs compiled but failed when linked). Property answers come from tables generated
// from JDK 25 (gen/UnicodeTables.java); names from TCharacterNames.
package org.teavm.classlib.java.lang;

final class TCharacter__Mixin {
    public static boolean isMirrored(char ch) {
        return TCharacterTables.in(TCharacterTables.MIRRORED, ch);
    }

    public static boolean isMirrored(int codePoint) {
        return TCharacterTables.in(TCharacterTables.MIRRORED, codePoint);
    }

    public static boolean isIdeographic(int codePoint) {
        return TCharacterTables.in(TCharacterTables.IDEOGRAPHIC, codePoint);
    }

    public static boolean isEmoji(int codePoint) {
        return TCharacterTables.in(TCharacterTables.EMOJI, codePoint);
    }

    public static boolean isEmojiPresentation(int codePoint) {
        return TCharacterTables.in(TCharacterTables.EMOJI_PRESENTATION, codePoint);
    }

    public static boolean isEmojiModifier(int codePoint) {
        return TCharacterTables.in(TCharacterTables.EMOJI_MODIFIER, codePoint);
    }

    public static boolean isEmojiModifierBase(int codePoint) {
        return TCharacterTables.in(TCharacterTables.EMOJI_MODIFIER_BASE, codePoint);
    }

    public static boolean isEmojiComponent(int codePoint) {
        return TCharacterTables.in(TCharacterTables.EMOJI_COMPONENT, codePoint);
    }

    public static boolean isExtendedPictographic(int codePoint) {
        return TCharacterTables.in(TCharacterTables.EXTENDED_PICTOGRAPHIC, codePoint);
    }

    public static byte getDirectionality(char ch) {
        return TCharacterTables.directionality(ch);
    }

    public static byte getDirectionality(int codePoint) {
        return TCharacterTables.directionality(codePoint);
    }

    public static String getName(int codePoint) {
        return TCharacterNames.getName(codePoint);
    }

    public static int codePointOf(String name) {
        return TCharacterNames.codePointOf(name);
    }
}
