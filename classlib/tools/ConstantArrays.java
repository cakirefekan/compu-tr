// compu.tr classlib tool (JDK 25, java.lang.classfile): turns large array constants into data.
//
//   java ConstantArrays.java <inDir> <outDir> [minElements]
//
// javac compiles an array initializer ({1, 2, 3, ...}) into one store instruction per element, so
// a table of thousands of numbers (Unicode script ranges, case tables) becomes a static
// initializer of tens of thousands of instructions. TeaVM's compiler is slow on such methods and
// every program that reaches the class pays for it. This tool replaces such a sequence with one
// string constant and a call that decodes it (jdk.internal.computr.ArrayData):
//   int[], short[], char[], byte[], long[], boolean[], float[], double[] of constants;
//   String[] of constants and nulls;
//   arrays of the constants of one enum (by their ordinals; the array keeps its type).
// The values are encoded in chars 0..0x7FFF (no surrogates): 14 bits each, the top bit marks a
// following char. Only classes with a sequence of at least minElements (default 64) change;
// changed classes go to outDir.
import java.lang.classfile.*;
import java.lang.classfile.instruction.*;
import java.lang.constant.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class ConstantArrays {
    static final ClassDesc DATA = ClassDesc.of("org.teavm.classlib.jdk.internal.computr.ArrayData");
    static int min = 64;
    static final Map<String, Boolean> ENUMS = new HashMap<>();   // internal name -> is an enum
    static Path lib;

    static boolean isEnum(ClassDesc d) {
        String ds = d.descriptorString();
        String n = ds.substring(1, ds.length() - 1);
        return ENUMS.computeIfAbsent(n, k -> {
            try {
                Path p = lib.resolve(k + ".class");
                if (!Files.exists(p)) return false;
                ClassModel m = ClassFile.of().parse(Files.readAllBytes(p));
                return (m.flags().flagsMask() & ClassFile.ACC_ENUM) != 0;
            } catch (Exception e) {
                return false;
            }
        });
    }

    // ---- encoding (mirrored by ArrayData)

    static void varint(StringBuilder b, long v) {
        while (true) {
            int chunk = (int) (v & 0x3FFF);
            v >>>= 14;
            if (v == 0) {
                b.append((char) chunk);
                return;
            }
            b.append((char) (chunk | 0x4000));
        }
    }

    static long zigzag(long v) {
        return (v << 1) ^ (v >> 63);
    }

    // ---- recognizing a sequence

    record Seq(int start, int end, TypeKind kind, ClassDesc component, int length, Object[] values) { }

    static Integer intConst(CodeElement e) {
        if (e instanceof ConstantInstruction c && c.constantValue() instanceof Integer i) return i;
        return null;
    }

    // a constant element value for an array of this kind, or NOT if e is none
    static final Object NOT = new Object();

    static Object value(CodeElement e, TypeKind kind, ClassDesc component) {
        if (kind == TypeKind.REFERENCE) {
            if (e instanceof ConstantInstruction c && c.opcode() == Opcode.ACONST_NULL) return null;
            if (component.equals(ConstantDescs.CD_String) && e instanceof ConstantInstruction c && c.constantValue() instanceof String s) return s;
            if (e instanceof FieldInstruction f && f.opcode() == Opcode.GETSTATIC && f.owner().asSymbol().equals(component)
                    && f.typeSymbol().equals(component) && isEnum(component)) return f;
            return NOT;
        }
        if (e instanceof ConstantInstruction c) {
            Object v = c.constantValue();
            switch (kind) {
                case LONG: if (v instanceof Long) return v; break;
                case FLOAT: if (v instanceof Float) return v; break;
                case DOUBLE: if (v instanceof Double) return v; break;
                default: if (v instanceof Integer) return v; break;
            }
        }
        return NOT;
    }

    static Opcode store(TypeKind kind) {
        return switch (kind) {
            case INT -> Opcode.IASTORE; case LONG -> Opcode.LASTORE; case FLOAT -> Opcode.FASTORE; case DOUBLE -> Opcode.DASTORE;
            case BYTE, BOOLEAN -> Opcode.BASTORE; case CHAR -> Opcode.CASTORE; case SHORT -> Opcode.SASTORE; default -> Opcode.AASTORE;
        };
    }

    static List<Seq> find(List<CodeElement> code) {
        List<Seq> out = new ArrayList<>();
        // only instructions count for the pattern; labels and line numbers in between are allowed
        // only where no branch can land (no label is a target inside the sequence: javac emits none)
        for (int i = 0; i + 1 < code.size(); i++) {
            Integer len = intConst(code.get(i));
            if (len == null || len < min) continue;
            CodeElement n = code.get(i + 1);
            TypeKind kind;
            ClassDesc component;
            if (n instanceof NewPrimitiveArrayInstruction p) {
                kind = p.typeKind();
                component = null;
            } else if (n instanceof NewReferenceArrayInstruction r) {
                kind = TypeKind.REFERENCE;
                component = r.componentType().asSymbol();
            } else {
                continue;
            }
            Object[] values = new Object[len];
            if (kind == TypeKind.REFERENCE) Arrays.fill(values, null);
            int j = i + 2, count = 0;
            while (true) {
                int k = j;
                while (k < code.size() && !(code.get(k) instanceof Instruction)) k++;
                if (k + 3 >= code.size() || !(code.get(k) instanceof StackInstruction s) || s.opcode() != Opcode.DUP) break;
                Integer idx = intConst(code.get(k + 1));
                if (idx == null || idx < 0 || idx >= len) break;
                Object v = value(code.get(k + 2), kind, component);
                if (v == NOT) break;
                if (!(code.get(k + 3) instanceof ArrayStoreInstruction st) || st.opcode() != store(kind)) break;
                values[idx] = v;
                count++;
                j = k + 4;
            }
            if (count >= min) {
                out.add(new Seq(i, j, kind, component, len, values));
                i = j - 1;
            }
        }
        return out;
    }

    // ---- emitting the decoding

    static void ldcLong(CodeBuilder b, String s) {
        // string constants are limited to 65535 bytes (modified UTF-8, up to 3 bytes a char)
        int chunk = 20000;
        if (s.length() <= chunk) {
            b.ldc(s);
            return;
        }
        b.ldc(s.substring(0, chunk));
        for (int p = chunk; p < s.length(); p += chunk) {
            b.ldc(s.substring(p, Math.min(s.length(), p + chunk)));
            b.invokevirtual(ConstantDescs.CD_String, "concat", MethodTypeDesc.of(ConstantDescs.CD_String, ConstantDescs.CD_String));
        }
    }

    static void emit(CodeBuilder b, Seq s) {
        StringBuilder enc = new StringBuilder();
        varint(enc, s.length);
        switch (s.kind) {
            case REFERENCE -> {
                if (s.component.equals(ConstantDescs.CD_String)) {
                    for (Object v : s.values) {
                        if (v == null) {
                            varint(enc, 0);
                        } else {
                            String str = (String) v;
                            varint(enc, str.length() + 1L);
                            for (char c : str.toCharArray()) varint(enc, c);
                        }
                    }
                    ldcLong(b, enc.toString());
                    b.invokestatic(DATA, "strings", MethodTypeDesc.of(ConstantDescs.CD_String.arrayType(), ConstantDescs.CD_String));
                } else {
                    // enum constants: ordinal + 1 (0 for null), read against values()
                    List<String> names = new ArrayList<>();
                    for (Object v : s.values) {
                        if (v == null) {
                            varint(enc, 0);
                        } else {
                            String n = ((FieldInstruction) v).name().stringValue();
                            int k = names.indexOf(n);
                            if (k < 0) {
                                names.add(n);
                                k = names.size() - 1;
                            }
                            varint(enc, k + 1L);
                        }
                    }
                    // a new array of the type, the distinct constants, then pick(array, constants, encoded)
                    b.ldc(s.length).anewarray(s.component);
                    b.ldc(names.size()).anewarray(s.component);
                    for (int k = 0; k < names.size(); k++) {
                        b.dup().ldc(k).getstatic(s.component, names.get(k), s.component).aastore();
                    }
                    ldcLong(b, enc.toString());
                    b.invokestatic(DATA, "pick", MethodTypeDesc.of(ConstantDescs.CD_Object.arrayType(), ConstantDescs.CD_Object.arrayType(), ConstantDescs.CD_Object.arrayType(), ConstantDescs.CD_String));
                    b.checkcast(s.component.arrayType());
                }
            }
            case LONG -> {
                for (Object v : s.values) varint(enc, zigzag(v == null ? 0 : (Long) v));
                ldcLong(b, enc.toString());
                b.invokestatic(DATA, "longs", MethodTypeDesc.of(ConstantDescs.CD_long.arrayType(), ConstantDescs.CD_String));
            }
            case DOUBLE -> {
                for (Object v : s.values) varint(enc, zigzag(Double.doubleToRawLongBits(v == null ? 0 : (Double) v)));
                ldcLong(b, enc.toString());
                b.invokestatic(DATA, "doubles", MethodTypeDesc.of(ConstantDescs.CD_double.arrayType(), ConstantDescs.CD_String));
            }
            case FLOAT -> {
                for (Object v : s.values) varint(enc, zigzag(Float.floatToRawIntBits(v == null ? 0 : (Float) v)));
                ldcLong(b, enc.toString());
                b.invokestatic(DATA, "floats", MethodTypeDesc.of(ConstantDescs.CD_float.arrayType(), ConstantDescs.CD_String));
            }
            default -> {
                for (Object v : s.values) varint(enc, zigzag(v == null ? 0 : (Integer) v));
                ldcLong(b, enc.toString());
                String m = switch (s.kind) { case INT -> "ints"; case SHORT -> "shorts"; case CHAR -> "chars"; case BYTE -> "bytes"; case BOOLEAN -> "booleans"; default -> throw new IllegalStateException(); };
                ClassDesc arr = switch (s.kind) { case INT -> ConstantDescs.CD_int; case SHORT -> ConstantDescs.CD_short; case CHAR -> ConstantDescs.CD_char; case BYTE -> ConstantDescs.CD_byte; default -> ConstantDescs.CD_boolean; };
                b.invokestatic(DATA, m, MethodTypeDesc.of(arr.arrayType(), ConstantDescs.CD_String));
            }
        }
    }

    public static void main(String[] args) throws Exception {
        Path in = Path.of(args[0]), out = Path.of(args[1]);
        lib = in;
        if (args.length > 2) min = Integer.parseInt(args[2]);
        ClassFile cf = ClassFile.of(ClassFile.StackMapsOption.DROP_STACK_MAPS, ClassFile.ConstantPoolSharingOption.NEW_POOL);
        List<Path> files;
        try (Stream<Path> s = Files.walk(in)) {
            files = s.filter(p -> p.toString().endsWith(".class")).toList();
        }
        int changed = 0, sequences = 0;
        for (Path p : files) {
            ClassModel m = ClassFile.of().parse(Files.readAllBytes(p));
            Map<String, List<Seq>> found = new HashMap<>();
            for (MethodModel mm : m.methods()) {
                mm.code().ifPresent(code -> {
                    List<Seq> seqs = find(code.elementList());
                    if (!seqs.isEmpty()) found.put(mm.methodName().stringValue() + mm.methodTypeSymbol().descriptorString(), seqs);
                });
            }
            if (found.isEmpty()) continue;
            byte[] b = cf.transformClass(m, (cb, ce) -> {
                if (ce instanceof MethodModel mm && found.containsKey(mm.methodName().stringValue() + mm.methodTypeSymbol().descriptorString())) {
                    List<Seq> seqs = found.get(mm.methodName().stringValue() + mm.methodTypeSymbol().descriptorString());
                    cb.withMethod(mm.methodName().stringValue(), mm.methodTypeSymbol(), mm.flags().flagsMask(), mb -> {
                        for (MethodElement me : mm) {
                            if (!(me instanceof CodeModel code)) {
                                mb.with(me);
                                continue;
                            }
                            mb.withCode(cob -> {
                                List<CodeElement> list = code.elementList();
                                int next = 0;
                                for (int i = 0; i < list.size(); i++) {
                                    if (next < seqs.size() && i == seqs.get(next).start()) {
                                        emit(cob, seqs.get(next));
                                        i = seqs.get(next).end() - 1;
                                        next++;
                                        continue;
                                    }
                                    CodeElement e = list.get(i);
                                    cob.with(e);
                                }
                            });
                        }
                    });
                } else {
                    cb.with(ce);
                }
            });
            Path o = out.resolve(in.relativize(p));
            Files.createDirectories(o.getParent());
            Files.write(o, b);
            changed++;
            sequences += found.values().stream().mapToInt(List::size).sum();
        }
        System.out.println(changed + " classes, " + sequences + " array constants turned into data");
    }
}
