// compu.tr classlib tool (JDK 25, java.lang.classfile): lowers OpenJDK's field-level memory access
// (VarHandle, jdk.internal.misc.Unsafe) to code TeaVM can compile, leaving the ported sources as
// they are.
//
//   java MemoryAccess.java <libraryDir> <classesDir> <outDir>
//
// libraryDir: the whole runtime library (class files), to find the fields the classes name.
// classesDir: the ported classes to process; changed classes and the generated ones go to outDir.
//
// What changes:
//  1. MethodHandles.lookup() becomes MethodHandles.Lookup.computrOf(ThisClass.class) (added by the
//     vm-access module): TeaVM has no caller-
//     sensitive lookup, so the class is passed explicitly.
//  2. VarHandle's signature-polymorphic calls (vh.compareAndSet(this, 0, 1), ...) become static
//     calls to generated helpers in org.teavm.classlib.jdk.internal.computr.VH, which call TVarHandle's typed
//     methods (getInt, setInt, ..., see modules/vm-access). Reference values are passed as Object
//     and the result is cast back.
//  3. A field table (org.teavm.classlib.jdk.internal.computr.FieldTable) is generated for every field the classes
//     name when they ask for a VarHandle or an Unsafe offset (Lookup.findVarHandle(C.class, "f",
//     ...), MhUtil.findVarHandle(lookup, "f", ...), Unsafe.objectFieldOffset(C.class, "f")): the
//     field's number, and code reading and writing it. VarHandles and Unsafe offsets are those
//     numbers.
//  3b. Where the class and the field name are constants (nearly always), the call that names the
//     field is replaced by the field's number itself: no lookup by name at run time.
//  4. Class.getDeclaredField(name) whose Field goes to Unsafe (staticFieldBase/staticFieldOffset/
//     objectFieldOffset(Field)) becomes FieldTable.declaredField(class, name): the field's number,
//     which those Unsafe methods then take in place of the Field (TeaVM's reflection does not
//     know such fields).
// TeaVM's threads switch only where a thread blocks, so a compare-and-set made of a read and a
// write is atomic, as the memory-order variants (plain, opaque, acquire, release, volatile) are
// all the same.
import java.lang.classfile.*;
import java.lang.classfile.constantpool.*;
import java.lang.classfile.instruction.*;
import java.lang.constant.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class MemoryAccess {
    static final ClassDesc VARHANDLE = ClassDesc.of("java.lang.invoke.VarHandle");
    static final ClassDesc TVARHANDLE = ClassDesc.of("org.teavm.classlib.java.lang.invoke.TVarHandle");
    static final ClassDesc LOOKUP = ClassDesc.of("java.lang.invoke.MethodHandles$Lookup");
    static final ClassDesc OBJECT = ConstantDescs.CD_Object;
    static final ClassDesc VH = ClassDesc.of("org.teavm.classlib.jdk.internal.computr.VH");
    static final ClassDesc FIELDS = ClassDesc.of("org.teavm.classlib.jdk.internal.computr.FieldTable");
    static final String UNSAFE = "org/teavm/classlib/jdk/internal/misc/Unsafe";
    static final String MHUTIL = "org/teavm/classlib/jdk/internal/invoke/MhUtil";

    // op name -> {base op, number of values}
    static final Map<String, String> OPS = new HashMap<>();
    static {
        for (String n : List.of("get", "getVolatile", "getOpaque", "getAcquire")) OPS.put(n, "get");
        for (String n : List.of("set", "setVolatile", "setOpaque", "setRelease")) OPS.put(n, "set");
        for (String n : List.of("compareAndSet", "weakCompareAndSetPlain", "weakCompareAndSet", "weakCompareAndSetAcquire", "weakCompareAndSetRelease")) OPS.put(n, "cas");
        for (String n : List.of("compareAndExchange", "compareAndExchangeAcquire", "compareAndExchangeRelease")) OPS.put(n, "cax");
        for (String base : List.of("getAndSet", "getAndAdd", "getAndBitwiseOr", "getAndBitwiseAnd", "getAndBitwiseXor")) {
            for (String sfx : List.of("", "Acquire", "Release")) OPS.put(base + sfx, base);
        }
    }

    static final Set<String> UNSAFE_FIELD_METHODS = Set.of("staticFieldBase", "staticFieldOffset", "objectFieldOffset");

    record Field(ClassDesc owner, String name, ClassDesc type, boolean isStatic) { }
    static final Map<String, ClassModel> LIB = new HashMap<>();
    static final Map<String, Field> FIELD_IDS = new LinkedHashMap<>();   // "Owner.name" -> field
    static final Map<String, MethodTypeDesc> HELPERS = new LinkedHashMap<>();   // helper name -> type
    static final Map<String, String[]> HELPER_SPEC = new HashMap<>();   // name -> {base op, coords, kind}

    static String norm(String internal) {
        if (internal.startsWith("org/teavm/classlib/java")) {
            String rest = internal.substring("org/teavm/classlib/".length());
            int slash = rest.lastIndexOf('/');
            String simple = rest.substring(slash + 1);
            if (simple.startsWith("T")) return rest.substring(0, slash + 1) + simple.substring(1);
        }
        return internal;
    }

    // the field "name" of class owner or its superclasses, as declared
    static Field findField(String owner, String name) {
        Set<String> seen = new HashSet<>();
        for (String c = owner; c != null; ) {
            ClassModel m = LIB.get(norm(c));
            if (m == null || !seen.add(norm(c))) return null;
            for (FieldModel f : m.fields()) {
                if (f.fieldName().equalsString(name)) {
                    return new Field(m.thisClass().asSymbol(), name, f.fieldTypeSymbol(), (f.flags().flagsMask() & ClassFile.ACC_STATIC) != 0);
                }
            }
            c = m.superclass().map(ClassEntry::asInternalName).orElse(null);
        }
        return null;
    }

    static int fieldId(String owner, String name, String user) {
        String key = norm(owner) + "." + name;
        if (!FIELD_IDS.containsKey(key)) {
            Field f = findField(owner, name);
            if (f == null) throw new IllegalStateException(user + " names field " + key + ", which the library lacks");
            FIELD_IDS.put(key, f);
        }
        return new ArrayList<>(FIELD_IDS.keySet()).indexOf(key);
    }

    static char kind(ClassDesc t) {
        String d = t.descriptorString();
        return switch (d.charAt(0)) {
            case 'I', 'Z', 'B', 'S', 'C', 'F', 'J', 'D' -> d.charAt(0);
            default -> 'L';
        };
    }

    static ClassDesc erase(ClassDesc t) {
        return t.isPrimitive() ? t : OBJECT;
    }

    // ---- 1 + 2: the calls

    static boolean isFieldNaming(InvokeInstruction i) {
        String owner = i.owner().asInternalName(), name = i.name().stringValue();
        return (owner.equals(UNSAFE) && (name.equals("objectFieldOffset") || name.equals("staticFieldOffset")))
                || (owner.equals("java/lang/invoke/MethodHandles$Lookup") && (name.equals("findVarHandle") || name.equals("findStaticVarHandle")))
                || (owner.equals(MHUTIL) && name.equals("findVarHandle"))
                || (owner.equals("java/lang/Class") && name.equals("getDeclaredField"));
    }

    static byte[] process(ClassFile cf, ClassModel model) {
        ClassDesc self = model.thisClass().asSymbol();
        String user = norm(model.thisClass().asInternalName());
        boolean[] changed = {false};
        // fields named by constants: the class constant before the name's string constant; the
        // field number of each such call, per method, in order (-1: not known before run time)
        Map<String, List<Integer>> siteIds = new HashMap<>();
        for (MethodModel mm : model.methods()) {
            List<Integer> sites = new ArrayList<>();
            siteIds.put(mm.methodName().stringValue() + mm.methodTypeSymbol().descriptorString(), sites);
            mm.code().ifPresent(code -> {
                List<ConstantDesc> recent = new ArrayList<>();
                Map<Integer, ClassDesc> classLocals = new HashMap<>();   // locals holding a class constant
                ConstantDesc last = null;
                for (CodeElement e : code) {
                    if (e instanceof StoreInstruction st && last instanceof ClassDesc cd) classLocals.put(st.slot(), cd);
                    else if (e instanceof StoreInstruction st) classLocals.remove(st.slot());
                    if (e instanceof LoadInstruction ld && classLocals.containsKey(ld.slot())) recent.add(classLocals.get(ld.slot()));
                    last = e instanceof ConstantInstruction.LoadConstantInstruction c0 ? c0.constantValue() : (e instanceof Instruction ? null : last);
                    if (e instanceof ConstantInstruction.LoadConstantInstruction c) recent.add(c.constantValue());
                    if (e instanceof InvokeInstruction i && isFieldNaming(i)) {
                        int s = recent.size() - 1;
                        while (s >= 0 && !(recent.get(s) instanceof String)) s--;
                        if (s < 0) { sites.add(-1); recent.clear(); continue; }   // name not a constant: looked up at run time
                        String name = (String) recent.get(s);
                        boolean selfClass = i.owner().asInternalName().equals(MHUTIL) && i.typeSymbol().parameterCount() == 3;
                        String owner = null;
                        if (selfClass) owner = model.thisClass().asInternalName();
                        else for (int k = s - 1; k >= 0; k--) if (recent.get(k) instanceof ClassDesc cd && !cd.isPrimitive() && !cd.isArray()) { owner = cd.descriptorString().substring(1, cd.descriptorString().length() - 1); break; }
                        sites.add(owner != null ? fieldId(owner, name, user) : -1);
                    }
                    // a call's arguments are the constants pushed since the previous call
                    if (e instanceof InvokeInstruction) recent.clear();
                }
            });
        }
        boolean fieldsToUnsafe = model.methods().stream().anyMatch(mm -> mm.code().isPresent() && mm.code().get().elementStream().anyMatch(e ->
                e instanceof InvokeInstruction i && i.owner().asInternalName().equals(UNSAFE) && UNSAFE_FIELD_METHODS.contains(i.name().stringValue())
                        && i.typeSymbol().parameterCount() == 1 && i.typeSymbol().parameterType(0).descriptorString().equals("Ljava/lang/reflect/Field;")));
        byte[] out = cf.transformClass(model, (classBuilder, classElement) -> {
          if (!(classElement instanceof MethodModel method)) {
              classBuilder.with(classElement);
              return;
          }
          List<Integer> sites = siteIds.get(method.methodName().stringValue() + method.methodTypeSymbol().descriptorString());
          int[] site = {0};
          classBuilder.transformMethod(method, MethodTransform.transformingCode((cob, e) -> {
            if (e instanceof InvokeInstruction i) {
                String owner = i.owner().asInternalName(), name = i.name().stringValue();
                if (isFieldNaming(i)) {
                    int id = sites.get(site[0]++);
                    // a Field from getDeclaredField is replaced only where it goes to Unsafe
                    if (id >= 0 && (fieldsToUnsafe || !name.equals("getDeclaredField"))) {
                        // drop the arguments (and receiver), all references, and push the field itself
                        int pops = i.typeSymbol().parameterCount() + (i.opcode() == Opcode.INVOKESTATIC ? 0 : 1);
                        for (int k = 0; k < pops; k++) cob.pop();
                        if (owner.equals(UNSAFE)) {
                            cob.ldc((1L << 40) + id);   // Unsafe's offset of a field (see gen/unsafe.py)
                        } else if (name.equals("getDeclaredField")) {
                            cob.ldc(id).invokestatic(ConstantDescs.CD_Integer, "valueOf", MethodTypeDesc.of(ConstantDescs.CD_Integer, ConstantDescs.CD_int));
                        } else {
                            cob.ldc(id).invokestatic(FIELDS, "varHandle", MethodTypeDesc.of(VARHANDLE, ConstantDescs.CD_int));
                        }
                        changed[0] = true;
                        return;
                    }
                }
                if (fieldsToUnsafe && owner.equals("java/lang/Class") && name.equals("getDeclaredField")) {
                    cob.invokestatic(FIELDS, "declaredField", MethodTypeDesc.of(OBJECT, ConstantDescs.CD_Class, ConstantDescs.CD_String));
                    changed[0] = true;
                    return;
                }
                if (fieldsToUnsafe && owner.equals(UNSAFE) && UNSAFE_FIELD_METHODS.contains(name) && i.typeSymbol().parameterCount() == 1
                        && i.typeSymbol().parameterType(0).descriptorString().equals("Ljava/lang/reflect/Field;")) {
                    cob.invokevirtual(ClassDesc.ofInternalName(UNSAFE), name, MethodTypeDesc.of(i.typeSymbol().returnType(), OBJECT));
                    changed[0] = true;
                    return;
                }
                if (owner.equals("java/lang/invoke/MethodHandles") && name.equals("lookup") && i.typeSymbol().parameterCount() == 0) {
                    cob.ldc(self);
                    cob.invokestatic(LOOKUP, "computrOf", MethodTypeDesc.of(LOOKUP, ConstantDescs.CD_Class));
                    changed[0] = true;
                    return;
                }
                if (owner.equals("java/lang/invoke/VarHandle") && i.opcode() == Opcode.INVOKEVIRTUAL && OPS.containsKey(name)) {
                    MethodTypeDesc t = i.typeSymbol();
                    String base = OPS.get(name);
                    int values = switch (base) { case "get" -> 0; case "cas", "cax" -> 2; default -> 1; };
                    int coords = t.parameterCount() - values;
                    ClassDesc valueType = values == 0 ? t.returnType() : t.parameterType(t.parameterCount() - 1);
                    List<ClassDesc> ps = new ArrayList<>();
                    ps.add(VARHANDLE);
                    for (ClassDesc p : t.parameterList()) ps.add(erase(p));
                    ClassDesc ret = erase(t.returnType());
                    MethodTypeDesc ht = MethodTypeDesc.of(ret, ps);
                    String hname = base + "$" + coords + kind(valueType) + "$" + Integer.toHexString(ht.descriptorString().hashCode() & 0x7fffffff);
                    HELPERS.put(hname, ht);
                    HELPER_SPEC.put(hname, new String[] {base, String.valueOf(coords), String.valueOf(kind(valueType))});
                    cob.invokestatic(VH, hname, ht);
                    if (!t.returnType().isPrimitive() && !t.returnType().equals(OBJECT)) cob.checkcast(t.returnType());
                    changed[0] = true;
                    return;
                }
            }
            cob.with(e);
          }));
        });
        return changed[0] ? out : null;
    }

    // ---- 3: generated classes

    // TVarHandle's typed methods: (Object c, int i, ...) for a value kind
    static String kindName(char k) {
        return switch (k) { case 'J', 'D' -> "Long"; case 'L' -> "Ref"; default -> "Int"; };
    }

    static ClassDesc carrier(char k) {
        return switch (k) { case 'J', 'D' -> ConstantDescs.CD_long; case 'L' -> OBJECT; default -> ConstantDescs.CD_int; };
    }

    // value of kind k on the stack -> its carrier (int, long or Object)
    static void toCarrier(CodeBuilder b, char k) {
        if (k == 'F') b.invokestatic(ConstantDescs.CD_Float, "floatToRawIntBits", MethodTypeDesc.of(ConstantDescs.CD_int, ConstantDescs.CD_float));
        if (k == 'D') b.invokestatic(ConstantDescs.CD_Double, "doubleToRawLongBits", MethodTypeDesc.of(ConstantDescs.CD_long, ConstantDescs.CD_double));
    }

    static void fromCarrier(CodeBuilder b, char k) {
        switch (k) {
            case 'F' -> b.invokestatic(ConstantDescs.CD_Float, "intBitsToFloat", MethodTypeDesc.of(ConstantDescs.CD_float, ConstantDescs.CD_int));
            case 'D' -> b.invokestatic(ConstantDescs.CD_Double, "longBitsToDouble", MethodTypeDesc.of(ConstantDescs.CD_double, ConstantDescs.CD_long));
            case 'Z' -> { Label t = b.newLabel(), end = b.newLabel(); b.ifne(t).iconst_0().goto_(end).labelBinding(t).iconst_1().labelBinding(end); }
            case 'B' -> b.i2b();
            case 'S' -> b.i2s();
            case 'C' -> b.i2c();
            default -> { }
        }
    }

    static TypeKind tk(ClassDesc d) {
        return TypeKind.from(d);
    }

    static byte[] generateVH(ClassFile cf) {
        return cf.build(VH, cb -> {
            cb.withFlags(ClassFile.ACC_PUBLIC | ClassFile.ACC_FINAL);
            for (var h : HELPERS.entrySet()) {
                String[] spec = HELPER_SPEC.get(h.getKey());
                String base = spec[0];
                int coords = Integer.parseInt(spec[1]);
                char k = spec[2].charAt(0);
                MethodTypeDesc t = h.getValue();
                ClassDesc car = carrier(k);
                cb.withMethodBody(h.getKey(), t, ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b -> {
                    b.aload(0).checkcast(TVARHANDLE);
                    int slot = 1;
                    // coordinates: (receiver or null, index or 0)
                    if (coords >= 1) { b.aload(slot); slot += 1; } else b.aconst_null();
                    if (coords >= 2) { b.iload(slot); slot += 1; } else b.iconst_0();
                    List<ClassDesc> args = new ArrayList<>(List.of(OBJECT, ConstantDescs.CD_int));
                    for (int p = 1 + coords; p < t.parameterCount(); p++) {
                        ClassDesc pd = t.parameterType(p);
                        b.loadLocal(tk(pd), slot);
                        slot += tk(pd).slotSize();
                        toCarrier(b, k);
                        args.add(car);
                    }
                    String method;
                    ClassDesc ret;
                    switch (base) {
                        case "get" -> { method = "get" + kindName(k); ret = car; }
                        case "set" -> { method = "set" + kindName(k); ret = ConstantDescs.CD_void; }
                        case "cas" -> { method = "cas" + kindName(k); ret = ConstantDescs.CD_boolean; }
                        case "cax" -> { method = "cax" + kindName(k); ret = car; }
                        default -> { method = base + kindName(k); ret = car; }
                    }
                    if ((k == 'F' || k == 'D') && base.equals("getAndAdd")) {
                        // adding needs the numbers, not their bits: TVarHandle does it on the carrier
                        method = "getAndAdd" + (k == 'F' ? "FloatBits" : "DoubleBits");
                    }
                    b.invokevirtual(TVARHANDLE, method, MethodTypeDesc.of(ret, args));
                    if (!ret.equals(ConstantDescs.CD_void) && !ret.equals(ConstantDescs.CD_boolean)) fromCarrier(b, k);
                    b.return_(tk(t.returnType()));
                });
            }
        });
    }

    static byte[] generateFieldTable(ClassFile cf) {
        List<Field> fields = new ArrayList<>(FIELD_IDS.values());
        return cf.build(FIELDS, cb -> {
            cb.withFlags(ClassFile.ACC_PUBLIC | ClassFile.ACC_FINAL);
            // static int id(Class c, String name): the field's number, or -1
            // (by the class's Java name, which is the same whichever name the bytecode uses for it)
            cb.withMethodBody("id", MethodTypeDesc.of(ConstantDescs.CD_int, ConstantDescs.CD_Class, ConstantDescs.CD_String), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b -> {
                b.aload(0).invokevirtual(ConstantDescs.CD_Class, "getName", MethodTypeDesc.of(ConstantDescs.CD_String)).astore(2);
                for (int id = 0; id < fields.size(); id++) {
                    Field f = fields.get(id);
                    Label next = b.newLabel();
                    String javaName = norm(f.owner().descriptorString().substring(1, f.owner().descriptorString().length() - 1)).replace('/', '.');
                    b.ldc(javaName).aload(2).invokevirtual(ConstantDescs.CD_String, "equals", MethodTypeDesc.of(ConstantDescs.CD_boolean, OBJECT)).ifeq(next);
                    b.ldc(f.name()).aload(1).invokevirtual(ConstantDescs.CD_String, "equals", MethodTypeDesc.of(ConstantDescs.CD_boolean, OBJECT)).ifeq(next);
                    b.ldc(id).ireturn();
                    b.labelBinding(next);
                }
                b.iconst_m1().ireturn();
            });
            // static VarHandle varHandle(int id): a VarHandle on the field
            ClassDesc fieldHandle = ClassDesc.of("org.teavm.classlib.java.lang.invoke.FieldHandle");
            cb.withMethodBody("varHandle", MethodTypeDesc.of(VARHANDLE, ConstantDescs.CD_int), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b ->
                    b.new_(fieldHandle).dup().iload(0).invokespecial(fieldHandle, "<init>", MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_int)).areturn());
            // static Object declaredField(Class c, String name): the field's number, boxed
            cb.withMethodBody("declaredField", MethodTypeDesc.of(OBJECT, ConstantDescs.CD_Class, ConstantDescs.CD_String), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b -> {
                ClassDesc nsfe = ClassDesc.of("java.lang.NoSuchFieldException");
                Label found = b.newLabel();
                b.aload(0).aload(1).invokestatic(FIELDS, "id", MethodTypeDesc.of(ConstantDescs.CD_int, ConstantDescs.CD_Class, ConstantDescs.CD_String)).istore(2);
                b.iload(2).ifge(found);
                b.new_(nsfe).dup().aload(1).invokespecial(nsfe, "<init>", MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_String)).athrow();
                b.labelBinding(found);
                b.iload(2).invokestatic(ConstantDescs.CD_Integer, "valueOf", MethodTypeDesc.of(ConstantDescs.CD_Integer, ConstantDescs.CD_int)).areturn();
            });
            cb.withMethodBody("isStatic", MethodTypeDesc.of(ConstantDescs.CD_boolean, ConstantDescs.CD_int), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b -> {
                for (int id = 0; id < fields.size(); id++) {
                    if (!fields.get(id).isStatic()) continue;
                    Label next = b.newLabel();
                    b.iload(0).ldc(id).if_icmpne(next).iconst_1().ireturn().labelBinding(next);
                }
                b.iconst_0().ireturn();
            });
            // get/set per carrier: getInt(int id, Object o), setInt(int id, Object o, int v), ...
            for (char car : new char[] {'I', 'J', 'L'}) {
                ClassDesc carD = carrier(car);
                String kn = kindName(car);
                List<Integer> ids = new ArrayList<>();
                for (int id = 0; id < fields.size(); id++) if (carrier(kind(fields.get(id).type())).equals(carD)) ids.add(id);
                cb.withMethodBody("get" + kn, MethodTypeDesc.of(carD, ConstantDescs.CD_int, OBJECT), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b -> {
                    for (int id : ids) {
                        Field f = fields.get(id);
                        Label next = b.newLabel();
                        b.iload(0).ldc(id).if_icmpne(next);
                        if (f.isStatic()) b.getstatic(f.owner(), f.name(), f.type());
                        else b.aload(1).checkcast(f.owner()).getfield(f.owner(), f.name(), f.type());
                        char k = kind(f.type());
                        if (k == 'Z' || k == 'B' || k == 'S' || k == 'C') { /* already an int */ }
                        toCarrier(b, k);
                        b.return_(tk(carD));
                        b.labelBinding(next);
                    }
                    noField(b);
                });
                cb.withMethodBody("set" + kn, MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_int, OBJECT, carD), ClassFile.ACC_PUBLIC | ClassFile.ACC_STATIC, b -> {
                    for (int id : ids) {
                        Field f = fields.get(id);
                        char k = kind(f.type());
                        Label next = b.newLabel();
                        b.iload(0).ldc(id).if_icmpne(next);
                        if (!f.isStatic()) b.aload(1).checkcast(f.owner());
                        b.loadLocal(tk(carD), 2);
                        if (k == 'L') b.checkcast(f.type()); else fromCarrier(b, k);
                        if (f.isStatic()) b.putstatic(f.owner(), f.name(), f.type());
                        else b.putfield(f.owner(), f.name(), f.type());
                        b.return_();
                        b.labelBinding(next);
                    }
                    noField(b);
                });
            }
        });
    }

    static void noField(CodeBuilder b) {
        ClassDesc ise = ClassDesc.of("java.lang.IllegalStateException");
        b.new_(ise).dup().ldc("compu.tr: no such field in the field table").invokespecial(ise, "<init>", MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_String)).athrow();
    }

    // class hierarchy for stack maps: the library first (TeaVM's names map to java.*), then the JDK
    static ClassHierarchyResolver.ClassHierarchyInfo libInfo(ClassDesc d) {
        if (!d.isClassOrInterface()) return null;
        String ds = d.descriptorString();
        String internal = norm(ds.substring(1, ds.length() - 1));
        if (internal.equals("java/lang/Object")) return ClassHierarchyResolver.ClassHierarchyInfo.ofClass(null);
        ClassModel m = LIB.get(internal);
        if (m == null) return null;
        if ((m.flags().flagsMask() & ClassFile.ACC_INTERFACE) != 0) return ClassHierarchyResolver.ClassHierarchyInfo.ofInterface();
        // TeaVM declares some superclasses oddly (TThrowable "extends" RuntimeException): a chain
        // that comes back to itself is cut at Object
        Set<String> seen = new HashSet<>();
        for (ClassModel c = m; c != null; ) {
            if (!seen.add(norm(c.thisClass().asInternalName()))) return ClassHierarchyResolver.ClassHierarchyInfo.ofClass(OBJECT);
            ClassModel cur = c;
            c = cur.superclass().map(s -> LIB.get(norm(s.asInternalName()))).orElse(null);
        }
        return ClassHierarchyResolver.ClassHierarchyInfo.ofClass(m.superclass().map(ClassEntry::asSymbol).orElse(null));
    }

    public static void main(String[] args) throws Exception {
        ClassHierarchyResolver lib = MemoryAccess::libInfo;
        ClassFile cf = ClassFile.of(ClassFile.StackMapsOption.GENERATE_STACK_MAPS, ClassFile.ConstantPoolSharingOption.NEW_POOL,
                ClassFile.ClassHierarchyResolverOption.of(lib.orElse(ClassHierarchyResolver.defaultResolver())
                        .orElse(name -> ClassHierarchyResolver.ClassHierarchyInfo.ofClass(OBJECT))));
        try (Stream<Path> s = Files.walk(Path.of(args[0]))) {
            for (Path p : (Iterable<Path>) s.filter(p -> p.toString().endsWith(".class"))::iterator) {
                ClassModel c = ClassFile.of().parse(Files.readAllBytes(p));
                LIB.put(norm(c.thisClass().asInternalName()), c);
            }
        }
        Path in = Path.of(args[1]), out = Path.of(args[2]);
        List<Path> classes;
        try (Stream<Path> s = Files.walk(in)) {
            classes = s.filter(p -> p.toString().endsWith(".class")).sorted().toList();
        }
        int changed = 0;
        for (Path p : classes) {
            ClassModel m = cf.parse(Files.readAllBytes(p));
            byte[] b = process(cf, m);
            if (b != null) {
                Path o = out.resolve(in.relativize(p));
                Files.createDirectories(o.getParent());
                Files.write(o, b);
                changed++;
            }
        }
        Path vh = out.resolve("org/teavm/classlib/jdk/internal/computr/VH.class");
        Files.createDirectories(vh.getParent());
        Files.write(vh, generateVH(cf));
        Files.write(out.resolve("org/teavm/classlib/jdk/internal/computr/FieldTable.class"), generateFieldTable(cf));
        System.out.println(changed + " classes changed, " + HELPERS.size() + " VarHandle call forms, " + FIELD_IDS.size() + " fields: " + FIELD_IDS.keySet());
    }
}
