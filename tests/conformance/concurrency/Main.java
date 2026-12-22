import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.concurrent.locks.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) throws Exception {
        // executor + futures
        ExecutorService pool = Executors.newFixedThreadPool(4);
        List<Future<Integer>> fs = new ArrayList<>();
        for (int i = 1; i <= 10; i++) {
            final int n = i;
            fs.add(pool.submit(() -> { Thread.sleep(5); return n * n; }));
        }
        int sum = 0;
        for (Future<Integer> f : fs) sum += f.get();
        System.out.println("squares: " + sum);
        List<Callable<String>> tasks = List.of(() -> "a", () -> "b", () -> "c");
        System.out.println("invokeAll: " + pool.invokeAll(tasks).stream().map(f -> { try { return f.get(); } catch (Exception e) { return "!"; } }).collect(Collectors.joining()));
        pool.shutdown();
        System.out.println("terminated: " + pool.awaitTermination(5, TimeUnit.SECONDS));

        // atomics and adders across threads
        AtomicInteger ai = new AtomicInteger();
        LongAdder adder = new LongAdder();
        ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();
        CountDownLatch done = new CountDownLatch(4);
        for (int t = 0; t < 4; t++) {
            final int id = t;
            new Thread(() -> {
                for (int i = 0; i < 1000; i++) {
                    ai.incrementAndGet();
                    adder.increment();
                    counts.merge("k" + (i % 3), 1, Integer::sum);
                }
                done.countDown();
            }, "worker-" + id).start();
        }
        done.await();
        System.out.println("atomic=" + ai.get() + " adder=" + adder.sum() + " map=" + new TreeMap<>(counts));

        // lock + condition: bounded buffer
        ReentrantLock lock = new ReentrantLock();
        Condition notEmpty = lock.newCondition();
        Deque<Integer> buf = new ArrayDeque<>();
        int[] got = new int[1];
        Thread consumer = new Thread(() -> {
            for (int i = 0; i < 5; i++) {
                lock.lock();
                try {
                    while (buf.isEmpty()) notEmpty.await();
                    got[0] += buf.poll();
                } catch (InterruptedException e) {
                    return;
                } finally {
                    lock.unlock();
                }
            }
        });
        consumer.start();
        for (int i = 1; i <= 5; i++) {
            lock.lock();
            try { buf.add(i * 10); notEmpty.signal(); } finally { lock.unlock(); }
            Thread.sleep(2);
        }
        consumer.join();
        System.out.println("consumed: " + got[0]);

        // blocking queue producer/consumer
        BlockingQueue<String> q = new LinkedBlockingQueue<>(2);
        Thread producer = new Thread(() -> {
            try { for (String s : List.of("x", "y", "z", "END")) q.put(s); } catch (InterruptedException e) { }
        });
        producer.start();
        StringBuilder sb = new StringBuilder();
        for (String s; !(s = q.take()).equals("END"); ) sb.append(s);
        System.out.println("queue: " + sb);

        // semaphore
        Semaphore sem = new Semaphore(2);
        AtomicInteger maxIn = new AtomicInteger(), in = new AtomicInteger();
        ExecutorService p2 = Executors.newCachedThreadPool();
        for (int i = 0; i < 6; i++) {
            p2.execute(() -> {
                try {
                    sem.acquire();
                    int now = in.incrementAndGet();
                    maxIn.accumulateAndGet(now, Math::max);
                    Thread.sleep(3);
                    in.decrementAndGet();
                    sem.release();
                } catch (InterruptedException e) { }
            });
        }
        p2.shutdown();
        p2.awaitTermination(5, TimeUnit.SECONDS);
        System.out.println("semaphore max inside: " + maxIn.get());

        // CompletableFuture
        CompletableFuture<Integer> a = CompletableFuture.supplyAsync(() -> 20);
        CompletableFuture<Integer> b = CompletableFuture.supplyAsync(() -> 22);
        System.out.println("cf: " + a.thenCombine(b, Integer::sum).thenApply(x -> "answer=" + x).get(5, TimeUnit.SECONDS));
        System.out.println("cf exc: " + CompletableFuture.supplyAsync(() -> { throw new IllegalStateException("boom"); })
                .exceptionally(e -> e.getClass().getSimpleName() + ":" + e.getCause().getMessage()).join());

        // scheduled executor
        ScheduledExecutorService ses = Executors.newScheduledThreadPool(1);
        long t0 = System.nanoTime();
        ScheduledFuture<String> sf = ses.schedule(() -> "late", 30, TimeUnit.MILLISECONDS);
        System.out.println("scheduled: " + sf.get() + " waited>=30ms: " + ((System.nanoTime() - t0) >= 30_000_000L));
        ses.shutdownNow();

        // CyclicBarrier, Phaser, Exchanger
        CyclicBarrier barrier = new CyclicBarrier(3, () -> System.out.println("barrier tripped"));
        Thread[] ts = new Thread[3];
        for (int i = 0; i < 3; i++) { ts[i] = new Thread(() -> { try { barrier.await(); } catch (Exception e) { } }); ts[i].start(); }
        for (Thread t : ts) t.join();
        Exchanger<String> ex = new Exchanger<>();
        String[] other = new String[1];
        Thread et = new Thread(() -> { try { other[0] = ex.exchange("from-thread"); } catch (InterruptedException e) { } });
        et.start();
        String mine = ex.exchange("from-main");
        et.join();
        System.out.println("exchanged: " + mine + " / " + other[0]);

        // ForkJoin
        class Sum extends RecursiveTask<Long> {
            final int lo, hi;
            Sum(int lo, int hi) { this.lo = lo; this.hi = hi; }
            protected Long compute() {
                if (hi - lo <= 1000) { long s = 0; for (int i = lo; i < hi; i++) s += i; return s; }
                int mid = (lo + hi) >>> 1;
                Sum l = new Sum(lo, mid); l.fork();
                return new Sum(mid, hi).compute() + l.join();
            }
        }
        System.out.println("forkjoin: " + new ForkJoinPool(2).invoke(new Sum(0, 100_000)));
        System.out.println("state: " + new Thread(() -> { }).getState() + " " + Thread.currentThread().getState());
    }
}
