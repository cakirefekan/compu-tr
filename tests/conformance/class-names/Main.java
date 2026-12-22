import java.util.*;
public class Main { static class Inner { } interface I { }
 public static void main(String[] args) {
  Runnable anon = new Runnable() { public void run() { } };
  class Local { }
  System.out.println("[" + new ArrayList<>().getClass().getSimpleName() + "][" + Inner.class.getSimpleName() + "][" + Collections.unmodifiableList(new ArrayList<>()).getClass().getSimpleName() + "][" + anon.getClass().getSimpleName() + "][" + Local.class.getSimpleName() + "][" + int[].class.getSimpleName() + "][" + Map.Entry.class.getSimpleName() + "][" + Inner.class.getName() + "]");
} }
