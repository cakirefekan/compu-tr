// compu.tr classlib tool (JDK 25, java.lang.classfile): points calls of a method at another
// method of the same class, in given classes.
//
//   java Retarget.java <inDir> <outDir> <rulesFile>
//
// rulesFile: one rule per line, "java/lang/String.toLowerCase()Ljava/lang/String; toLowerCase$orig"
// (another method of the same class) or "... some/Owner.name" (a static method of another class,
// for a static call).
// The owner matches by Java name (TeaVM's org/teavm/classlib/java/lang/TString is java/lang/String)
// and the descriptor by Java names too. Every class in inDir is rewritten where it makes such a
// call; changed classes go to outDir. Used to keep the library's own calls on a behaviour that a
// mixin changed for programs (String.toLowerCase() follows the default locale in programs, as in
// the JDK, while the library's own uses stay locale-independent, as the JDK's own code is).
import java.lang.classfile.*;
import java.lang.classfile.instruction.*;
import java.lang.constant.ClassDesc;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class Retarget {
    static String norm(String internal) {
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

    public static void main(String[] args) throws Exception {
        Path in = Path.of(args[0]), out = Path.of(args[1]);
        Map<String, String> rules = new HashMap<>();
        for (String l : Files.readAllLines(Path.of(args[2]))) {
            if (l.isBlank()) continue;
            String[] p = l.trim().split("\\s+");
            rules.put(p[0], p[1]);
        }
        ClassFile cf = ClassFile.of(ClassFile.ConstantPoolSharingOption.NEW_POOL, ClassFile.StackMapsOption.DROP_STACK_MAPS);
        int changed = 0;
        try (Stream<Path> s = Files.walk(in)) {
            for (Path p : (Iterable<Path>) s.filter(f -> f.toString().endsWith(".class"))::iterator) {
                ClassModel m = ClassFile.of().parse(Files.readAllBytes(p));
                boolean[] hit = {false};
                for (MethodModel mm : m.methods()) {
                    mm.code().ifPresent(code -> code.forEach(e -> {
                        if (e instanceof InvokeInstruction i && rules.containsKey(key(i))) hit[0] = true;
                    }));
                }
                if (!hit[0]) continue;
                byte[] b = cf.transformClass(m, ClassTransform.transformingMethodBodies((cob, e) -> {
                    if (e instanceof InvokeInstruction i && rules.containsKey(key(i))) {
                        String to = rules.get(key(i));
                        int dot = to.lastIndexOf('.');
                        if (dot > 0) {
                            // Owner.name: a static method of another class
                            cob.invokestatic(ClassDesc.ofInternalName(to.substring(0, dot)), to.substring(dot + 1), i.typeSymbol());
                        } else {
                            cob.invoke(i.opcode(), i.owner().asSymbol(), to, i.typeSymbol(), i.isInterface());
                        }
                    } else {
                        cob.with(e);
                    }
                }));
                Path o = out.resolve(in.relativize(p));
                Files.createDirectories(o.getParent());
                Files.write(o, b);
                changed++;
            }
        }
        System.out.println(changed + " classes retargeted");
    }

    static String key(InvokeInstruction i) {
        return norm(i.owner().asInternalName()) + "." + i.name().stringValue() + normDesc(i.typeSymbol().descriptorString());
    }
}
