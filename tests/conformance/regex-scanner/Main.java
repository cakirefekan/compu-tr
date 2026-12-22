import java.util.*;
import java.util.regex.*;
import java.text.Normalizer;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int a = sc.nextInt();
        double d = sc.nextDouble();
        String w = sc.next();
        sc.nextLine();
        String line = sc.nextLine();
        System.out.println("a=" + a + " d=" + d + " w=" + w + " line=" + line);
        System.out.println(Arrays.toString("a1b22c333".split("\\d+")));
        System.out.println("x,y;;z".replaceAll("[,;]+", "|"));
        Matcher m = Pattern.compile("(?<y>\\d{4})-(?<m>\\d{2})").matcher("2025-12 ve 2026-01");
        while (m.find()) System.out.println(m.group("y") + "/" + m.group("m") + " @" + m.start());
        System.out.println(Pattern.matches("\\x{41}\\p{L}+\\b", "Abç"));
        System.out.println(Pattern.compile("\\p{IsGreek}+").matcher("abc αβγ").find());
        System.out.println(Pattern.compile("(?i)straße").matcher("STRASSE").matches() + " " + Pattern.compile("(?iu)ğ").matcher("Ğ").matches());
        System.out.println("a\u0301".matches("\\X") + " " + Pattern.compile("e\u0301", Pattern.CANON_EQ).matcher("\u00e9").matches());
        System.out.println(Normalizer.normalize("e\u0301", Normalizer.Form.NFC).length());
        System.out.println(Character.UnicodeScript.of('ğ') + " " + Character.UnicodeBlock.of('α') + " " + Character.isEmoji(0x1F600));
        System.out.println(Character.getName('A') + " | " + Character.codePointOf("GREEK SMALL LETTER ALPHA"));
        System.out.println(Pattern.compile("\\R").splitAsStream("a\r\nb\nc").toList());
        System.out.println("aaa".replaceAll("a*?", "-") + " " + "Hello World".replaceAll("(\\w+) (\\w+)", "$2 $1"));
        try { Pattern.compile("(a"); } catch (PatternSyntaxException e) { System.out.println(e.getDescription() + " @" + e.getIndex()); }
    }
}
