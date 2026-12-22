// compu.tr classlib tool (JDK 25, java.lang.classfile): adds package exports to the compile
// library's module-info.class. javac sees only the packages java.base exports, so a package a
// module adds (java.util.concurrent.locks) must be exported too.
//
//   java ModuleExports.java <module-info.class> <out.class> <package/name>...
import java.lang.classfile.*;
import java.lang.classfile.attribute.*;
import java.lang.constant.PackageDesc;
import java.nio.file.*;
import java.util.*;

public class ModuleExports {
    public static void main(String[] args) throws Exception {
        ClassFile cf = ClassFile.of();
        ClassModel m = cf.parse(Files.readAllBytes(Path.of(args[0])));
        byte[] out = cf.transformClass(m, (cb, e) -> {
            if (e instanceof ModuleAttribute ma) {
                List<ModuleExportInfo> exports = new ArrayList<>(ma.exports());
                Set<String> have = new HashSet<>();
                for (ModuleExportInfo x : exports) have.add(x.exportedPackage().asSymbol().internalName());
                for (int i = 2; i < args.length; i++) {
                    if (have.add(args[i])) exports.add(ModuleExportInfo.of(PackageDesc.ofInternalName(args[i]), 0));
                }
                cb.with(ModuleAttribute.of(ma.moduleName(), ma.moduleFlagsMask(), ma.moduleVersion().orElse(null),
                        ma.requires(), exports, ma.opens(), ma.uses(), ma.provides()));
            } else {
                cb.with(e);
            }
        });
        Files.write(Path.of(args[1]), out);
    }
}
