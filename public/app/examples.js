// Ready-made example projects, in Turkish and English. Each: {id, title, desc, files, active}.

const tr = [
  {
    id: "hello", title: "Merhaba Dünya", desc: "İlk Java programı",
    active: "Main.java",
    files: {
      "Main.java": `public class Main {
    public static void main(String[] args) {
        System.out.println("Merhaba Dünya!");

        String ad = "compu.tr";
        int yil = 2026;
        System.out.println(ad + " ile Java, " + yil);

        for (int i = 1; i <= 5; i++) {
            System.out.println(i + " x " + i + " = " + (i * i));
        }
    }
}
`,
    },
  },
  {
    id: "scanner", title: "Scanner ile girdi", desc: "Konsoldan ad ve sayı okuma",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.Scanner;

// Program girdi beklediğinde alttaki konsola yazıp Enter'a basın.
// Ondalık sayılar yerel ayara göre yazılır: Türkçede 3,5 ; İngilizcede 3.5
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("Adınız: ");
        String ad = sc.nextLine();

        System.out.print("Kaç not gireceksiniz? ");
        int n = sc.nextInt();

        double toplam = 0;
        for (int i = 1; i <= n; i++) {
            System.out.print(i + ". not: ");
            toplam += sc.nextDouble();
        }

        System.out.println("Merhaba " + ad + "!");
        if (n > 0) {
            System.out.printf("Ortalamanız: %.2f%n", toplam / n);
        }
    }
}
`,
    },
  },
  {
    id: "packages", title: "Sınıflar ve paketler", desc: "Birden çok dosya, paketler, import",
    active: "com/ornek/Main.java",
    files: {
      "com/ornek/Main.java": `package com.ornek;

import com.ornek.model.Ogrenci;
import com.ornek.util.NotHesap;

import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Ogrenci> sinif = new ArrayList<>();
        sinif.add(new Ogrenci("Ayşe", 85, 92));
        sinif.add(new Ogrenci("Mehmet", 70, 64));
        sinif.add(new Ogrenci("Zeynep", 45, 58));

        for (Ogrenci o : sinif) {
            double ort = NotHesap.ortalama(o.getVize(), o.getFinal());
            System.out.printf("%-8s ortalama %5.1f  harf notu: %s%n", o.getAd(), ort, NotHesap.harfNotu(ort));
        }
        System.out.println("Öğrenci sayısı: " + Ogrenci.getSayac());
    }
}
`,
      "com/ornek/model/Ogrenci.java": `package com.ornek.model;

public class Ogrenci {
    private static int sayac = 0;

    private final String ad;
    private final int vize;
    private final int fin;

    public Ogrenci(String ad, int vize, int fin) {
        this.ad = ad;
        this.vize = vize;
        this.fin = fin;
        sayac++;
    }

    public String getAd() {
        return ad;
    }

    public int getVize() {
        return vize;
    }

    public int getFinal() {
        return fin;
    }

    public static int getSayac() {
        return sayac;
    }

    @Override
    public String toString() {
        return ad + " (" + vize + ", " + fin + ")";
    }
}
`,
      "com/ornek/util/NotHesap.java": `package com.ornek.util;

public final class NotHesap {
    private NotHesap() {
    }

    // vize %40, final %60
    public static double ortalama(int vize, int fin) {
        return vize * 0.4 + fin * 0.6;
    }

