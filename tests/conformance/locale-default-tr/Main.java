import java.net.URI;
import java.nio.charset.Charset;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Locale.setDefault(Locale.forLanguageTag("tr-TR"));
        System.out.println(Locale.getDefault() + " " + "TITLE".toLowerCase() + " " + "istanbul".toUpperCase() + " " + "TITLE".toLowerCase(Locale.ROOT));
        System.out.println(String.format("%.2f %S %,d", 1.5, "istanbul", 1234567));
        System.out.println(Charset.forName("iso-8859-1").name() + " " + Charset.forName("UTF-8").name() + " " + Boolean.parseBoolean("TRUE"));
        System.out.println(URI.create("FILE:/tmp/x").getScheme() + " " + "MIXED Iİıi".equalsIgnoreCase("mixed iiıi"));
        System.out.println(new Scanner("3,75 12").nextDouble() + " " + new Locale("it", "it"));
    }
}
