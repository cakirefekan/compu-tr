// compu.tr classlib tool (JDK 25, java.lang.classfile): adds members to existing class files.
//
//   java Inject.java <target.class> <mixin.class> <out.class> [inner=Outer$Inner:Inner:flags ...]
//                    [only=name,name,...] [stub] [rename=name(desc)ret:newName ...]
//                    [ctor=(newDesc)V|(calledDesc)V|argNumbers ...] [afterInit=methodName]
//
// A mixin is an ordinary Java class (compiled against the library) whose fields and methods are
// copied into the target; every reference to the mixin class becomes a reference to the target,
// so a mixin method may call the target's other members and use "this" (cast through Object).
// A member that already exists in the target (same name and descriptor) is replaced.
// Constructors, static initializers and lambdas are not allowed in mixins (they could not be moved
// faithfully). inner=... adds an InnerClasses entry, so javac sees e.g. Locale.Category as a
// member of Locale.
// only=... copies just the members with those names (every overload). stub gives each copied
// method the body "throw null": used to add JDK 25's own declarations to the compile library,
// where javac reads signatures only (the class file of the real JDK is then the "mixin").
// rename=start()V:start$orig renames a method of the target, so that a mixin method of the same
// name can wrap it: the mixin declares the renamed original as a method whose name ends in "$orig"
// (an empty body; such methods are not copied) and calls it.
// ctor=(Ljava/lang/ThreadGroup;Ljava/lang/Runnable;)V|(Ljava/lang/Runnable;)V|2 adds a constructor
// that calls another constructor of the target with some of its arguments (numbered from 1).
// afterInit=computrNormalize makes every constructor of the target call this()V method of the
// mixin before it returns (constructors cannot be replaced by a mixin).
import java.lang.classfile.*;
import java.lang.classfile.attribute.*;
import java.lang.classfile.constantpool.*;
import java.lang.classfile.instruction.*;
import java.lang.constant.*;
import java.nio.file.*;
import java.util.*;

public class Inject {
    static ClassDesc from, to;
    static Set<String> only;
    static String afterInit;
    static boolean stub;

    static boolean wanted(String name) {
        return only == null || only.contains(name);
    }

    // only= entries are names (every overload) or name(descriptor) (that one)
    static boolean wanted(MethodModel m) {
        String name = m.methodName().stringValue();
        return only == null || only.contains(name) || only.contains(name + m.methodTypeSymbol().descriptorString());
    }

