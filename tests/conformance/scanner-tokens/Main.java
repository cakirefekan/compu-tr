import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        System.out.println(new Scanner("1,2, 3").useDelimiter(",\\s*").tokens().toList());
        System.out.println(new Scanner("a1b2").findAll("\\d").map(r -> r.group()).collect(Collectors.joining("+")));
    }
}
