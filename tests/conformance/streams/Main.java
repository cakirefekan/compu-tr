import java.io.*;
import java.util.*;
import java.util.function.*;
import java.util.stream.*;

public class Main {
    record Person(String name, String city, int age) { }

    static void p(Object o) {
        System.out.println(o);
    }

    public static void main(String[] args) throws Exception {
        List<Person> people = List.of(new Person("Ali", "Ankara", 30), new Person("Ayşe", "İzmir", 25),
                new Person("Can", "Ankara", 41), new Person("Deniz", "Bursa", 25), new Person("Ece", "İzmir", 35));
        p(people.stream().filter(p -> p.age() > 28).map(Person::name).collect(Collectors.joining(", ", "[", "]")));
        p(people.stream().collect(Collectors.groupingBy(Person::city, TreeMap::new, Collectors.counting())));
        p(people.stream().collect(Collectors.groupingBy(Person::age, TreeMap::new, Collectors.mapping(Person::name, Collectors.toList()))));
        p(people.stream().collect(Collectors.partitioningBy(p -> p.age() >= 30, Collectors.averagingInt(Person::age))));
        p(people.stream().mapToInt(Person::age).summaryStatistics());
        p(people.stream().sorted(Comparator.comparing(Person::city).thenComparing(Person::age, Comparator.reverseOrder())).map(Person::name).toList());
        p(people.stream().collect(Collectors.toMap(Person::name, Person::age, Integer::sum, LinkedHashMap::new)));
        p(people.stream().max(Comparator.comparingInt(Person::age)).map(Person::name).orElse("-"));
        p(IntStream.rangeClosed(1, 10).filter(i -> i % 2 == 0).boxed().collect(Collectors.toList()) + " " + IntStream.of(3, 1, 2).sorted().mapToObj(Integer::toString).collect(Collectors.joining("")));
        p(Stream.iterate(1, x -> x * 3).limit(6).reduce(0, Integer::sum) + " " + Stream.iterate(1, x -> x < 100, x -> x * 2).toList());
        p(Stream.of("b", "a", "c", "a").distinct().sorted().collect(Collectors.toCollection(ArrayDeque::new)));
        p(Stream.of(List.of(1, 2), List.of(3), List.<Integer>of()).flatMap(List::stream).map(x -> x * x).toList());
        p(Stream.of(1, 2, 3, 4).<String>mapMulti((x, sink) -> { if (x % 2 == 0) { sink.accept("e" + x); sink.accept("E" + x); } }).toList());
        p(Stream.of(1, 2, 3, 4, 5, 1).takeWhile(x -> x < 4).toList() + " " + Stream.of(1, 2, 3, 4, 5, 1).dropWhile(x -> x < 4).toList());
        p(Arrays.stream(new int[] {5, 3, 8}).map(x -> x * 2).sum() + " " + Arrays.stream(new double[] {1.5, 2.5}).average().getAsDouble()
                + " " + LongStream.range(1, 21).reduce(1, (a, b) -> a * b));
        p("hello".chars().mapToObj(c -> String.valueOf((char) c)).collect(Collectors.joining("-")) + " " + "a😀b".codePoints().count()
                + " " + "x\ny\r\nz\n".lines().toList());
        p(new BufferedReader(new StringReader("bir\niki\nüç")).lines().map(String::toUpperCase).toList());
        p(IntStream.range(0, 1000).parallel().filter(i -> i % 7 == 0).sum() + " " + people.parallelStream().map(Person::age).reduce(0, Integer::sum));
        p(Stream.of(1, 2, 3, 4, 5, 6, 7).gather(Gatherers.windowFixed(3)).toList() + " " + Stream.of(1, 2, 3, 4).gather(Gatherers.scan(() -> 0, Integer::sum)).toList());
        p(Stream.of("x", "yy", "zzz").collect(Collectors.teeing(Collectors.counting(), Collectors.summingInt(String::length), (c, s) -> c + "/" + s)));
        p(new StringJoiner(", ", "{", "}").add("a").add("b").setEmptyValue("EMPTY") + " " + new StringJoiner("-").setEmptyValue("bos"));
        BitSet bs = new BitSet(); bs.set(1); bs.set(5); bs.set(64);
        p(bs.stream().boxed().toList() + " " + Stream.of(1, 2, 3).toList().size());
        try { Stream.of(1).toList().add(2); } catch (UnsupportedOperationException e) { p("toList is unmodifiable"); }
        Stream<Integer> s = Stream.of(1, 2);
        s.count();
        try { s.count(); } catch (IllegalStateException e) { p(e.getMessage()); }
        p(Stream.generate(new Random(42)::nextInt).limit(3).map(x -> x % 100).toList());
        p(Collectors.toList().characteristics() + " " + Stream.of(3, 1, 2).sorted(Comparator.reverseOrder()).findFirst().get());
    }
}
