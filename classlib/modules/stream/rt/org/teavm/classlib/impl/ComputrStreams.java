// compu.tr: the streams TeaVM's String, CharSequence and BufferedReader made with TeaVM's own stream
// implementation (now replaced by OpenJDK's java.util.stream), built as the JDK builds them. Kept in
// a class of its own because mixins cannot hold lambdas.
package org.teavm.classlib.impl;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.PrimitiveIterator;
import java.util.Spliterator;
import java.util.Spliterators;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;

public final class ComputrStreams {
    private ComputrStreams() {
    }

    public static IntStream chars(CharSequence s) {
        return IntStream.range(0, s.length()).map(s::charAt);
    }

    public static IntStream codePoints(CharSequence s) {
        PrimitiveIterator.OfInt it = new PrimitiveIterator.OfInt() {
            int i;

            @Override
            public boolean hasNext() {
                return i < s.length();
            }

            @Override
            public int nextInt() {
                if (i >= s.length()) {
                    throw new NoSuchElementException();
                }
                int cp = Character.codePointAt(s, i);
                i += Character.charCount(cp);
                return cp;
            }
        };
        return StreamSupport.intStream(Spliterators.spliteratorUnknownSize(it, Spliterator.ORDERED), false);
    }

    // String.lines(): split at \n, \r and \r\n; no empty last line
    public static Stream<String> lines(String s) {
        List<String> out = new ArrayList<>();
        int start = 0, n = s.length();
        for (int i = 0; i < n; i++) {
            char c = s.charAt(i);
            if (c == '\n' || c == '\r') {
                out.add(s.substring(start, i));
                if (c == '\r' && i + 1 < n && s.charAt(i + 1) == '\n') {
                    i++;
                }
                start = i + 1;
            }
        }
        if (start < n) {
            out.add(s.substring(start));
        }
        return out.stream();
    }

    // BufferedReader.lines() as in the JDK: lazy, IOException as UncheckedIOException
    public static Stream<String> lines(BufferedReader reader) {
        Iterator<String> it = new Iterator<>() {
            String next;

            @Override
            public boolean hasNext() {
                if (next != null) {
                    return true;
                }
                try {
                    next = reader.readLine();
                    return next != null;
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                }
            }

            @Override
            public String next() {
                if (next != null || hasNext()) {
                    String line = next;
                    next = null;
                    return line;
                }
                throw new NoSuchElementException();
            }
        };
        return StreamSupport.stream(Spliterators.spliteratorUnknownSize(it, Spliterator.ORDERED | Spliterator.NONNULL), false);
    }

    public static IntStream setBits(java.util.BitSet bits) {
        PrimitiveIterator.OfInt it = new PrimitiveIterator.OfInt() {
            int next = bits.nextSetBit(0);

            @Override
            public boolean hasNext() {
                return next >= 0;
            }

            @Override
            public int nextInt() {
                if (next < 0) {
                    throw new NoSuchElementException();
                }
                int i = next;
                next = i == Integer.MAX_VALUE ? -1 : bits.nextSetBit(i + 1);
                return i;
            }
        };
        return StreamSupport.intStream(Spliterators.spliterator(it, bits.cardinality(),
                Spliterator.ORDERED | Spliterator.DISTINCT | Spliterator.SORTED), false);
    }
}
