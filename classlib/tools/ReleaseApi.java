// The Java version choice of the IDE (Java 8, 11, 17, 21, 25): one compile class library per release,
// cut from compile-classlib-teavm.bin down to the public API that release has, using the JDK's
// own per-release signatures (lib/ct.sym, the data `javac --release N` uses). javac then reports
// a library class or method that is newer than the chosen release ("cannot find symbol"), as a
// real JDK of that version would. The runtime class library is the same for every release.
//
//   java classlib/tools/ReleaseApi.java <compile-classlib-teavm.bin> <out dir> 8 11 17 21 25
// writes <out dir>/compile-classlib-teavm-<N>.bin and api-gaps-<N>.json for each release (run with
// JDK 25: ct.sym has every release from 8 to 25). Run it again whenever compile-classlib-teavm.bin
// is rebuilt.
//
// For each java/ and javax/ class of the library:
//  - a JDK API class that this release does not have (java/lang/Record in 8) is left out;
//  - a class this release has keeps only the public and protected fields and methods the release
//    has (List.of is not in 8), and the supertypes the release has (List extends Collection before
//    21, not SequencedCollection), with the library's own names for the type variables;
//  - classes that were never JDK API (TeaVM's implementation classes, java/nio/NativeBuffer) stay,
//    but not public: library code may still refer to them, the student's code cannot (code that
//    compiles here must compile on a real JDK);
//  - the classes javac's code generation needs at every level (java/lang/invoke, java/lang/runtime)
//    stay as they are.
// api-gaps-<N>.json: what that release's JDK has and the library does not (yet), for the IDE:
//   {"members": {"java/lang/String": ["indent(I)Ljava/lang/String;", ...]}, "classes": [...]}
// (public and protected API; classes only in packages the library has).
// The archives are gzip-compressed lists of [u16 name length][name][u32 size][bytes] entries.
import java.io.*;
import java.lang.classfile.*;
import java.lang.classfile.attribute.*;
import java.lang.reflect.AccessFlag;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;

public class ReleaseApi {
    public static void main(String[] args) throws Exception {
        if (args.length < 3) {
            System.err.println("usage: java ReleaseApi.java <compile-classlib-teavm.bin> <out dir> <release>...");
            System.exit(2);
        }
        Path in = Path.of(args[0]), outDir = Path.of(args[1]);
        List<String> names = new ArrayList<>();
        List<byte[]> datas = new ArrayList<>();
        try (var din = new DataInputStream(new BufferedInputStream(new GZIPInputStream(Files.newInputStream(in))))) {
            while (true) {
                int n;
                try { n = din.readUnsignedShort(); } catch (EOFException eof) { break; }
                names.add(new String(din.readNBytes(n), "UTF-8"));
                datas.add(din.readNBytes(din.readInt()));
            }
        }
        Path ctSym = Path.of(System.getProperty("java.home"), "lib", "ct.sym");
        for (int k = 2; k < args.length; k++) {
            int release = Integer.parseInt(args[k]);
            Path out = outDir.resolve("compile-classlib-teavm-" + release + ".bin");
            cut(names, datas, ctSym, release, out, outDir.resolve("api-gaps-" + release + ".json"));
        }
    }

    // ct.sym folder names list the releases a file belongs to, one character each: 8, 9, A (10) ...
    static char releaseChar(int release) {
        return release <= 9 ? (char) ('0' + release) : (char) ('A' + release - 10);
    }

    static boolean isLibraryApi(String name) {
        return name.endsWith(".class") && (name.startsWith("java/") || name.startsWith("javax/"))
                && !name.startsWith("java/lang/invoke/") && !name.startsWith("java/lang/runtime/");
    }

    static boolean isApi(AccessFlags f) {
        return f.has(AccessFlag.PUBLIC) || f.has(AccessFlag.PROTECTED);
    }