    static ClassDesc map(ClassDesc d) {
        if (d.isArray()) return map(d.componentType()).arrayType();
        return d.equals(from) ? to : d;
    }
    // a descriptor with TeaVM's class names as Java names (org/teavm/classlib/java/util/TFoo ->
    // java/util/Foo): TeaVM sees both spellings as the same method, so a mixin method replaces a
    // target method that differs from it only in that spelling
    static String javaDesc(String desc) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < desc.length(); i++) {
            char c = desc.charAt(i);
            out.append(c);
            if (c == 'L') {
                int end = desc.indexOf(';', i);
                String n = desc.substring(i + 1, end);
                if (n.startsWith("org/teavm/classlib/java")) {
                    String rest = n.substring("org/teavm/classlib/".length());
                    int dollar = rest.indexOf('$');
                    int slash = rest.lastIndexOf('/', dollar < 0 ? rest.length() : dollar);
                    if (rest.charAt(slash + 1) == 'T') n = rest.substring(0, slash + 1) + rest.substring(slash + 2);
                }
                out.append(n).append(';');
                i = end;
            }
        }
        return out.toString();
    }

    static MethodTypeDesc map(MethodTypeDesc t) {
        ClassDesc[] ps = t.parameterArray();
        for (int i = 0; i < ps.length; i++) ps[i] = map(ps[i]);
        return MethodTypeDesc.of(map(t.returnType()), ps);
    }

    public static void main(String[] args) throws Exception {
        // cp=<dir>: a tree of the library's classes, so the stack maps of the target's own methods can
        // be made when they use library classes (TList.reversed() and TReversedList, ...)
        Path cp = null;
        for (int i = 3; i < args.length; i++) if (args[i].startsWith("cp=")) cp = Path.of(args[i].substring(3));
        ClassHierarchyResolver resolver = ClassHierarchyResolver.defaultResolver();
        if (cp != null) {
            Path root = cp;
            resolver = resolver.orElse(ClassHierarchyResolver.ofResourceParsing(desc -> {
                String d = desc.descriptorString();
                Path f = root.resolve(d.substring(1, d.length() - 1) + ".class");
                try { return Files.exists(f) ? Files.newInputStream(f) : null; } catch (java.io.IOException e) { return null; }
            }));
        }
        ClassFile cf = ClassFile.of(ClassFile.StackMapsOption.GENERATE_STACK_MAPS, ClassFile.DebugElementsOption.DROP_DEBUG,
                ClassFile.ConstantPoolSharingOption.NEW_POOL, ClassFile.ClassHierarchyResolverOption.of(resolver));
        ClassModel target = cf.parse(Files.readAllBytes(Path.of(args[0])));
        ClassModel mixin = cf.parse(Files.readAllBytes(Path.of(args[1])));
        from = mixin.thisClass().asSymbol();
        to = target.thisClass().asSymbol();
        List<String[]> inners = new ArrayList<>();
        Map<String, String> renames = new HashMap<>();   // name+desc -> new name
        List<String[]> ctors = new ArrayList<>();
        for (int i = 3; i < args.length; i++) {
            if (args[i].startsWith("rename=")) {
                String r = args[i].substring(7);
                int colon = r.lastIndexOf(':');
                renames.put(r.substring(0, colon), r.substring(colon + 1));
            } else if (args[i].startsWith("ctor=")) ctors.add(args[i].substring(5).split("\\|"));
            else if (args[i].startsWith("afterInit=")) afterInit = args[i].substring(10);
            else if (args[i].startsWith("inner=")) inners.add(args[i].substring(6).split(":"));
            else if (args[i].startsWith("only=")) only = Set.of(args[i].substring(5).split(","));
            else if (args[i].equals("stub")) stub = true;
        }
        List<MethodModel> methods = mixin.methods().stream()
                .filter(m -> wanted(m) && !m.methodName().stringValue().endsWith("$orig")).toList();
        List<FieldModel> fields = mixin.fields().stream().filter(f -> wanted(f.fieldName().stringValue())).toList();

        Set<String> added = new HashSet<>();
        for (MethodModel m : methods) {
            String name = m.methodName().stringValue();
            if (name.equals("<init>") || name.equals("<clinit>")) {
                if (name.equals("<clinit>")) throw new IllegalStateException("mixin " + from.displayName() + " has a static initializer");
                continue;
            }
            added.add(name + javaDesc(map(m.methodTypeSymbol()).descriptorString()));
        }
        Set<String> addedFields = new HashSet<>();
        for (FieldModel f : fields) addedFields.add(f.fieldName().stringValue());

        ClassTransform drop = ClassTransform.dropping(e ->
                (e instanceof MethodModel mm && added.contains(mm.methodName().stringValue() + javaDesc(mm.methodTypeSymbol().descriptorString())))
                || (e instanceof FieldModel fm && addedFields.contains(fm.fieldName().stringValue()))
                || (!inners.isEmpty() && e instanceof InnerClassesAttribute));
        List<InnerClassInfo> innerInfos = new ArrayList<>();
        target.findAttribute(Attributes.innerClasses()).ifPresent(a -> innerInfos.addAll(a.classes()));
        for (String[] in : inners) {
            innerInfos.add(InnerClassInfo.of(ClassDesc.ofInternalName(in[0]), Optional.of(to), Optional.of(in[1]), Integer.parseInt(in[2])));
        }

        ClassTransform rename = (cb, e) -> {
            if (afterInit != null && e instanceof MethodModel mm && mm.methodName().equalsString("<init>")) {
                cb.transformMethod(mm, MethodTransform.transformingCode((cob, ce) -> {
                    if (ce instanceof ReturnInstruction) {
                        cob.aload(0).invokevirtual(to, afterInit, MethodTypeDesc.of(ConstantDescs.CD_void));
                    }
                    cob.with(ce);
                }));
            } else if (e instanceof MethodModel mm && renames.containsKey(mm.methodName().stringValue() + mm.methodTypeSymbol().descriptorString())) {
                String newName = renames.get(mm.methodName().stringValue() + mm.methodTypeSymbol().descriptorString());
                cb.withMethod(newName, mm.methodTypeSymbol(), mm.flags().flagsMask(), mb -> mm.forEach(mb::with));
            } else {
                cb.with(e);
            }
        };
        byte[] out = cf.transformClass(target, rename.andThen(drop).andThen(ClassTransform.endHandler(cb -> {
            for (String[] c : ctors) {
                MethodTypeDesc nd = MethodTypeDesc.ofDescriptor(c[0]), called = MethodTypeDesc.ofDescriptor(c[1]);
                int[] argNos = c.length > 2 && !c[2].isEmpty() ? Arrays.stream(c[2].split(",")).mapToInt(Integer::parseInt).toArray() : new int[0];
                cb.withMethodBody("<init>", nd, ClassFile.ACC_PUBLIC, b -> {
                    b.aload(0);
                    for (int no : argNos) {
                        int slot = 1;
                        for (int k = 0; k < no - 1; k++) slot += TypeKind.from(nd.parameterType(k)).slotSize();
                        b.loadLocal(TypeKind.from(nd.parameterType(no - 1)), slot);
                    }
                    b.invokespecial(to, "<init>", called).return_();
                });
            }
            for (FieldModel f : fields) {
                cb.withField(f.fieldName().stringValue(), map(f.fieldTypeSymbol()), f.flags().flagsMask());
            }
            for (MethodModel m : methods) {
                String name = m.methodName().stringValue();
                if (name.equals("<init>")) continue;
                cb.withMethod(name, map(m.methodTypeSymbol()), m.flags().flagsMask(), mb -> {
                    m.findAttribute(Attributes.exceptions()).ifPresent(mb::with);
                    m.findAttribute(Attributes.signature()).ifPresent(mb::with);
                    if (stub) {
                        if (m.code().isPresent()) mb.withCode(cob -> cob.aconst_null().athrow());
                    } else {
                        m.code().ifPresent(code -> mb.withCode(cob -> {
                            for (CodeElement e : code) copy(cob, e);
                        }));
                    }
                });
            }
            if (!inners.isEmpty()) cb.with(InnerClassesAttribute.of(innerInfos));
        })));
        Files.write(Path.of(args[2]), out);
    }

    static void copy(CodeBuilder cob, CodeElement e) {
        switch (e) {
            case FieldInstruction f -> cob.fieldAccess(f.opcode(), map(f.owner().asSymbol()), f.name().stringValue(), map(f.typeSymbol()));
            case InvokeInstruction i -> cob.invoke(i.opcode(), map(i.owner().asSymbol()), i.name().stringValue(), map(i.typeSymbol()), i.isInterface());
            case NewObjectInstruction n -> cob.new_(map(n.className().asSymbol()));
            case NewReferenceArrayInstruction n -> cob.anewarray(map(n.componentType().asSymbol()));
            case TypeCheckInstruction t -> cob.with(TypeCheckInstruction.of(t.opcode(), map(t.type().asSymbol())));
            case ConstantInstruction.LoadConstantInstruction c when c.constantValue() instanceof ClassDesc d -> cob.ldc(map(d));
            case InvokeDynamicInstruction d -> throw new IllegalStateException("lambdas are not allowed in mixins (" + from.displayName() + ")");
            default -> cob.with(e);
        }
    }
}
