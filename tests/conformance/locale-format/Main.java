import java.text.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Locale tr = Locale.forLanguageTag("tr-TR"), de = Locale.GERMANY, fr = Locale.FRANCE, us = Locale.US, ja = Locale.JAPAN;
        for (Locale l : new Locale[] {tr, de, fr, us, ja, Locale.of("pt", "BR"), Locale.of("ar", "EG")}) {
            NumberFormat nf = NumberFormat.getNumberInstance(l);
            System.out.println(l + ": " + nf.format(1234567.891) + " | " + NumberFormat.getPercentInstance(l).format(0.256)
                    + " | " + NumberFormat.getIntegerInstance(l).format(42.6));
            DateFormatSymbols s = DateFormatSymbols.getInstance(l);
            System.out.println("  " + s.getMonths()[0] + " " + s.getShortMonths()[11] + " " + s.getWeekdays()[Calendar.MONDAY] + " " + s.getShortWeekdays()[Calendar.SUNDAY] + " " + Arrays.toString(s.getAmPmStrings()));
            Calendar c = Calendar.getInstance(l);
            System.out.println("  week " + c.getFirstDayOfWeek() + " " + c.getMinimalDaysInFirstWeek());
        }
        SimpleDateFormat f = new SimpleDateFormat("EEEE, d MMMM yyyy", tr);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        System.out.println(f.format(new Date(1766400000000L)));
        DateFormat df = DateFormat.getDateInstance(DateFormat.LONG, de);
        df.setTimeZone(TimeZone.getTimeZone("UTC"));
        System.out.println(df.format(new Date(1766400000000L)));
        DateFormat sh = DateFormat.getDateInstance(DateFormat.SHORT, tr);
        sh.setTimeZone(TimeZone.getTimeZone("UTC"));
        System.out.println(sh.format(new Date(1766400000000L)));
        System.out.println(String.format(tr, "%.2f %,d", 3.14159, 1234567) + " | " + String.format(de, "%,.1f", 9876.54));
        System.out.println(new Scanner("3,5 7").useLocale(de).nextDouble() + " " + new Scanner("1.234,5").useLocale(tr).nextDouble());
        System.out.println(tr.getDisplayLanguage(tr) + " " + tr.getDisplayCountry(tr) + " | " + de.getDisplayLanguage(tr) + " | " + tr.getDisplayLanguage(us) + " " + de.getDisplayCountry(fr));
        System.out.println(Locale.forLanguageTag("en-GB") + " " + Locale.forLanguageTag("und") + "|" + tr.toLanguageTag() + " " + Locale.getISOLanguages().length + " " + Locale.getISOCountries().length);
        System.out.println("TITLE".toLowerCase(tr) + " " + "istanbul".toUpperCase(tr) + " " + "İzmir ışık".toUpperCase(tr) + " " + "I".toLowerCase(us));
        System.out.println(Currency.getInstance("EUR").getSymbol(de) + " " + Currency.getInstance("USD").getSymbol(us) + " " + Currency.getInstance("TRY").getSymbol(tr));
        System.out.println(NumberFormat.getCurrencyInstance(tr).format(1234.5).length() > 0);
        for (String t : new String[] {"ar-EG", "ar", "fa", "he", "tr"}) {
            Locale l = Locale.forLanguageTag(t);
            System.out.println(t + ": " + NumberFormat.getNumberInstance(l).format(-1234.5) + " | " + NumberFormat.getPercentInstance(l).format(-0.5)
                    + " | " + new DecimalFormat("0.0\u2030", DecimalFormatSymbols.getInstance(l)).format(0.0123));
        }
    }
}