    public static String harfNotu(double ort) {
        if (ort >= 90) return "AA";
        if (ort >= 80) return "BA";
        if (ort >= 70) return "BB";
        if (ort >= 60) return "CB";
        if (ort >= 50) return "CC";
        return "FF";
    }
}
`,
    },
  },
  {
    id: "collections", title: "ArrayList ve HashMap", desc: "Listeler, sıralama, kelime sayma",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.*;

public class Main {
    public static void main(String[] args) {
        ArrayList<Integer> sayilar = new ArrayList<>(List.of(42, 7, 19, 3, 25));
        sayilar.add(11);
        Collections.sort(sayilar);
        System.out.println("Sıralı: " + sayilar);
        System.out.println("En büyük: " + Collections.max(sayilar));
        sayilar.removeIf(x -> x % 2 == 0);
        System.out.println("Tek sayılar: " + sayilar);

        String metin = "bir elma iki elma bir armut üç kiraz bir elma";
        Map<String, Integer> sayac = new HashMap<>();
        for (String kelime : metin.split(" ")) {
            sayac.merge(kelime, 1, Integer::sum);
        }

        // TreeMap anahtarları sıralı tutar
        for (Map.Entry<String, Integer> e : new TreeMap<>(sayac).entrySet()) {
            System.out.println(e.getKey() + " -> " + e.getValue());
        }
        System.out.println("elma kaç kez geçiyor? " + sayac.getOrDefault("elma", 0));
    }
}
`,
    },
  },
  {
    id: "inheritance", title: "Kalıtım", desc: "Soyut sınıf, alt sınıflar, çok biçimlilik",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Sekil> sekiller = List.of(new Daire(1.5), new Dikdortgen(3, 4), new Kare(2));

        Sekil enBuyuk = sekiller.get(0);
        for (Sekil s : sekiller) {
            System.out.println(s);            // her sınıfın kendi alan() ve cevre() metodu çalışır
            if (s.alan() > enBuyuk.alan()) {
                enBuyuk = s;
            }
        }
        System.out.println("Alanı en büyük: " + enBuyuk.getAd());

        Sekil s = sekiller.get(2);
        if (s instanceof Dikdortgen d) {
            System.out.println(s.getAd() + " bir dikdörtgendir, kenarları " + d.getEn() + " ve " + d.getBoy());
        }
    }
}
`,
      "Sekil.java": `public abstract class Sekil {
    private final String ad;

    protected Sekil(String ad) {
        this.ad = ad;
    }

    public String getAd() {
        return ad;
    }

    public abstract double alan();

    public abstract double cevre();

    @Override
    public String toString() {
        return String.format("%-10s alan = %6.2f   çevre = %6.2f", ad, alan(), cevre());
    }
}
`,
      "Daire.java": `public class Daire extends Sekil {
    private final double r;

    public Daire(double r) {
        super("Daire");
        this.r = r;
    }

    @Override
    public double alan() {
        return Math.PI * r * r;
    }

    @Override
    public double cevre() {
        return 2 * Math.PI * r;
    }
}
`,
      "Dikdortgen.java": `public class Dikdortgen extends Sekil {
    private final double en, boy;

    public Dikdortgen(double en, double boy) {
        this("Dikdörtgen", en, boy);
    }

    protected Dikdortgen(String ad, double en, double boy) {
        super(ad);
        this.en = en;
        this.boy = boy;
    }

    public double getEn() {
        return en;
    }

    public double getBoy() {
        return boy;
    }

    @Override
    public double alan() {
        return en * boy;
    }

    @Override
    public double cevre() {
        return 2 * (en + boy);
    }
}
`,
      "Kare.java": `public class Kare extends Dikdortgen {
    public Kare(double kenar) {
        super("Kare", kenar, kenar);
    }
}
`,
    },
  },
  {
    id: "exceptions", title: "İstisnalar", desc: "try/catch/finally, kendi istisna sınıfınız",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        Hesap hesap = new Hesap("Ali", 500);
        System.out.println(hesap.getSahip() + " hesabının bakiyesi: " + hesap.getBakiye() + " TL");

        while (true) {
            System.out.print("Çekilecek tutar (bitirmek için boş bırakın): ");
            if (!sc.hasNextLine()) {
                break;
            }
            String satir = sc.nextLine().trim();
            if (satir.isEmpty()) {
                break;
            }
            try {
                int tutar = Integer.parseInt(satir);
                hesap.paraCek(tutar);
                System.out.println("Tamam, kalan bakiye: " + hesap.getBakiye() + " TL");
            } catch (NumberFormatException e) {
                System.out.println("Bu bir tam sayı değil: " + satir);
            } catch (YetersizBakiyeException e) {
                System.out.println("Olmadı: " + e.getMessage());
            } catch (IllegalArgumentException e) {
                System.out.println("Geçersiz tutar: " + e.getMessage());
            } finally {
                System.out.println("---");
            }
        }
        System.out.println("Güle güle!");

        // Aşağıdaki satırın başındaki // işaretlerini silip tekrar çalıştırın:
        // yakalanmayan bir istisna programı durdurur.
        // int[] dizi = new int[3];
        // dizi[5] = 1;
    }
}
`,
      "Hesap.java": `public class Hesap {
    private final String sahip;
    private int bakiye;

    public Hesap(String sahip, int bakiye) {
        this.sahip = sahip;
        this.bakiye = bakiye;
    }

    public String getSahip() {
        return sahip;
    }

    public int getBakiye() {
        return bakiye;
    }

    public void paraCek(int tutar) throws YetersizBakiyeException {
        if (tutar <= 0) {
            throw new IllegalArgumentException("tutar sıfırdan büyük olmalı");
        }
        if (tutar > bakiye) {
            throw new YetersizBakiyeException(tutar - bakiye);
        }
        bakiye -= tutar;
    }
}
`,
      "YetersizBakiyeException.java": `public class YetersizBakiyeException extends Exception {
    private final int eksik;

    public YetersizBakiyeException(int eksik) {
        super("bakiye yetersiz, " + eksik + " TL eksik");
        this.eksik = eksik;
    }

    public int getEksik() {
        return eksik;
    }
}
`,
    },
  },
  {
    id: "threads", title: "Thread'ler ve ExecutorService", desc: "İş parçacıkları, havuz, Future",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws Exception {
        // 1) Kendi iş parçacığımız
        Thread arkaPlan = new Thread(() -> {
            for (int i = 1; i <= 3; i++) {
                System.out.println("arka plan: adım " + i);
                try {
                    Thread.sleep(200);
                } catch (InterruptedException e) {
                    return;
                }
            }
        });
        arkaPlan.start();
        System.out.println("main, arka plan iş parçacığını bekliyor...");
        arkaPlan.join();

        // 2) İş parçacığı havuzu: 1'den 1.000.000'a kadar olan sayıları dört parçada topla
        ExecutorService havuz = Executors.newFixedThreadPool(4);
        List<Future<Long>> sonuclar = new ArrayList<>();
        for (int p = 0; p < 4; p++) {
            sonuclar.add(havuz.submit(new ToplamGorevi(p * 250_000L + 1, (p + 1) * 250_000L)));
        }
        long toplam = 0;
        for (Future<Long> f : sonuclar) {
            toplam += f.get();          // sonuç hazır olana kadar bekler
        }
        System.out.println("Toplam: " + toplam);

        // 3) Ortak bir sayacı güvenle artırmak
        AtomicInteger sayac = new AtomicInteger();
        CountDownLatch bitti = new CountDownLatch(10);
        for (int i = 0; i < 10; i++) {
            havuz.execute(() -> {
                for (int k = 0; k < 1000; k++) {
                    sayac.incrementAndGet();
                }
                bitti.countDown();
            });
        }
        bitti.await();
        System.out.println("Sayaç: " + sayac.get());

        havuz.shutdown();
        havuz.awaitTermination(5, TimeUnit.SECONDS);
        System.out.println("Havuz kapandı.");
    }
}
`,
      "ToplamGorevi.java": `import java.util.concurrent.Callable;

