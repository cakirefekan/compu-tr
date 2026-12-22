// compu.tr classlib tool (JDK 25, java.lang.classfile): checks that classes added to TeaVM's runtime
// library link, i.e. every class, method and field they use exists in the library.
//
//   java LinkCheck.java <libraryDir> <allowedFile> [--users-of=<replacedList>] <class file or dir>...
//
// libraryDir holds the whole runtime library as class files. TeaVM implements java.x.Y as
// org.teavm.classlib.java.x.TY and maps the names both ways, so both spellings are compared as
// java.x.Y. A missing class or member is printed as "missing <what> (used by <class>)" and the exit
// status is 1. The JDK compiles ported OpenJDK code against its own API, so without this check a gap
// in TeaVM shows up only when a program is linked, and TeaVM then often fails without a message.
// --users-of also checks the library's own classes that use a replaced class (one name per line in
// replacedList): TeaVM's classes may rely on members its version had and the new one lacks.
// allowedFile lists accepted gaps, one "<kind> <name>" per line (e.g. "class java.io.ObjectInputStream"
// for code a browser never reaches), or "used-by <glob>" to accept whatever only classes matching
// the glob use (java.util.concurrent.Foo$*), "-" for none. TeaVM's @Rename gives a member its Java name,
// and the bootstrap classes TeaVM substitutes (string concatenation, lambdas, records, switches)
// are not looked up.
import java.lang.classfile.*;
import java.lang.classfile.attribute.*;
import java.lang.classfile.constantpool.*;
import java.lang.classfile.instruction.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class LinkCheck {
    static final Map<String, ClassModel> LIB = new HashMap<>();
    // fields TeaVM's compiler turns into calls (System.out becomes System.out())
    static final Set<String> SUBSTITUTED_FIELDS = Set.of("java/lang/System.out", "java/lang/System.err", "java/lang/System.in");
    static final Set<String> SUBSTITUTED = Set.of("java/lang/invoke/StringConcatFactory", "java/lang/invoke/LambdaMetafactory",
            "java/lang/runtime/ObjectMethods", "java/lang/runtime/SwitchBootstraps");

    // a method's name as TeaVM exposes it: @org.teavm.interop.Rename("name") wins
    static String methodName(MethodModel m) {
        for (var a : m.attributes()) {
            List<Annotation> list = a instanceof RuntimeInvisibleAnnotationsAttribute i ? i.annotations()
                    : a instanceof RuntimeVisibleAnnotationsAttribute v ? v.annotations() : List.of();
            for (Annotation an : list) {
                if (an.className().equalsString("Lorg/teavm/interop/Rename;")) {
                    for (AnnotationElement el : an.elements()) {
                        if (el.name().equalsString("value") && el.value() instanceof AnnotationValue.OfString str) return str.stringValue();
                    }
                }
            }
        }
        return m.methodName().stringValue();
    }

    static boolean isCompilerSide(String internal) {
        for (String p : List.of("org/teavm/model/", "org/teavm/backend/", "org/teavm/common/", "org/teavm/dependency/", "org/teavm/vm/",
                "org/teavm/cache/", "org/teavm/extension/", "org/teavm/parsing/", "org/teavm/hppc/", "org/teavm/diagnostics/")) {
            if (internal.startsWith(p)) return true;
        }
        return false;
    }

    static String norm(String internal) {
        // TeaVM implements java.time with ThreeTen (org.threeten.bp)
        if (internal.startsWith("org/threeten/bp/")) return "java/time/" + internal.substring("org/threeten/bp/".length());
        if (internal.startsWith("org/teavm/classlib/java")) {
            String rest = internal.substring("org/teavm/classlib/".length());
            int slash = rest.lastIndexOf('/');
            String simple = rest.substring(slash + 1);
            if (simple.startsWith("T")) return rest.substring(0, slash + 1) + simple.substring(1);
        }
        return internal;
    }

    static String normDesc(String desc) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < desc.length(); i++) {
            char c = desc.charAt(i);
            out.append(c);
            if (c == 'L') {
                int end = desc.indexOf(';', i);
                out.append(norm(desc.substring(i + 1, end))).append(';');
                i = end;
            }
        }
        return out.toString();
    }

    static ClassModel lookup(String internal) {
        return LIB.get(norm(internal));
    }

    static boolean hasMethod(String owner, String name, String desc, Set<String> seen) {
        ClassModel c = lookup(owner);
        if (c == null || !seen.add(norm(owner))) return false;
        for (MethodModel m : c.methods()) {
            if (methodName(m).equals(name) && normDesc(m.methodType().stringValue()).equals(desc)) return true;
        }
        if (c.superclass().isPresent() && hasMethod(c.superclass().get().asInternalName(), name, desc, seen)) return true;
        for (ClassEntry i : c.interfaces()) if (hasMethod(i.asInternalName(), name, desc, seen)) return true;
        return false;
    }

    static boolean hasField(String owner, String name, Set<String> seen) {
        ClassModel c = lookup(owner);
        if (c == null || !seen.add(norm(owner))) return false;
        for (FieldModel f : c.fields()) if (f.fieldName().equalsString(name)) return true;
        if (c.superclass().isPresent() && hasField(c.superclass().get().asInternalName(), name, seen)) return true;
        for (ClassEntry i : c.interfaces()) if (hasField(i.asInternalName(), name, seen)) return true;
        return false;
    }

    // a class reference: true if the class exists (or needs no check); else noted as missing
    static boolean checkClass(String internal, List<String> found) {
        String n = elementClass(internal);
        if (n == null) return false;   // primitive array
        if (lookup(n) != null) return !internal.startsWith("[") || true;
        if (SUBSTITUTED.contains(n) || isCompilerSide(n)) return false;
        found.add("class " + n.replace('/', '.'));
        return false;
    }

    // Java serialization hooks: TeaVM has no serialization, so they never run
    static boolean isSerialization(MethodModel m) {
        String n = m.methodName().stringValue(), d = m.methodType().stringValue();
        return (n.equals("readObject") && d.equals("(Ljava/io/ObjectInputStream;)V"))
                || (n.equals("writeObject") && d.equals("(Ljava/io/ObjectOutputStream;)V"))
                || (n.equals("readObjectNoData") && d.equals("()V"));
    }

    static String elementClass(String internal) {
        String n = internal;
        while (n.startsWith("[")) n = n.substring(1);
        if (n.startsWith("L") && n.endsWith(";")) return n.substring(1, n.length() - 1);
        return n.length() == 1 ? null : n;
    }

    public static void main(String[] args) throws Exception {
        ClassFile cf = ClassFile.of();
        Path lib = Path.of(args[0]);
        try (Stream<Path> s = Files.walk(lib)) {
            for (Path p : (Iterable<Path>) s.filter(p -> p.toString().endsWith(".class"))::iterator) {
                ClassModel c = cf.parse(Files.readAllBytes(p));
                LIB.put(norm(c.thisClass().asInternalName()), c);
            }
        }
        Set<String> allowed = new HashSet<>();
        List<PathMatcher> allowedUsers = new ArrayList<>();
        if (!args[1].equals("-")) {
            for (String l : Files.readAllLines(Path.of(args[1]))) {
                if (l.isBlank()) continue;
                if (l.startsWith("used-by ")) allowedUsers.add(FileSystems.getDefault().getPathMatcher("glob:" + l.substring(8).strip()));
                else allowed.add(l.strip());
            }
        }
        List<Path> targets = new ArrayList<>();
        Set<String> replaced = new HashSet<>();
        int first = 2;
        if (args.length > 2 && args[2].startsWith("--users-of=")) {
            for (String l : Files.readAllLines(Path.of(args[2].substring(11)))) if (!l.isBlank()) replaced.add(norm(l.strip()));
            first = 3;
        }
        if (!replaced.isEmpty()) {
            try (Stream<Path> s = Files.walk(lib)) {
                for (Path p : (Iterable<Path>) s.filter(p -> p.toString().endsWith(".class"))::iterator) {
                    ClassModel c = cf.parse(Files.readAllBytes(p));
                    if (replaced.contains(norm(c.thisClass().asInternalName()))) continue;
                    // compiler plugins (they run inside TeaVM's compiler, not in programs)
                    boolean plugin = false;
                    for (PoolEntry e : c.constantPool()) {
                        if (e instanceof ClassEntry ce && ce.asInternalName().startsWith("org/teavm/model/")) {
                            plugin = true;
                            break;
                        }
                    }
                    if (plugin) continue;
                    for (PoolEntry e : c.constantPool()) {
                        if (e instanceof ClassEntry ce && replaced.contains(norm(ce.asInternalName()))) {
                            targets.add(p);
                            break;
                        }
                    }
                }
            }
        }
        for (int i = first; i < args.length; i++) {
            try (Stream<Path> s = Files.walk(Path.of(args[i]))) {
                s.filter(p -> p.toString().endsWith(".class")).forEach(targets::add);
            }
        }
        Set<String> missing = new TreeSet<>();
        for (Path p : targets) {
            ClassModel c = cf.parse(Files.readAllBytes(p));
            String user = norm(c.thisClass().asInternalName()).replace('/', '.');
            List<String> found = new ArrayList<>();
            c.superclass().ifPresent(e -> checkClass(e.asInternalName(), found));
            for (ClassEntry i : c.interfaces()) checkClass(i.asInternalName(), found);
            for (MethodModel m : c.methods()) {
                if (isSerialization(m)) continue;
                m.code().ifPresent(code -> {
                    for (CodeElement e : code) {
                        switch (e) {
                            case FieldInstruction f -> {
                                String owner = f.owner().asInternalName();
                                if (checkClass(owner, found) && !SUBSTITUTED_FIELDS.contains(norm(owner) + "." + f.name().stringValue())
                                        && !hasField(owner, f.name().stringValue(), new HashSet<>())) {
                                    found.add("field " + norm(owner).replace('/', '.') + "." + f.name().stringValue());
                                }
                            }
                            case InvokeInstruction i -> {
                                String owner = i.owner().asInternalName();
                                if (owner.startsWith("[")) break;   // array clone()
                                String desc = normDesc(i.type().stringValue());
                                if (checkClass(owner, found) && !hasMethod(owner, i.name().stringValue(), desc, new HashSet<>())) {
                                    found.add("method " + norm(owner).replace('/', '.') + "." + i.name().stringValue() + desc);
                                }
                            }
                            case NewObjectInstruction n -> checkClass(n.className().asInternalName(), found);
                            case NewReferenceArrayInstruction n -> checkClass(n.componentType().asInternalName(), found);
                            case NewMultiArrayInstruction n -> checkClass(n.arrayType().asInternalName(), found);
                            case TypeCheckInstruction t -> checkClass(t.type().asInternalName(), found);
                            case ConstantInstruction.LoadConstantInstruction l when l.constantEntry() instanceof ClassEntry ce -> checkClass(ce.asInternalName(), found);
                            case ExceptionCatch x -> x.catchType().ifPresent(ce -> checkClass(ce.asInternalName(), found));
                            default -> { }
                        }
                    }
                });
            }
            for (String what : found) missing.add(what + " (used by " + user + ")");
        }
        // one line per missing item, users folded together
        Map<String, Set<String>> byItem = new TreeMap<>();
        for (String m : missing) {
            int i = m.indexOf(" (used by ");
            if (allowed.contains(m.substring(0, i))) continue;
            String user = m.substring(i + 10, m.length() - 1);
            if (allowedUsers.stream().anyMatch(g -> g.matches(Path.of(user)))) continue;
            byItem.computeIfAbsent(m.substring(0, i), k -> new TreeSet<>()).add(user);
        }
        for (var e : byItem.entrySet()) System.out.println("missing " + e.getKey() + " (used by " + String.join(", ", e.getValue()) + ")");
        System.out.println(targets.size() + " classes checked, " + byItem.size() + " missing");
        System.exit(byItem.isEmpty() ? 0 : 1);
    }
}
