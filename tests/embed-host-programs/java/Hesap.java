import java.util.Scanner;

// A small calculator for tests/embed-host-programs.html: commands on stdin, one per line.
public class Hesap {
    public static void main(String[] args) {
        if (args.length > 0) System.out.println("argümanlar: " + String.join(" ", args));
        Scanner in = new Scanner(System.in);
        int count = 0;
        while (true) {
            System.out.print("hesap> ");
            System.out.flush();
            if (!in.hasNextLine()) break;
            String[] w = in.nextLine().trim().split("\\s+");
            if (w[0].isEmpty()) continue;
            count++;
            switch (w[0]) {
                case "topla": {
                    long sum = 0;
                    for (int i = 1; i < w.length; i++) sum += Long.parseLong(w[i]);
                    System.out.println(sum);
                    break;
                }
                case "say": {
                    int n = w.length > 1 ? Integer.parseInt(w[1]) : 3;
                    Thread t = new Thread(() -> { for (int i = 1; i <= n; i++) System.out.println("iş parçacığı: " + i); });
                    t.start();
                    try { t.join(); } catch (InterruptedException e) { return; }
                    break;
                }
                case "bekle":
                    for (int i = 1; ; i++) {
                        System.out.println("tik " + i);
                        try { Thread.sleep(500); } catch (InterruptedException e) { return; }
                    }
                case "cik":
                    System.out.println("güle güle (" + count + " komut)");
                    System.exit(3);
                default:
                    System.out.println("bilinmeyen komut: " + w[0] + " (topla, say, bekle, cik)");
            }
        }
        System.out.println();
        System.out.println("girdi bitti (" + count + " komut)");
    }
}
