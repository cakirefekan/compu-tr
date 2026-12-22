// compu.tr classlib tool: copies class files of the running JDK (jrt:/java.base/...) into a folder,
// so the compile library holds the real JDK 25 API for the classes a module adds.
//   java JrtCopy.java <outDir> java/util/Locale$Category java/util/regex/Pattern* ...
// A name ending in "*" also copies its nested classes (Pattern$Node, ...).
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
            String simple = name.substring(name.lastIndexOf('/') + 1);
            try (var files = Files.list(dir)) {
                for (Path src : (Iterable<Path>) files::iterator) {
                    String f = src.getFileName().toString();
                    if (f.equals(simple + ".class") || (nested && f.startsWith(simple + "$") && f.endsWith(".class"))) {
                        Path dst = out.resolve(base.relativize(src).toString());
                        Files.createDirectories(dst.getParent());
                        Files.copy(src, dst, StandardCopyOption.REPLACE_EXISTING);
                    }
                }
            }
        }
    }
}
