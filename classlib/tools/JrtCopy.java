// compu.tr classlib tool: copies class files of the running JDK (jrt:/java.base/...) into a folder,
// so the compile library holds the real JDK 25 API for the classes a module adds.
//   java JrtCopy.java <outDir> java/util/Locale$Category java/util/regex/Pattern* ...
// A name ending in "*" also copies its nested classes (Pattern$Node, ...). A class outside java.base
// (java/net/http/HttpClient, module java.net.http) is found in the module that has its package.
import java.net.URI;
import java.nio.file.*;

public class JrtCopy {
    public static void main(String[] args) throws Exception {
        FileSystem jrt = FileSystems.getFileSystem(URI.create("jrt:/"));
        Path out = Path.of(args[0]);
        Path base = jrt.getPath("modules", "java.base");
        for (int i = 1; i < args.length; i++) {
            String name = args[i];
            boolean nested = name.endsWith("*");
            if (nested) name = name.substring(0, name.length() - 1);
            Path dir = base.resolve(name).getParent();
            Path root = base;
            if (!Files.isDirectory(dir)) {
                String pkg = name.substring(0, name.lastIndexOf('/'));
                try (var mods = Files.list(jrt.getPath("modules"))) {
                    for (Path m : (Iterable<Path>) mods::iterator) {
                        if (Files.isDirectory(m.resolve(pkg))) {
                            root = m;
                            dir = m.resolve(pkg);
                            break;
                        }
                    }
                }
            }
            String simple = name.substring(name.lastIndexOf('/') + 1);
            try (var files = Files.list(dir)) {
                for (Path src : (Iterable<Path>) files::iterator) {
                    String f = src.getFileName().toString();
                    if (f.equals(simple + ".class") || (nested && f.startsWith(simple + "$") && f.endsWith(".class"))) {
                        Path dst = out.resolve(root.relativize(src).toString());
                        Files.createDirectories(dst.getParent());
                        Files.copy(src, dst, StandardCopyOption.REPLACE_EXISTING);
                    }
                }
            }
        }
    }
}
