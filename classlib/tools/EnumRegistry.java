// compu.tr classlib tool (JDK 25, java.lang.classfile): a registry of the enums of the ported
// classes, so that EnumMap and EnumSet find their constants without TeaVM's analysis of which enum
// classes reach getEnumConstants, which misses some of the library's own (an EnumMap over
// java.util.stream.StreamOpFlag.Type got no constants, and every stream failed).
//
//   java EnumRegistry.java <classesDir> <outDir>
//
// Writes org/teavm/classlib/jdk/internal/computr/EnumRegistry.class:
//   static Enum[] constants(Class c): c.values() for an enum of classesDir, else null;
//   static Enum[] constantsOf(Class c): the same, else TeaVM's GenericEnumSet.getConstants(c).
// Classes are named by their Java names (the registry is outside TeaVM's substitution).
import java.lang.classfile.*;
import java.lang.constant.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class EnumRegistry {
    static String javaName(String internal) {
        if (!internal.startsWith("org/teavm/classlib/java")) return internal;
        String rest = internal.substring("org/teavm/classlib/".length());
        int dollar = rest.indexOf('$');
        int slash = rest.lastIndexOf('/', dollar < 0 ? rest.length() : dollar);
        return rest.charAt(slash + 1) == 'T' ? rest.substring(0, slash + 1) + rest.substring(slash + 2) : rest;
    }

    public static void main(String[] args) throws Exception {
        List<ClassDesc> enums = new ArrayList<>();
        try (Stream<Path> s = Files.walk(Path.of(args[0]))) {
            for (Path p : (Iterable<Path>) s.filter(f -> f.toString().endsWith(".class")).sorted()::iterator) {
                ClassModel m = ClassFile.of().parse(Files.readAllBytes(p));
                boolean isEnum = (m.flags().flagsMask() & ClassFile.ACC_ENUM) != 0
                        && m.superclass().map(e -> javaName(e.asInternalName()).equals("java/lang/Enum")).orElse(false);
                boolean hasValues = m.methods().stream().anyMatch(mm -> mm.methodName().equalsString("values")
                        && (mm.flags().flagsMask() & ClassFile.ACC_STATIC) != 0);
                if (isEnum && hasValues) enums.add(ClassDesc.ofInternalName(javaName(m.thisClass().asInternalName())));
            }
        }
        ClassDesc self = ClassDesc.of("org.teavm.classlib.jdk.internal.computr.EnumRegistry");
        ClassDesc enumArray = ClassDesc.of("java.lang.Enum").arrayType();
        byte[] b = ClassFile.of().build(self, cb -> {
            cb.withFlags(ClassFile.ACC_PUBLIC | ClassFile.ACC_FINAL);
            // (by the class's Java name: a class can reach here under either of the two names TeaVM
            // gives it, and the two class objects are not always the same)
            cb.withMethodBody("constants", MethodTypeDesc.of(enumArray, ConstantDescs.CD_Class), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, code -> {
                code.aload(0).invokevirtual(ConstantDescs.CD_Class, "getName", MethodTypeDesc.of(ConstantDescs.CD_String)).astore(1);
                for (ClassDesc e : enums) {
                    Label next = code.newLabel();
                    String ds = e.descriptorString();
                    code.ldc(ds.substring(1, ds.length() - 1).replace('/', '.')).aload(1)
                            .invokevirtual(ConstantDescs.CD_String, "equals", MethodTypeDesc.of(ConstantDescs.CD_boolean, ConstantDescs.CD_Object)).ifeq(next);
                    code.invokestatic(e, "values", MethodTypeDesc.of(e.arrayType())).areturn();
                    code.labelBinding(next);
                }
                code.aconst_null().areturn();
            });
            // static Enum[] constantsOf(Class c): the registry, else TeaVM's own lookup; calls of
            // TeaVM's GenericEnumSet.getConstants in the library are pointed here
            // (module enum-registry, libraryRetarget)
            cb.withMethodBody("constantsOf", MethodTypeDesc.of(enumArray, ConstantDescs.CD_Class), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, code -> {
                Label none = code.newLabel();
                code.aload(0).invokestatic(self, "constants", MethodTypeDesc.of(enumArray, ConstantDescs.CD_Class)).dup().ifnull(none).areturn();
                code.labelBinding(none).pop();
                code.aload(0).invokestatic(ClassDesc.of("java.util.GenericEnumSet"), "getConstants", MethodTypeDesc.of(enumArray, ConstantDescs.CD_Class)).areturn();
            });
        });
        Path out = Path.of(args[1], "org/teavm/classlib/jdk/internal/computr/EnumRegistry.class");
        Files.createDirectories(out.getParent());
        Files.write(out, b);
        System.out.println(enums.size() + " enums registered");
    }
}