    static void cut(List<String> names, List<byte[]> datas, Path ctSym, int release, Path out, Path gapsOut) throws IOException {
        char letter = releaseChar(release);
        Map<String, byte[]> sigs = new HashMap<>();      // class (java/util/List) -> its signature in this release
        Set<String> everApi = new HashSet<>();           // classes that are JDK API in some release
        try (ZipFile zf = new ZipFile(ctSym.toFile())) {
            for (var e : Collections.list(zf.entries())) {
                String n = e.getName();
                if (!n.endsWith(".sig")) continue;
                String[] parts = n.split("/", 3);         // releases / module / class path
                if (parts.length < 3) continue;
                String cls = parts[2].substring(0, parts[2].length() - 4);
                everApi.add(cls);
                if (parts[0].indexOf(letter) < 0) continue;
                try (var s = zf.getInputStream(e)) { sigs.put(cls, s.readAllBytes()); }
            }
        }
        if (sigs.isEmpty()) throw new IllegalArgumentException("ct.sym has no release " + release);

        Set<String> present = new HashSet<>();           // classes this cut keeps
        for (String nm : names) {
            if (!nm.endsWith(".class")) continue;
            String c = nm.substring(0, nm.length() - 6);
            if (!(isLibraryApi(nm) && sigs.get(c) == null && everApi.contains(c))) present.add(c);
        }

        var cf = ClassFile.of();
        int dropped = 0, trimmed = 0, removedMembers = 0, hidden = 0;
        Map<String, List<String>> gapMembers = new TreeMap<>();
        Set<String> libPackages = new HashSet<>();
        var buf = new ByteArrayOutputStream();
        var dout = new DataOutputStream(buf);
        for (int k = 0; k < names.size(); k++) {
            String name = names.get(k);
            byte[] data = datas.get(k);
            if (isLibraryApi(name)) {
                String cls = name.substring(0, name.length() - 6);
                ClassModel cm = cf.parse(data);
                byte[] sig = sigs.get(cls);
                if (sig == null) {
                    if (isApi(cm.flags()) && everApi.contains(cls)) { dropped++; continue; }
                    if (!everApi.contains(cls) && cm.flags().has(AccessFlag.PUBLIC)) { data = hide(cf, cm); hidden++; }
                } else {
                    libPackages.add(cls.substring(0, cls.lastIndexOf('/')));
                    ClassModel sm = cf.parse(sig);
                    int[] removed = {0};
                    data = trim(cf, cm, sm, present, removed);
                    if (removed[0] > 0) { trimmed++; removedMembers += removed[0]; }
                    List<String> gaps = missing(cm, sm);
                    if (!gaps.isEmpty()) gapMembers.put(cls, gaps);
                }
            }
            byte[] nb = name.getBytes("UTF-8");
            dout.writeShort(nb.length); dout.write(nb); dout.writeInt(data.length); dout.write(data);
        }
        dout.flush();
        try (var gz = new GZIPOutputStream(Files.newOutputStream(out))) { gz.write(buf.toByteArray()); }
        // public JDK classes of this release in the library's packages that the library lacks
        List<String> gapClasses = new ArrayList<>();
        for (var e : new TreeMap<>(sigs).entrySet()) {
            String c = e.getKey();
            int slash = c.lastIndexOf('/');
            if (slash < 0 || !libPackages.contains(c.substring(0, slash)) || present.contains(c) || names.contains(c + ".class")) continue;
            if (cf.parse(e.getValue()).flags().has(AccessFlag.PUBLIC)) gapClasses.add(c);
        }
        var json = new StringBuilder("{\"release\":").append(release).append(",\"members\":{");
        boolean first = true;
        for (var e : gapMembers.entrySet()) {
            json.append(first ? "" : ",").append('"').append(e.getKey()).append("\":[");
            for (int q = 0; q < e.getValue().size(); q++) json.append(q > 0 ? "," : "").append('"').append(e.getValue().get(q)).append('"');
            json.append(']');
            first = false;
        }
        json.append("},\"classes\":[");
        for (int q = 0; q < gapClasses.size(); q++) json.append(q > 0 ? "," : "").append('"').append(gapClasses.get(q)).append('"');
        json.append("]}\n");
        Files.writeString(gapsOut, json);
        int gapCount = gapMembers.values().stream().mapToInt(List::size).sum();
        System.out.printf("Java %d: %d classes left out, %d members removed from %d classes, %d TeaVM classes made non-public; "
                + "not (yet) in the library: %d members, %d classes -> %s%n",
                release, dropped, removedMembers, trimmed, hidden, gapCount, gapClasses.size(), out);
    }

    // the release's public and protected members the library class does not have: name + descriptor
    static List<String> missing(ClassModel cm, ClassModel sm) {
        Set<String> have = new HashSet<>();
        cm.methods().forEach(m -> have.add(m.methodName().stringValue() + m.methodType().stringValue()));
        cm.fields().forEach(f -> have.add(f.fieldName().stringValue() + ":" + f.fieldType().stringValue()));
        List<String> out = new ArrayList<>();
        for (var m : sm.methods()) {
            String k = m.methodName().stringValue() + m.methodType().stringValue();
            if (isApi(m.flags()) && !m.flags().has(AccessFlag.SYNTHETIC) && !have.contains(k)) out.add(k);
        }
        for (var f : sm.fields()) {
            String k = f.fieldName().stringValue() + ":" + f.fieldType().stringValue();
            if (isApi(f.flags()) && !have.contains(k)) out.add(k);
        }
        Collections.sort(out);
        return out;
    }

