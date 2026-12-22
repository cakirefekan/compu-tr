// compu.tr: decodes the array constants that tools/ConstantArrays.java turned into strings (a large
// array initializer is one store instruction per element, which TeaVM's compiler is slow on).
// Values: chars 0..0x7FFF, 14 bits each, the top bit (0x4000) marks a following char; numbers are
// zigzag-encoded; the first value is the length.
package jdk.internal.computr;

public final class ArrayData {
    private ArrayData() {
    }

    private static final class Reader {
        final String s;
        int p;

        Reader(String s) {
            this.s = s;
        }

        long next() {
            long v = 0;
            int shift = 0;
            while (true) {
                int c = s.charAt(p++);
                v |= (long) (c & 0x3FFF) << shift;
                if ((c & 0x4000) == 0) {
                    return v;
                }
                shift += 14;
            }
        }

        long signed() {
            long v = next();
            return (v >>> 1) ^ -(v & 1);
        }
    }

    public static int[] ints(String data) {
        Reader r = new Reader(data);
        int[] a = new int[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = (int) r.signed();
        }
        return a;
    }

    public static short[] shorts(String data) {
        Reader r = new Reader(data);
        short[] a = new short[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = (short) r.signed();
        }
        return a;
    }

    public static char[] chars(String data) {
        Reader r = new Reader(data);
        char[] a = new char[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = (char) r.signed();
        }
        return a;
    }

    public static byte[] bytes(String data) {
        Reader r = new Reader(data);
        byte[] a = new byte[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = (byte) r.signed();
        }
        return a;
    }

    public static boolean[] booleans(String data) {
        Reader r = new Reader(data);
        boolean[] a = new boolean[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = r.signed() != 0;
        }
        return a;
    }

    public static long[] longs(String data) {
        Reader r = new Reader(data);
        long[] a = new long[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = r.signed();
        }
        return a;
    }

    public static float[] floats(String data) {
        Reader r = new Reader(data);
        float[] a = new float[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = Float.intBitsToFloat((int) r.signed());
        }
        return a;
    }

    public static double[] doubles(String data) {
        Reader r = new Reader(data);
        double[] a = new double[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            a[i] = Double.longBitsToDouble(r.signed());
        }
        return a;
    }

    public static String[] strings(String data) {
        Reader r = new Reader(data);
        String[] a = new String[(int) r.next()];
        for (int i = 0; i < a.length; i++) {
            int n = (int) r.next();
            if (n == 0) {
                continue;
            }
            char[] c = new char[n - 1];
            for (int k = 0; k < c.length; k++) {
                c[k] = (char) r.next();
            }
            a[i] = new String(c);
        }
        return a;
    }

    // target[i] = constants[k - 1] for the i-th code k (0: null)
    public static Object[] pick(Object[] target, Object[] constants, String data) {
        Reader r = new Reader(data);
        int n = (int) r.next();
        for (int i = 0; i < n; i++) {
            int k = (int) r.next();
            target[i] = k == 0 ? null : constants[k - 1];
        }
        return target;
    }
}