// Bir aralıktaki sayıların toplamını hesaplayan görev
public class ToplamGorevi implements Callable<Long> {
    private final long bas, son;

    public ToplamGorevi(long bas, long son) {
        this.bas = bas;
        this.son = son;
    }

    @Override
    public Long call() {
        long toplam = 0;
        for (long i = bas; i <= son; i++) {
            toplam += i;
        }
        System.out.println(Thread.currentThread().getName() + ": " + bas + " - " + son + " bitti");
        return toplam;
    }
}
`,
    },
  },
];

const en = [
  {
    id: "hello", title: "Hello World", desc: "A first Java program",
    active: "Main.java",
    files: {
      "Main.java": `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello World!");

        String site = "compu.tr";
        int year = 2026;
        System.out.println("Java on " + site + ", " + year);

        for (int i = 1; i <= 5; i++) {
            System.out.println(i + " x " + i + " = " + (i * i));
        }
    }
}
`,
    },
  },
  {
    id: "scanner", title: "Input with Scanner", desc: "Reading a name and numbers from the console",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.Scanner;

// When the program waits for input, type in the console below and press Enter.
// Decimals follow the locale: 3.5 in English, 3,5 in Turkish
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("Your name: ");
        String name = sc.nextLine();

        System.out.print("How many grades? ");
        int n = sc.nextInt();

        double sum = 0;
        for (int i = 1; i <= n; i++) {
            System.out.print("Grade " + i + ": ");
            sum += sc.nextDouble();
        }

        System.out.println("Hello " + name + "!");
        if (n > 0) {
            System.out.printf("Your average: %.2f%n", sum / n);
        }
    }
}
`,
    },
  },
  {
    id: "packages", title: "Classes and packages", desc: "Several files, packages, imports",
    active: "com/example/Main.java",
    files: {
      "com/example/Main.java": `package com.example;

import com.example.model.Student;
import com.example.util.Grades;

import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Student> students = new ArrayList<>();
        students.add(new Student("Alice", 85, 92));
        students.add(new Student("Bob", 70, 64));
        students.add(new Student("Carol", 45, 58));

        for (Student s : students) {
            double avg = Grades.average(s.getMidterm(), s.getFinal());
            System.out.printf("%-6s average %5.1f  letter: %s%n", s.getName(), avg, Grades.letter(avg));
        }
        System.out.println("Students: " + Student.getCount());
    }
}
`,
      "com/example/model/Student.java": `package com.example.model;

public class Student {
    private static int count = 0;

    private final String name;
    private final int midterm;
    private final int fin;

    public Student(String name, int midterm, int fin) {
        this.name = name;
        this.midterm = midterm;
        this.fin = fin;
        count++;
    }

    public String getName() {
        return name;
    }

    public int getMidterm() {
        return midterm;
    }

    public int getFinal() {
        return fin;
    }

    public static int getCount() {
        return count;
    }

    @Override
    public String toString() {
        return name + " (" + midterm + ", " + fin + ")";
    }
}
`,
      "com/example/util/Grades.java": `package com.example.util;

public final class Grades {
    private Grades() {
    }

    // midterm 40%, final 60%
    public static double average(int midterm, int fin) {
        return midterm * 0.4 + fin * 0.6;
    }

    public static String letter(double avg) {
        if (avg >= 90) return "A";
        if (avg >= 80) return "B";
        if (avg >= 70) return "C";
        if (avg >= 60) return "D";
        return "F";
    }
}
`,
    },
  },
  {
    id: "collections", title: "ArrayList and HashMap", desc: "Lists, sorting, counting words",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.*;

public class Main {
    public static void main(String[] args) {
        ArrayList<Integer> numbers = new ArrayList<>(List.of(42, 7, 19, 3, 25));
        numbers.add(11);
        Collections.sort(numbers);
        System.out.println("Sorted: " + numbers);
        System.out.println("Largest: " + Collections.max(numbers));
        numbers.removeIf(x -> x % 2 == 0);
        System.out.println("Odd numbers: " + numbers);

        String text = "one apple two apples one pear three cherries one apple";
        Map<String, Integer> counts = new HashMap<>();
        for (String word : text.split(" ")) {
            counts.merge(word, 1, Integer::sum);
        }

        // a TreeMap keeps its keys sorted
        for (Map.Entry<String, Integer> e : new TreeMap<>(counts).entrySet()) {
            System.out.println(e.getKey() + " -> " + e.getValue());
        }
        System.out.println("How many times \\"apple\\"? " + counts.getOrDefault("apple", 0));
    }
}
`,
    },
  },
  {
    id: "inheritance", title: "Inheritance", desc: "Abstract class, subclasses, polymorphism",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Circle(1.5), new Rectangle(3, 4), new Square(2));

        Shape largest = shapes.get(0);
        for (Shape s : shapes) {
            System.out.println(s);            // each class's own area() and perimeter() runs
            if (s.area() > largest.area()) {
                largest = s;
            }
        }
        System.out.println("Largest area: " + largest.getName());

        Shape s = shapes.get(2);
        if (s instanceof Rectangle r) {
            System.out.println(s.getName() + " is a rectangle with sides " + r.getWidth() + " and " + r.getHeight());
        }
    }
}
`,
      "Shape.java": `public abstract class Shape {
    private final String name;

    protected Shape(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }

    public abstract double area();

    public abstract double perimeter();

    @Override
    public String toString() {
        return String.format("%-10s area = %6.2f   perimeter = %6.2f", name, area(), perimeter());
    }
}
`,
      "Circle.java": `public class Circle extends Shape {
    private final double r;

    public Circle(double r) {
        super("Circle");
        this.r = r;
    }

    @Override
    public double area() {
        return Math.PI * r * r;
    }

    @Override
    public double perimeter() {
        return 2 * Math.PI * r;
    }
}
`,
      "Rectangle.java": `public class Rectangle extends Shape {
    private final double width, height;

    public Rectangle(double width, double height) {
        this("Rectangle", width, height);
    }

    protected Rectangle(String name, double width, double height) {
        super(name);
        this.width = width;
        this.height = height;
    }

    public double getWidth() {
        return width;
    }

    public double getHeight() {
        return height;
    }

    @Override
    public double area() {
        return width * height;
    }

    @Override
    public double perimeter() {
        return 2 * (width + height);
    }
}
`,
      "Square.java": `public class Square extends Rectangle {
    public Square(double side) {
        super("Square", side, side);
    }
}
`,
    },
  },
  {
    id: "exceptions", title: "Exceptions", desc: "try/catch/finally, your own exception class",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        Account account = new Account("Alice", 500);
        System.out.println(account.getOwner() + "'s balance: " + account.getBalance());

        while (true) {
            System.out.print("Amount to withdraw (leave empty to finish): ");
            if (!sc.hasNextLine()) {
                break;
            }
            String line = sc.nextLine().trim();
            if (line.isEmpty()) {
                break;
            }
            try {
                int amount = Integer.parseInt(line);
                account.withdraw(amount);
                System.out.println("Done, balance left: " + account.getBalance());
            } catch (NumberFormatException e) {
                System.out.println("Not a whole number: " + line);
            } catch (InsufficientFundsException e) {
                System.out.println("Refused: " + e.getMessage());
            } catch (IllegalArgumentException e) {
                System.out.println("Invalid amount: " + e.getMessage());
            } finally {
                System.out.println("---");
            }
        }
        System.out.println("Goodbye!");

        // Remove the // at the start of the two lines below and run again:
        // an exception nobody catches stops the program.
        // int[] array = new int[3];
        // array[5] = 1;
    }
}
`,
      "Account.java": `public class Account {
    private final String owner;
    private int balance;

    public Account(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    public String getOwner() {
        return owner;
    }

    public int getBalance() {
        return balance;
    }

    public void withdraw(int amount) throws InsufficientFundsException {
        if (amount <= 0) {
            throw new IllegalArgumentException("the amount must be greater than zero");
        }
        if (amount > balance) {
            throw new InsufficientFundsException(amount - balance);
        }
        balance -= amount;
    }
}
`,
      "InsufficientFundsException.java": `public class InsufficientFundsException extends Exception {
    private final int missing;

    public InsufficientFundsException(int missing) {
        super("not enough money, " + missing + " missing");
        this.missing = missing;
    }

    public int getMissing() {
        return missing;
    }
}
`,
    },
  },
  {
    id: "threads", title: "Threads and ExecutorService", desc: "Threads, a thread pool, Future",
    active: "Main.java",
    files: {
      "Main.java": `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws Exception {
        // 1) Our own thread
        Thread background = new Thread(() -> {
            for (int i = 1; i <= 3; i++) {
                System.out.println("background: step " + i);
                try {
                    Thread.sleep(200);
                } catch (InterruptedException e) {
                    return;
                }
            }
        });
        background.start();
        System.out.println("main waits for the background thread...");
        background.join();

        // 2) A thread pool: add up 1 to 1,000,000 in four parts
        ExecutorService pool = Executors.newFixedThreadPool(4);
        List<Future<Long>> results = new ArrayList<>();
        for (int p = 0; p < 4; p++) {
            results.add(pool.submit(new SumTask(p * 250_000L + 1, (p + 1) * 250_000L)));
        }
        long total = 0;
        for (Future<Long> f : results) {
            total += f.get();           // waits until the result is ready
        }
        System.out.println("Total: " + total);

        // 3) A shared counter, updated safely
        AtomicInteger counter = new AtomicInteger();
        CountDownLatch done = new CountDownLatch(10);
        for (int i = 0; i < 10; i++) {
            pool.execute(() -> {
                for (int k = 0; k < 1000; k++) {
                    counter.incrementAndGet();
                }
                done.countDown();
            });
        }
        done.await();
        System.out.println("Counter: " + counter.get());

        pool.shutdown();
        pool.awaitTermination(5, TimeUnit.SECONDS);
        System.out.println("Pool closed.");
    }
}
`,
      "SumTask.java": `import java.util.concurrent.Callable;