    // a TeaVM implementation class, kept for the library's own use but not public (also as a
    // nested class: its InnerClasses entry)
    static byte[] hide(ClassFile cf, ClassModel cm) {
        String self = cm.thisClass().asInternalName();
        return cf.transformClass(cm, (cb, el) -> {
            if (el instanceof AccessFlags af) { cb.withFlags(af.flagsMask() & ~0x0001); return; }
            if (el instanceof InnerClassesAttribute ic) {
                cb.with(InnerClassesAttribute.of(ic.classes().stream().map(x -> x.innerClass().asInternalName().equals(self)
                        ? InnerClassInfo.of(x.innerClass(), x.outerClass(), x.innerName(), x.flagsMask() & ~0x0001) : x).toList()));
                return;
            }
            cb.with(el);
        });
    }

    static byte[] trim(ClassFile cf, ClassModel cm, ClassModel sm, Set<String> present, int[] removed) {
        Set<String> keep = new HashSet<>();
        sm.methods().forEach(m -> keep.add("m" + m.methodName().stringValue() + m.methodType().stringValue()));
        sm.fields().forEach(f -> keep.add("f" + f.fieldName().stringValue() + f.fieldType().stringValue()));
        ClassTransform members = (cb, el) -> {
            if (el instanceof Superclass || el instanceof Interfaces || el instanceof SignatureAttribute) return;
            if (el instanceof MethodModel m && isApi(m.flags()) && !keep.contains("m" + m.methodName().stringValue() + m.methodType().stringValue())) { removed[0]++; return; }
            if (el instanceof FieldModel f && isApi(f.flags()) && !keep.contains("f" + f.fieldName().stringValue() + f.fieldType().stringValue())) { removed[0]++; return; }
            cb.with(el);
        };
        return cf.transformClass(cm, members.andThen(ClassTransform.endHandler(cb -> {
            cm.superclass().ifPresent(sc -> cb.withSuperclass(sc.asSymbol()));
            cb.withInterfaceSymbols(sm.interfaces().stream().filter(ci -> present.contains(ci.asInternalName())).map(ci -> ci.asSymbol()).toList());
            var libSig = cm.findAttribute(Attributes.signature()).map(SignatureAttribute::asClassSignature);
            if (libSig.isEmpty()) return;
            var ls = libSig.get();
            var relSig = sm.findAttribute(Attributes.signature()).map(SignatureAttribute::asClassSignature);
            Signature.ClassTypeSig[] ifs;
            if (relSig.isPresent() && relSig.get().typeParameters().size() == ls.typeParameters().size()) {
                // the release's generic supertypes, with the library's type variable names
                Map<String, String> rename = new HashMap<>();
                for (int q = 0; q < ls.typeParameters().size(); q++)
                    rename.put(relSig.get().typeParameters().get(q).identifier(), ls.typeParameters().get(q).identifier());
                ifs = relSig.get().superinterfaceSignatures().stream().filter(x -> present.contains(x.className()))
                        .map(x -> (Signature.ClassTypeSig) rename(x, rename)).toArray(Signature.ClassTypeSig[]::new);
            } else {
                Set<String> relIfaces = new HashSet<>();
                sm.interfaces().forEach(ci -> relIfaces.add(ci.asInternalName()));
                ifs = ls.superinterfaceSignatures().stream().filter(x -> relIfaces.contains(x.className()) && present.contains(x.className()))
                        .toArray(Signature.ClassTypeSig[]::new);
            }
            cb.with(SignatureAttribute.of(ClassSignature.of(ls.typeParameters(), ls.superclassSignature(), ifs)));
        })));
    }

    static Signature rename(Signature sig, Map<String, String> names) {
        if (sig instanceof Signature.TypeVarSig tv) return Signature.TypeVarSig.of(names.getOrDefault(tv.identifier(), tv.identifier()));
        if (sig instanceof Signature.ArrayTypeSig at) return Signature.ArrayTypeSig.of(rename(at.componentSignature(), names));
        if (sig instanceof Signature.ClassTypeSig ct) {
            var args = ct.typeArgs().stream().map(a -> switch (a) {
                case Signature.TypeArg.Unbounded u -> u;
                case Signature.TypeArg.Bounded b -> Signature.TypeArg.bounded(b.wildcardIndicator(), (Signature.RefTypeSig) rename(b.boundType(), names));
            }).toArray(Signature.TypeArg[]::new);
            var outer = ct.outerType().map(o -> (Signature.ClassTypeSig) rename(o, names)).orElse(null);
            return outer == null ? Signature.ClassTypeSig.of(ct.className(), args) : Signature.ClassTypeSig.of(outer, ct.className(), args);
        }
        return sig;
    }
}
