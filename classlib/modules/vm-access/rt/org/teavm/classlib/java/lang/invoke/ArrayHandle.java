// compu.tr: a VarHandle on the elements of an array (MethodHandles.arrayElementVarHandle).
// Values travel as int (boolean, byte, short, char, float bits), long (double bits) or Object.
package org.teavm.classlib.java.lang.invoke;

public final class ArrayHandle extends TVarHandle {
    private final Class<?> arrayClass;

    public ArrayHandle(Class<?> arrayClass) {
        if (!arrayClass.isArray()) {
            throw new IllegalArgumentException("not an array class: " + arrayClass.getName());
        }
        this.arrayClass = arrayClass;
    }

    private Object check(Object c) {
        return arrayClass.cast(java.util.Objects.requireNonNull(c));
    }

    @Override
    public int getInt(Object c, int i) {
        Object a = check(c);
        if (a instanceof int[] x) {
            return x[i];
        } else if (a instanceof boolean[] x) {
            return x[i] ? 1 : 0;
        } else if (a instanceof byte[] x) {
            return x[i];
        } else if (a instanceof short[] x) {
            return x[i];
        } else if (a instanceof char[] x) {
            return x[i];
        } else if (a instanceof float[] x) {
            return Float.floatToRawIntBits(x[i]);
        }
        throw new UnsupportedOperationException(arrayClass.getName());
    }

    @Override
    public void setInt(Object c, int i, int v) {
        Object a = check(c);
        if (a instanceof int[] x) {
            x[i] = v;
        } else if (a instanceof boolean[] x) {
            x[i] = v != 0;
        } else if (a instanceof byte[] x) {
            x[i] = (byte) v;
        } else if (a instanceof short[] x) {
            x[i] = (short) v;
        } else if (a instanceof char[] x) {
            x[i] = (char) v;
        } else if (a instanceof float[] x) {
            x[i] = Float.intBitsToFloat(v);
        } else {
            throw new UnsupportedOperationException(arrayClass.getName());
        }
    }

    @Override
    public long getLong(Object c, int i) {
        Object a = check(c);
        if (a instanceof long[] x) {
            return x[i];
        } else if (a instanceof double[] x) {
            return Double.doubleToRawLongBits(x[i]);
        }
        throw new UnsupportedOperationException(arrayClass.getName());
    }

    @Override
    public void setLong(Object c, int i, long v) {
        Object a = check(c);
        if (a instanceof long[] x) {
            x[i] = v;
        } else if (a instanceof double[] x) {
            x[i] = Double.longBitsToDouble(v);
        } else {
            throw new UnsupportedOperationException(arrayClass.getName());
        }
    }

    @Override
    public Object getRef(Object c, int i) {
        return ((Object[]) check(c))[i];
    }

    @Override
    public void setRef(Object c, int i, Object v) {
        Object[] a = (Object[]) check(c);
        if (v != null && !a.getClass().getComponentType().isInstance(v)) {
            throw new ClassCastException(v.getClass().getName());
        }
        a[i] = v;
    }
}
