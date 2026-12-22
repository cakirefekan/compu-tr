// compu.tr: Class.getGenericInterfaces (TeaVM keeps no generic signatures, so the interfaces come
// back as their classes, as the JDK does for interfaces that are not generic),
// Class.descriptorString (Java 12), and getSimpleName as the JDK gives it (TeaVM's failed with a
// NullPointerException on local and anonymous classes): an array's is its component's with "[]",
// a nested or local class's is its name after the last "$" without the leading digits of a local
// class, an anonymous class's is empty.
package org.teavm.classlib.java.lang;

final class TClass__Mixin {
    public java.lang.reflect.Type[] getGenericInterfaces() {
        Class<?>[] itf = ((Class<?>) (Object) this).getInterfaces();
        java.lang.reflect.Type[] out = new java.lang.reflect.Type[itf.length];
        for (int i = 0; i < itf.length; i++) {
            out[i] = itf[i];
        }
        return out;
    }

    public String descriptorString() {
        Class<?> c = (Class<?>) (Object) this;
        if (c.isPrimitive()) {
            if (c == int.class) {
                return "I";
            } else if (c == long.class) {
                return "J";
            } else if (c == boolean.class) {
                return "Z";
            } else if (c == byte.class) {
                return "B";
            } else if (c == short.class) {
                return "S";
            } else if (c == char.class) {
                return "C";
            } else if (c == float.class) {
                return "F";
            } else if (c == double.class) {
                return "D";
            }
            return "V";
        }
        if (c.isArray()) {
            return "[" + c.getComponentType().descriptorString();
        }
        return "L" + c.getName().replace('.', '/') + ";";
    }

    public String getSimpleName$orig() {
        return null;
    }

    // TeaVM's own answer first (it also keeps the class metadata TeaVM's start-up code fills in);
    // where it fails or is empty (TeaVM gives "" for the library's nested classes), the JDK's rule
    public String getSimpleName() {
        try {
            String own = getSimpleName$orig();
            if (own != null && !own.isEmpty()) {
                return own;
            }
        } catch (RuntimeException e) {
            // local and anonymous classes: computed below
        }
        Class<?> c = (Class<?>) (Object) this;
        if (c.isArray()) {
            return c.getComponentType().getSimpleName() + "[]";
        }
        String n = c.getName();
        n = n.substring(n.lastIndexOf('.') + 1);
        int dollar = n.lastIndexOf('$');
        if (dollar >= 0) {
            n = n.substring(dollar + 1);
            int i = 0;
            while (i < n.length() && n.charAt(i) >= '0' && n.charAt(i) <= '9') {
                i++;
            }
            n = n.substring(i);
        }
        return n;
    }
}
