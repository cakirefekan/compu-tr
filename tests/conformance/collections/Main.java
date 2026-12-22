import java.util.*;
import java.util.stream.*;

public class Main {
    static String cls(Object o) { return o.getClass().getSimpleName(); }

    public static void main(String[] args) {
        List<Integer> base = new ArrayList<>(List.of(5, 3, 9, 1, 7, 3));
        List<Integer> un = Collections.unmodifiableList(base);
        System.out.println(cls(un) + " " + cls(Collections.unmodifiableList(new LinkedList<>(base))) + " " + cls(Collections.unmodifiableSet(new HashSet<>(base)))
            + " " + cls(Collections.unmodifiableMap(new HashMap<>())) + " " + cls(Collections.synchronizedList(base)) + " " + cls(Collections.emptyList())
            + " " + cls(Collections.singletonList(1)) + " " + cls(Collections.nCopies(3, "a")) + " " + cls(Collections.checkedList(base, Integer.class)));
        try { un.add(1); } catch (UnsupportedOperationException e) { System.out.println("UOE " + e.getMessage()); }
        List<Integer> s = new ArrayList<>(base);
        Collections.sort(s);
        System.out.println(s + " max=" + Collections.max(s) + " min=" + Collections.min(s, Collections.reverseOrder()) + " freq3=" + Collections.frequency(s, 3) + " bs7=" + Collections.binarySearch(s, 7));
        Collections.reverse(s); System.out.println(s);
        Collections.rotate(s, 2); System.out.println(s);
        Collections.swap(s, 0, 5); System.out.println(s);
        Collections.shuffle(s, new Random(42)); System.out.println(s);
        s.sort(Collections.reverseOrder(Comparator.<Integer>naturalOrder())); System.out.println(s);
        List<String> f = new ArrayList<>(Collections.nCopies(4, "x")); Collections.fill(f, "y"); System.out.println(f + " " + Collections.nCopies(3, "ab"));
        System.out.println(Collections.disjoint(List.of(1, 2), List.of(3)) + " " + Collections.indexOfSubList(List.of(1, 2, 3, 2, 3), List.of(2, 3)) + " " + Collections.lastIndexOfSubList(List.of(1, 2, 3, 2, 3), List.of(2, 3)));
        List<Integer> dst = new ArrayList<>(List.of(0, 0, 0, 0)); Collections.copy(dst, List.of(8, 9)); System.out.println(dst);
        List<String> raw = Collections.checkedList(new ArrayList<>(), String.class);
        try { ((List) raw).add(1); } catch (ClassCastException e) { System.out.println("CCE " + e.getMessage()); }
        System.out.println(Collections.emptyMap() + " " + Collections.singletonMap("k", 1) + " " + Collections.singleton(7) + " " + Collections.emptySet().size());
        Deque<Integer> dq = new ArrayDeque<>(List.of(1, 2, 3)); Queue<Integer> lifo = Collections.asLifoQueue(dq); lifo.offer(0); System.out.println(dq);
        Set<String> fromMap = Collections.newSetFromMap(new LinkedHashMap<>()); fromMap.add("b"); fromMap.add("a"); System.out.println(fromMap);
        List<Integer> addAll = new ArrayList<>(); Collections.addAll(addAll, 4, 5, 6); System.out.println(addAll + " " + Collections.list(Collections.enumeration(addAll)));
        Map<String, Integer> tm = new TreeMap<>(Map.of("b", 2, "a", 1, "c", 3));
        System.out.println(Collections.unmodifiableSortedMap((SortedMap<String, Integer>) tm).headMap("c") + " " + Collections.unmodifiableNavigableMap((NavigableMap<String, Integer>) tm).descendingMap());
        System.out.println(Collections.unmodifiableSequencedCollection(new ArrayList<>(List.of(1, 2, 3))).reversed() + " " + un.equals(base) + " " + un.hashCode() + " " + Collections.emptyList().equals(List.of()));
        LinkedList<Integer> ll = new LinkedList<>(List.of(4, 2, 8, 6)); Collections.sort(ll); ll.sort(null); System.out.println(ll);
        List<Integer> sub = new ArrayList<>(List.of(9, 8, 7, 6, 5)).subList(1, 4); Collections.sort(sub); System.out.println(sub);
        Random r = new Random(42); System.out.println(r.nextInt(100) + " " + r.nextInt() + " " + r.nextLong() + " " + r.nextDouble() + " " + r.nextBoolean() + " " + r.nextGaussian() + " " + r.ints(3, 0, 10).boxed().toList());
        // List.sort of a list without its own sort, together with a stream that sorts into an ArrayDeque
        // (TeaVM once inlined List.sort into code that ran past the end of its array here)
        List<Integer> asl = Arrays.asList(4, 2, 8); asl.sort(Comparator.reverseOrder());
        System.out.println(asl + " " + Stream.of("b", "a", "c", "a").distinct().sorted().collect(Collectors.toCollection(ArrayDeque::new)));
        System.out.println(Collections.unmodifiableCollection(base).stream().mapToInt(Integer::intValue).sum() + " " + Collections.synchronizedMap(new TreeMap<>(tm)));
    }
}