// A task that adds up the numbers of a range
public class SumTask implements Callable<Long> {
    private final long from, to;

    public SumTask(long from, long to) {
        this.from = from;
        this.to = to;
    }

    @Override
    public Long call() {
        long sum = 0;
        for (long i = from; i <= to; i++) {
            sum += i;
        }
        System.out.println(Thread.currentThread().getName() + ": " + from + " - " + to + " done");
        return sum;
    }
}
`,
    },
  },
];

import { C_EXAMPLES } from "./examples-c.js";
import { SQL_EXAMPLES, sqlStarter } from "./examples-sql.js";
import { PY_EXAMPLES, pyStarter } from "./examples-py.js";

export const EXAMPLES = { java: { tr, en }, c: C_EXAMPLES, py: PY_EXAMPLES, sql: SQL_EXAMPLES };

// The files of a new empty project.
export function starter(lang, ui) {
  if (lang === "sql") return sqlStarter(ui);
  if (lang === "py") return pyStarter(ui);
  if (lang === "c") {
    return {
      active: "main.c",
      files: { "main.c": `#include <stdio.h>\n\nint main(void) {\n    printf("${ui === "en" ? "Hello World!" : "Merhaba Dünya!"}\\n");\n    return 0;\n}\n` },
    };
  }
  return {
    active: "Main.java",
    files: { "Main.java": `public class Main {\n    public static void main(String[] args) {\n        System.out.println("${ui === "en" ? "Hello World!" : "Merhaba Dünya!"}");\n    }\n}\n` },
  };
}
