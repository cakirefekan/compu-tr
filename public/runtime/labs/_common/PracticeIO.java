// Console helper for check programs: runs a student's main with given keyboard input and
// returns what it printed. The browser's Java library has no System.setIn, so the input goes
// to the practice java.util.Scanner (vendor/teavm/src) that every Scanner(System.in) reads.
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;

public class PracticeIO {
    public static String run(Runnable program, String stdin) {
        java.util.Scanner.practiceSetInput(stdin);
        PrintStream old = System.out;
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        PrintStream ps = new PrintStream(buf, true);
        System.setOut(ps);
        try {
            program.run();
        } finally {
            ps.flush();
            System.setOut(old);
        }
        return new String(buf.toByteArray());
    }
}
