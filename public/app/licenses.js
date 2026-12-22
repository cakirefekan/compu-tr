// The licenses of compu.tr and of what it is built from, in the interface's language (the Licenses
// dialog of the IDE). public/licenses/index.html is the same list as a page: keep the two in step.
// file: the license's text in /licenses/ (shown in the dialog); src: the component's source.
export const LICENSES = {
  intro: {
    tr: ["compu.tr açık kaynaktır. Bütün kaynak kodu, kullandığımız bileşenlerde yaptığımız değişiklikler dahil, GitHub'dadır.",
      "compu.tr'de yazdığınız programlar size aittir. Java kütüphanesinin lisansındaki Classpath istisnası sayesinde programlarınız bu lisanslara tabi değildir."],
    en: ["compu.tr is open source. All of its source, including our changes to the components below, is on GitHub.",
      "The programs you write in compu.tr are yours. The Classpath Exception of the Java library's license keeps them free of these licenses."],
  },
  items: [
    { tr: "compu.tr'nin kendi kodu", en: "compu.tr's own code", license: "Apache License 2.0", file: "Apache-2.0.txt", src: "https://github.com/cakirefekan/compu-tr" },
    { tr: "OpenJDK 25: javac derleyicisi ve Java kütüphanesinin OpenJDK'dan gelen sınıfları", en: "OpenJDK 25: the javac compiler and the Java library's classes that come from OpenJDK",
      license: { tr: "GPL 2.0, Classpath istisnasıyla", en: "GPL 2.0 with the Classpath Exception" }, file: "GPL-2.0-with-Classpath-exception.txt", src: "https://github.com/openjdk/jdk25u" },
    { tr: "TeaVM ve teavm-javac", en: "TeaVM and teavm-javac", license: "Apache License 2.0", file: "Apache-2.0.txt", src: "https://github.com/konsoletyper/teavm-javac" },
    { tr: "CodeMirror 6 ve Lezer (düzenleyici)", en: "CodeMirror 6 and Lezer (the editor)", license: "MIT" },
    { tr: "clang-format (kod biçimlendirme)", en: "clang-format (code formatting)", license: { tr: "Apache License 2.0, LLVM istisnasıyla", en: "Apache License 2.0 with LLVM Exceptions" } },
    { tr: "xcc (C derleyicisi)", en: "xcc (the C compiler)", license: "MIT", file: "xcc-MIT.txt" },
    { tr: "uutils coreutils (terminal komutları)", en: "uutils coreutils (the terminal's commands)", license: "MIT", file: "uutils-coreutils-MIT.txt", src: "https://github.com/uutils/coreutils", notice: "/app/vendor/coreutils/NOTICE.txt" },
    { tr: "xterm.js (terminal ekranı)", en: "xterm.js (the terminal's screen)", license: "MIT", file: "xterm-js-MIT.txt", src: "https://github.com/xtermjs/xterm.js" },
    { tr: "uutils sed", en: "uutils sed", license: "MIT", file: "uutils-sed-MIT.txt", src: "https://github.com/uutils/sed", notice: "/app/vendor/tools/NOTICE.txt" },
    { tr: "uutils findutils (find)", en: "uutils findutils (find)", license: "MIT", file: "uutils-findutils-MIT.txt", src: "https://github.com/uutils/findutils" },
    { tr: "uutils diffutils (diff, cmp)", en: "uutils diffutils (diff, cmp)", license: "MIT", file: "uutils-diffutils-MIT.txt", src: "https://github.com/uutils/diffutils" },
    { tr: "awk (one-true-awk, FreeBSD'nin taşıdığı haliyle)", en: "awk (one-true-awk, as FreeBSD carries it)", license: { tr: "MIT tarzı (Lucent)", en: "MIT-style (Lucent)" }, file: "one-true-awk.txt",
      src: "https://github.com/freebsd/freebsd-src/tree/releng/14.5/contrib/one-true-awk" },
    { tr: "grep (FreeBSD grep)", en: "grep (FreeBSD grep)", license: "BSD 2-Clause", file: "freebsd-grep-BSD-2-Clause.txt", src: "https://github.com/freebsd/freebsd-src/tree/releng/14.5/usr.bin/grep" },
    { tr: "Binaryen (terminalde fork kullanan C programları için)", en: "Binaryen (for C programs that call fork in the terminal)", license: "Apache License 2.0", file: "binaryen-Apache-2.0.txt",
      src: "https://github.com/WebAssembly/binaryen" },
    { tr: "wllama (terminalin computrai komutu; tarayıcıda dil modeli çalıştırır, Xuan Son Nguyen)", en: "wllama (the terminal's computrai command; runs language models in the browser, Xuan Son Nguyen)",
      license: "MIT", file: "wllama-MIT.txt", src: "https://github.com/ngxson/wllama", notice: "/app/vendor/wllama/NOTICE.txt" },
    { tr: "llama.cpp (wllama'nın içinde, The ggml authors)", en: "llama.cpp (inside wllama, The ggml authors)", license: "MIT", file: "llama.cpp-MIT.txt", src: "https://github.com/ggml-org/llama.cpp" },
    { tr: "computrai'nin modelleri: compu.tr barındırmaz; okurun tarayıcısı Hugging Face'ten indirir, her model kendi lisansıyla (listedekiler Apache 2.0)",
      en: "computrai's models: compu.tr does not host them; the reader's browser downloads them from Hugging Face, each under its own license (the listed ones Apache 2.0)",
      license: { tr: "modelin kendi lisansı", en: "the model's own license" }, src: "https://huggingface.co" },
    { tr: "JetBrains Mono (yazı tipi)", en: "JetBrains Mono (the font)", license: "SIL Open Font License 1.1", file: "OFL-1.1.txt" },
    { tr: "Unicode ve yerel ayar verisi (Unicode CLDR, JDK 25'in taşıdığı haliyle)", en: "Unicode and locale data (Unicode CLDR, as JDK 25 carries it)", license: "Unicode License v3", file: "Unicode-3.0.md" },
  ],
};
