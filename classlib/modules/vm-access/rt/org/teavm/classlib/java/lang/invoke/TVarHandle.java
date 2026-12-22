// compu.tr: java.lang.invoke.VarHandle for TeaVM (which has none). OpenJDK code calls a VarHandle's
// signature-polymorphic methods (compareAndSet, getAndAdd, ...); tools/MemoryAccess.java turns
// each such call into one of the typed methods below, on a carrier: int (also boolean, byte,
// short, char, and float as its bits), long (also double as its bits) or Object. A handle is a
// field (FieldHandle) or an array element (ArrayHandle); c is the object (null for a static field
// or the array), i the array index.
//
// TeaVM's threads switch only where a thread blocks, so each method here, a read followed by a
// write, is atomic; the memory-order variants (plain, opaque, acquire, release, volatile) are the
// same.
package org.teavm.classlib.java.lang.invoke;

public abstract class TVarHandle {
    TVarHandle() {
    }

    public abstract int getInt(Object c, int i);

    public abstract void setInt(Object c, int i, int v);

    public abstract long getLong(Object c, int i);

    public abstract void setLong(Object c, int i, long v);

    public abstract Object getRef(Object c, int i);

    public abstract void setRef(Object c, int i, Object v);

    public boolean casInt(Object c, int i, int expected, int value) {
        if (getInt(c, i) != expected) {
            return false;
        }
        setInt(c, i, value);
        return true;
    }

    public int caxInt(Object c, int i, int expected, int value) {
        int old = getInt(c, i);
        if (old == expected) {
            setInt(c, i, value);
        }
        return old;
    }

    public int getAndSetInt(Object c, int i, int value) {
        int old = getInt(c, i);
        setInt(c, i, value);
        return old;
    }

    public int getAndAddInt(Object c, int i, int delta) {
        int old = getInt(c, i);
        setInt(c, i, old + delta);
        return old;
    }

    public int getAndBitwiseOrInt(Object c, int i, int bits) {
        int old = getInt(c, i);
        setInt(c, i, old | bits);
        return old;
    }

    public int getAndBitwiseAndInt(Object c, int i, int bits) {
        int old = getInt(c, i);
        setInt(c, i, old & bits);
        return old;
    }

    public int getAndBitwiseXorInt(Object c, int i, int bits) {
        int old = getInt(c, i);
        setInt(c, i, old ^ bits);
        return old;
    }

    public int getAndAddFloatBits(Object c, int i, int deltaBits) {
        int old = getInt(c, i);
        setInt(c, i, Float.floatToRawIntBits(Float.intBitsToFloat(old) + Float.intBitsToFloat(deltaBits)));
        return old;
    }

    public boolean casLong(Object c, int i, long expected, long value) {
        if (getLong(c, i) != expected) {
            return false;
        }
        setLong(c, i, value);
        return true;
    }

    public long caxLong(Object c, int i, long expected, long value) {
        long old = getLong(c, i);
        if (old == expected) {
            setLong(c, i, value);
        }
        return old;
    }

    public long getAndSetLong(Object c, int i, long value) {
        long old = getLong(c, i);
        setLong(c, i, value);
        return old;
    }

    public long getAndAddLong(Object c, int i, long delta) {
        long old = getLong(c, i);
        setLong(c, i, old + delta);
        return old;
    }

    public long getAndBitwiseOrLong(Object c, int i, long bits) {
        long old = getLong(c, i);
        setLong(c, i, old | bits);
        return old;
    }

    public long getAndBitwiseAndLong(Object c, int i, long bits) {
        long old = getLong(c, i);
        setLong(c, i, old & bits);
        return old;
    }

    public long getAndBitwiseXorLong(Object c, int i, long bits) {
        long old = getLong(c, i);
        setLong(c, i, old ^ bits);
        return old;
    }

    public long getAndAddDoubleBits(Object c, int i, long deltaBits) {
        long old = getLong(c, i);
        setLong(c, i, Double.doubleToRawLongBits(Double.longBitsToDouble(old) + Double.longBitsToDouble(deltaBits)));
        return old;
    }

    public boolean casRef(Object c, int i, Object expected, Object value) {
        if (getRef(c, i) != expected) {
            return false;
        }
        setRef(c, i, value);
        return true;
    }

    public Object caxRef(Object c, int i, Object expected, Object value) {
        Object old = getRef(c, i);
        if (old == expected) {
            setRef(c, i, value);
        }
        return old;
    }

    public Object getAndSetRef(Object c, int i, Object value) {
        Object old = getRef(c, i);
        setRef(c, i, value);
        return old;
    }

    // fences order memory between real processors; TeaVM runs one thread at a time
    public static void fullFence() {
    }

    public static void acquireFence() {
    }

    public static void releaseFence() {
    }

    public static void loadLoadFence() {
    }

    public static void storeStoreFence() {
    }
}
