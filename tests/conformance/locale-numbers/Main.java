import java.text.*;
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Locale tr = Locale.forLanguageTag("tr-TR");
        for (Locale l : new Locale[] {Locale.US, Locale.GERMANY, Locale.FRANCE, tr}) {
            DecimalFormatSymbols s = DecimalFormatSymbols.getInstance(l);
            System.out.println(l + " " + s.getDecimalSeparator() + " " + NumberFormat.getNumberInstance(l).format(1234.5));
        }
        System.out.println(new Scanner("3,5 7").useLocale(Locale.GERMANY).nextDouble());
        System.out.println("TITLE".toLowerCase(tr) + " " + "istanbul".toUpperCase(tr));
        System.out.println(String.format(tr, "%.2f", 3.14159));
    }
}
