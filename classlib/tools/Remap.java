// compu.tr classlib tool (JDK 25, java.lang.classfile): gives classes compiled as part of java.base
// (OpenJDK sources, compiled with --patch-module so that they type-check exactly as in the JDK)
// the names TeaVM's class library uses.
//
//   java --add-exports java.base/jdk.internal.classfile.components=ALL-UNNAMED Remap.java <inDir> <outDir> <portedList>
//
// portedList names the ported top-level classes, one per line (java/util/concurrent/ForkJoinPool).
// A ported class and its nested classes move to TeaVM's classlib package with a T prefix
// (org/teavm/classlib/java/util/concurrent/TForkJoinPool$WorkQueue); JDK-internal classes
// (jdk/internal/..., sun/...) move under org/teavm/classlib/ with their names. Every reference is
// renamed with them; references to other java.* classes stay, as TeaVM maps those itself.
// The JVM's own hints (jdk.internal.vm.annotation: @Contended, @Stable, @IntrinsicCandidate, ...)
// are dropped: they mean nothing to TeaVM, and some of them break its compiler.
//
//   java ... Remap.java --java-names <inDir> <outDir>
//
// gives classes outside TeaVM's substitution (jdk.internal ones, compu.tr helpers) Java names for
// TeaVM's classes (org/teavm/classlib/java/util/TFoo -> java/util/Foo). TeaVM replaces java.* by its
// T classes only in the classes it substitutes; elsewhere a T name would be a second, separate
// class (casts between the two fail), which is why TeaVM's own helpers use Java names too.
import java.lang.classfile.*;
import java.lang.classfile.attribute.*;
import jdk.internal.classfile.components.ClassRemapper;   // JDK 25: internal (needs --add-exports)
import java.lang.constant.ClassDesc;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class Remap {
    static Set<String> ported;

    static boolean isHint(Annotation a) {
        String t = a.className().stringValue();
        return t.startsWith("Ljdk/internal/vm/annotation/") || t.startsWith("Lorg/teavm/classlib/jdk/internal/vm/annotation/");
    }

    // an element without the JVM hints among its annotations (null: drop it)
    static ClassFileElement withoutHints(ClassFileElement e) {
        if (e instanceof RuntimeVisibleAnnotationsAttribute a && a.annotations().stream().anyMatch(Remap::isHint)) {
            List<Annotation> rest = a.annotations().stream().filter(x -> !isHint(x)).toList();
            return rest.isEmpty() ? null : RuntimeVisibleAnnotationsAttribute.of(rest);
        }
        if (e instanceof RuntimeInvisibleAnnotationsAttribute a && a.annotations().stream().anyMatch(Remap::isHint)) {
            List<Annotation> rest = a.annotations().stream().filter(x -> !isHint(x)).toList();
            return rest.isEmpty() ? null : RuntimeInvisibleAnnotationsAttribute.of(rest);
        }
        return e;
    }

    static final ClassTransform DROP_HINTS = ClassTransform.transformingMethods((mb, e) -> {
        ClassFileElement x = withoutHints(e);
        if (x != null) mb.with((MethodElement) x);
    }).andThen(ClassTransform.transformingFields((fb, e) -> {
        ClassFileElement x = withoutHints(e);
        if (x != null) fb.with((FieldElement) x);
    })).andThen((cb, e) -> {
        ClassFileElement x = withoutHints(e);
        if (x != null) cb.with((ClassElement) x);
    });

    static boolean javaNames;

    static boolean isTeaVMClass(String internal) {
        if (!internal.startsWith("org/teavm/classlib/java")) return false;
        int dollar = internal.indexOf('$');
        String top = dollar < 0 ? internal : internal.substring(0, dollar);
        return top.substring(top.lastIndexOf('/') + 1).startsWith("T");
    }

    static String javaName(String internal) {
        if (!isTeaVMClass(internal)) return internal;
        String rest = internal.substring("org/teavm/classlib/".length());
        int slash = rest.lastIndexOf('/', rest.indexOf('$') < 0 ? rest.length() : rest.indexOf('$'));
        return rest.substring(0, slash + 1) + rest.substring(slash + 2);
    }

    static String map(String internal) {
        if (javaNames) return javaName(internal);
        if (internal.startsWith("jdk/internal/") || internal.startsWith("sun/")) return "org/teavm/classlib/" + internal;
        int dollar = internal.indexOf('$');
        String top = dollar < 0 ? internal : internal.substring(0, dollar);
        if (ported.contains(top)) {
            int slash = top.lastIndexOf('/');
            return "org/teavm/classlib/" + top.substring(0, slash + 1) + "T" + internal.substring(slash + 1);
        }
        return internal;
    }

    static ClassDesc map(ClassDesc d) {
        String s = d.descriptorString();
        if (!s.startsWith("L")) return d;
        String internal = s.substring(1, s.length() - 1);
        String m = map(internal);
        return m.equals(internal) ? d : ClassDesc.ofInternalName(m);
    }

    public static void main(String[] args) throws Exception {
        if (args[0].equals("--java-names")) {
            javaNames = true;
            args = new String[] {args[1], args[2], null};
        }
        Path in = Path.of(args[0]), out = Path.of(args[1]);
        ported = args[2] == null ? Set.of() : Files.readAllLines(Path.of(args[2])).stream().map(String::strip).filter(s -> !s.isEmpty()).collect(Collectors.toSet());
        // stack maps are rebuilt, which needs the hierarchy: the renamed input classes, then the JDK
        List<ClassModel> models = new ArrayList<>();
        Map<String, ClassHierarchyResolver.ClassHierarchyInfo> infos = new HashMap<>();
        try (Stream<Path> s = Files.walk(in)) {
            for (Path p : (Iterable<Path>) s.filter(p -> p.toString().endsWith(".class"))::iterator) {
                ClassModel model = ClassFile.of().parse(Files.readAllBytes(p));
                models.add(model);
                boolean itf = (model.flags().flagsMask() & ClassFile.ACC_INTERFACE) != 0;
                infos.put(map(model.thisClass().asInternalName()), itf ? ClassHierarchyResolver.ClassHierarchyInfo.ofInterface()
                        : ClassHierarchyResolver.ClassHierarchyInfo.ofClass(model.superclass().map(e -> map(e.asSymbol())).orElse(null)));
            }
        }
        ClassHierarchyResolver own = d -> {
            String ds = d.descriptorString();
            return ds.startsWith("L") ? infos.get(ds.substring(1, ds.length() - 1)) : null;
        };
        ClassFile cf = ClassFile.of(ClassFile.ConstantPoolSharingOption.NEW_POOL, ClassFile.ClassHierarchyResolverOption.of(own.orElse(ClassHierarchyResolver.defaultResolver())));
        ClassRemapper remapper = ClassRemapper.of(Remap::map);
        int n = 0;
        {
            for (ClassModel model : models) {
                if (model.thisClass().asInternalName().equals("module-info")) continue;
                byte[] b = remapper.remapClass(cf, model);
                if (!javaNames) b = cf.transformClass(cf.parse(b), DROP_HINTS);
                Path o = out.resolve((javaNames ? model.thisClass().asInternalName() : map(model.thisClass().asInternalName())) + ".class");
                Files.createDirectories(o.getParent());
                Files.write(o, b);
                n++;
            }
        }
        System.out.println(n + " classes renamed");
    }
}
