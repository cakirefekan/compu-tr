// compu.tr: Arrays.stream, Arrays.spliterator and Arrays.parallelSort as in OpenJDK 25 (the sorts
// run on one thread here, with the same result).
package org.teavm.classlib.java.util;

import java.util.Comparator;
import java.util.Spliterator;
import java.util.Spliterators;
import java.util.stream.DoubleStream;
import java.util.stream.IntStream;
import java.util.stream.LongStream;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;

final class TArrays__Mixin {
    public static <T> Spliterator<T> spliterator(T[] array) {
        return Spliterators.spliterator(array, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static <T> Spliterator<T> spliterator(T[] array, int from, int to) {
        return Spliterators.spliterator(array, from, to, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static Spliterator.OfInt spliterator(int[] array) {
        return Spliterators.spliterator(array, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static Spliterator.OfInt spliterator(int[] array, int from, int to) {
        return Spliterators.spliterator(array, from, to, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static Spliterator.OfLong spliterator(long[] array) {
        return Spliterators.spliterator(array, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static Spliterator.OfLong spliterator(long[] array, int from, int to) {
        return Spliterators.spliterator(array, from, to, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static Spliterator.OfDouble spliterator(double[] array) {
        return Spliterators.spliterator(array, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static Spliterator.OfDouble spliterator(double[] array, int from, int to) {
        return Spliterators.spliterator(array, from, to, Spliterator.ORDERED | Spliterator.IMMUTABLE);
    }

    public static <T> Stream<T> stream(T[] array) {
        return StreamSupport.stream(spliterator(array, 0, array.length), false);
    }

    public static <T> Stream<T> stream(T[] array, int from, int to) {
        return StreamSupport.stream(spliterator(array, from, to), false);
    }

    public static IntStream stream(int[] array) {
        return StreamSupport.intStream(spliterator(array, 0, array.length), false);
    }

    public static IntStream stream(int[] array, int from, int to) {
        return StreamSupport.intStream(spliterator(array, from, to), false);
    }

    public static LongStream stream(long[] array) {
        return StreamSupport.longStream(spliterator(array, 0, array.length), false);
    }

    public static LongStream stream(long[] array, int from, int to) {
        return StreamSupport.longStream(spliterator(array, from, to), false);
    }

    public static DoubleStream stream(double[] array) {
        return StreamSupport.doubleStream(spliterator(array, 0, array.length), false);
    }

    public static DoubleStream stream(double[] array, int from, int to) {
        return StreamSupport.doubleStream(spliterator(array, from, to), false);
    }

    public static void parallelSort(byte[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(byte[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static void parallelSort(char[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(char[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static void parallelSort(short[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(short[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static void parallelSort(int[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(int[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static void parallelSort(long[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(long[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static void parallelSort(float[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(float[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static void parallelSort(double[] a) {
        java.util.Arrays.sort(a);
    }

    public static void parallelSort(double[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static <T extends Comparable<? super T>> void parallelSort(T[] a) {
        java.util.Arrays.sort(a);
    }

    public static <T extends Comparable<? super T>> void parallelSort(T[] a, int from, int to) {
        java.util.Arrays.sort(a, from, to);
    }

    public static <T> void parallelSort(T[] a, Comparator<? super T> c) {
        java.util.Arrays.sort(a, c);
    }

    public static <T> void parallelSort(T[] a, int from, int to, Comparator<? super T> c) {
        java.util.Arrays.sort(a, from, to, c);
    }
}
