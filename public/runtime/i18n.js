// Interface texts in English and Turkish, and the Turkish overlay of a lab.json ("i18n": {"tr": …}).
// The language comes from the page (data-lang), then ?lang=, then the last choice in this browser.

export const LANGS = ["en", "tr"];

export function pickLang(fromPage) {
  const q = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("practice:lang"); } catch { }
  const l = fromPage || q || saved || "en";
  if (q && !fromPage) { try { localStorage.setItem("practice:lang", q); } catch { } }
  return LANGS.includes(l) ? l : "en";
}

const S = {
  en: {
    lab_not_found: "Lab not found", no_lab: "No lab",
    lab_load_failed: 'This lab could not be loaded. Check your internet connection, or go back to the <a href="{list}">list</a>.',
    saved: "Saved in this browser.", save_failed: "Could not save in this browser (storage full or blocked).",
    other_tab: "{file} was also changed in another tab; this tab's version is kept here.",
    all_pass: "all checks pass", has_problems: "has problems",
    reset_confirm: "Replace {file} with the empty template? Your code in this file will be lost.",
    upload_replaces: "This replaces your current code in: {files}.", upload_doubled: "Several files went to the same tab; the last one is used: {files}.",
    upload_skipped: "Not used (not a file of this lab): {files}.", continue_q: "Continue?",
    undo_confirm: "Put back your code from before the last upload in: {files}?",
    compiler_loading: "Loading the compiler…", compiler_ready: "{lang} compiler ready", compiler_failed: "Compiler failed to load",
    compiler_failed_long: "The {lang} compiler could not be loaded: {msg}. Reload the page; if it keeps failing, try another browser.",
    st_compiling: "compiling…", st_running: "running…", st_compile_error: "does not compile",
    no_compile: "Your code does not compile, so these checks could not run:",
    api_java: "Your classes compile, but they do not match the API the lab asks for.",
    api_c: "Your code compiles, but it does not match the functions this part asks for.",
    deps_one: "These checks use your {deps}, which has problems above. Fix that first: its bugs can make these checks fail too.",
    deps_many: "These checks use your {deps}, which have problems above. Fix those first: their bugs can make these checks fail too.",
    program_output: "Program output",
    run_btn: "Run", run_stop: "Stop", run_title: "Compile and run your own main with the input below (not graded)",
    run_output: "Output", run_close: "Hide the output", run_input: "Prepared input (optional)", run_prompt_label: "Input for the program",
    run_input_ph: "Lines the program reads first, before what you type in the console",
    run_prompt_ph: "Type input and press Enter",
    run_compiling: "Compiling…", run_running: "Running…", run_done: "Finished in {s} s.", run_stopped: "Stopped.",
    run_timeout: "Stopped after {s} s: the program did not finish (an endless loop, or it waits for more input).",
    run_compile_error: "Your code does not compile:", run_crash: "The program stopped with an error: {err}",
    run_waiting: "Waiting for input: type it below and press Enter.",
    run_exit: "The program ended with exit code {c}.", run_empty: "(the program printed nothing)",
    run_note: "Running does not grade anything; \"Check my code\" does.", run_no_main: "There is no main to run.",
    view_code: "Code", view_output: "Output",
    summary_done: "{passed} of {total} checks passed", summary_running: "Checking… {passed} of {total} passed so far",
    checking: "Checking…", check_btn: "Check my code", checked_in: "Checked in {s} s.", check_failed: "Checking failed: {msg}",
    open_files: "Upload files…", download_btn: "Download code", download_title: "Save the files of this page to your computer (several files as a .zip)", download_none: "There is no code to download yet.", download_done: "{n} files saved as {f}.", carry_btn: "Copy code from previous part", carry_title: "Copy your code from the previous part into this part again",
    reset_btn: "Reset this file", reset_title: "Replace this file with the empty template",
    undo_btn: "Undo upload", undo_title: "Put back the code that the last upload replaced", saved_note: "Your code is saved in this browser.",
    part_done: "Part {k} of {n} complete.", next_part: 'Next: <a href="{url}">Part {k} – {title} →</a> (your code is copied there).',
    last_part: "That was the last part: your project is finished. See the end of the sheet for how to put it on your portfolio.",
    prev_unfinished: 'Part {k} is not finished yet. You can look at this part, but it builds on <a href="{url}">Part {k}</a>: finish that first.',
    carried: "Your code from Part {k} was copied into this part: {files}.",
    carried_from: "Your code from {title} was copied into this part: {files}.", part_word: "Part",
    back_exercises: "Back to the exercises", part_of: "{title} · Part {k} of {n}",
    project_disclaimer: "This is a practice project: the checks run only in your browser and nothing is graded. Your code is saved in this browser; keep a copy (for example on GitHub) as you go.",
    no_prev_code: "No saved code from the previous part was found in this browser.",
    carry_confirm: "Replace {files} here with your code from the previous part? Changes you made to these files in this part will be lost.",
    // engines
    timeout: "Did not finish within {s} s and was stopped. {hint}",
    timeout_default: "Look for an endless loop, or a program that keeps waiting for more input than the task gives.",
    crashed: "Your code crashed: {err}", prog_crashed: "Your program crashed: {err}", no_result: "The check ended without a result.",
    exited_early: "The program ended (exit code {code}) before the check finished. Do not call exit() in the functions the lab asks for.",
    load_error: 'These checks could not run: {msg}. Check your internet connection and press "Check my code" again.',
    compiler_stopped: 'The {lang} compiler stopped ({msg}). Press "Check my code" again; if it keeps happening, reload the page.',
    compile_slow: "Compiling took longer than {s} s and was stopped. Reload the page and try again.",
    undefined_fn: "function {name}() is declared or called, but never defined (check its name and that you wrote its body)",
    c_warning: "Warning in {file}, line {line}: {msg}",
    exp_contains: "Expected the output to contain {x}.", exp_not_contains: "The output should not contain {x}.",
    exp_line: "Expected a line that is exactly {x}.", exp_lines: "Expected these lines, in this order:\n{x}",
    exp_number: "Expected {what} to be {v}{tol}, got {got}.", exp_number_after: "the number after {x}", exp_number_first: "the first number", exp_no_number: "no number",
    exp_regex: "The output does not look as expected.", exp_exit: "Expected main to return {v}, but the program ended with {got}.",
    exp_input: " (input: {x})", exp_printed: " Your program printed: {x}", nothing: "(nothing)",
    trap_oob: "the program read or wrote memory it does not own (an array index outside the array, or a bad/NULL pointer)",
    trap_div0: "integer division by zero", trap_stack: "probably a recursion that never stops",
    trap_unreachable: "the program stopped abnormally (for example abort() or a failed assert)",
    // exercises list
    ex_load_failed: "The list of exercises could not be loaded. Check your internet connection and reload.",
    ex_none: "No exercises are open yet.", ex_state_done: "Done", ex_state_locked: "Locked", ex_state_progress: "In progress", ex_state_next: "Next", ex_try: "Try the finished app", ex_parts: "{n} parts", ex_show_parts: "Show the {n} parts", ex_progress: "{d} of {n} parts done",
    ex_finished: "Finished", ex_start: "Start with Part {k}", ex_continue: "Continue with Part {k}",
    ex_done_title: "finished", ex_locked_title: "finish the previous part first", ex_in_progress: "in progress", ex_next: "next",
    ex_locked_link: "Finish Part {k} first; you can still open it.",
    exc_NullPointerException: "NullPointerException means a method or field was used on null: an object that was never created, a field not set in the constructor, or an empty array place (after count).",
    exc_ArrayIndexOutOfBoundsException: "ArrayIndexOutOfBoundsException means an index reached outside the array: check < versus <= in loops, and loop only up to the number of used places.",
    exc_StringIndexOutOfBoundsException: "StringIndexOutOfBoundsException means charAt/substring went past the end of a String: check the index against length().",
    exc_ArithmeticException: "ArithmeticException usually means an integer division by zero: check the divisor first (for example an empty list).",
    exc_NumberFormatException: "NumberFormatException means a text that is not a number was parsed (Integer.parseInt): trim it, or check it first.",
    exc_ClassCastException: "ClassCastException means an object was cast to a type it is not: check the type first (instanceof).",
    exc_ConcurrentModificationException: "ConcurrentModificationException means a list or map was changed while a for-each loop went over it: collect changes first, or use an Iterator.",
    exc_StackOverflowError: "StackOverflowError usually means a recursion that never reaches its base case (or two methods calling each other forever).",
    exc_IllegalMonitorStateException: "IllegalMonitorStateException means wait()/notify() was called outside a synchronized method or block on that object.",
    mut_running: "Trying your tests on deliberately broken versions of your code… {k} of {n}",
    mut_skipped: "First make your own tests run and pass; then they are tried on broken versions of your code.",
    mut_none: "No changeable code was found in {where} yet.",
    mut_ok: "Your tests caught {k} of {n} deliberately broken versions of your code.",
    mut_fail: "Your tests caught only {k} of {n} deliberately broken versions of your code (at least {min} needed). Real tests notice when the code is wrong; tests that always print PASS do not.",
    mut_missed: "Not noticed by any of your tests:", mut_change: "line {line}{m}: {from} → {to}", mut_in: " in {m}()",
    mut_advice: "Add tests whose expected values would differ if these lines were changed.",
    mut_dropped: "({d} other changes only made your code crash or hang; they were not counted, because any test that runs the code notices that.)",
    mut_all_dropped: "Every change tried in {where} only made the code crash or hang ({d}), so your tests could not be judged. Add tests that compare results with expected values.",
    think_title: "Think about it", think_intro: "Answer these for yourself; they are not graded, but they make the part stick. Your answers are saved in this browser and go into REFLECTION.md.",
    predict_h: "Predict before you run", predict_ph: "your prediction", show_answer: "Show the answer", answer: "Answer:",
    explain_h: "Explain it", explain_ph: "your answer, in your own words",
    reflection_dl: "Download REFLECTION.md", reflection_dl_title: "All your answers of this project so far, as a Markdown file for your repository",
    think_reminder: "Before you move on, answer the questions under “Think about it”.",
    md_title: "Reflection", md_predict: "Prediction", md_actual: "Actual", md_none: "(not answered yet)",
    editor_label: "Code editor (press Esc, then Tab, to leave it)", syntax_error: "Syntax error: the code is not complete here, or a bracket or semicolon is missing.",
    format_btn: "Format", resize_label: "Drag to change the editor height (arrow keys also work; double-click resets)", expand_btn: "⤢ Expand", shrink_btn: "⤡ Shrink", expand_title: "Give the code more room (wider and taller editor)", shrink_title: "Back to the normal size", src_syntax: "syntax", src_compiler: "compiler", format_title: "Tidy up the indentation and spacing of this file (Shift+Alt+F)", format_failed: "Could not format: {msg}", format_errors: "This file has errors. Formatting may join or move lines where code is missing. Format anyway? (You can undo it with Ctrl+Z.)",
  },
  tr: {
    lab_not_found: "Lab bulunamadı", no_lab: "Lab yok",
    lab_load_failed: 'Bu sayfa yüklenemedi. İnternet bağlantınızı kontrol edin ya da <a href="{list}">listeye</a> dönün.',
    saved: "Bu tarayıcıda kaydedildi.", save_failed: "Bu tarayıcıda kaydedilemedi (depolama dolu ya da engelli).",
    other_tab: "{file} başka bir sekmede de değiştirildi; burada bu sekmedeki sürüm tutuluyor.",
    all_pass: "tüm kontroller geçiyor", has_problems: "sorunlar var",
    reset_confirm: "{file} boş şablonla değiştirilsin mi? Bu dosyadaki kodunuz silinecek.",
    upload_replaces: "Şu dosyalardaki mevcut kodunuzun yerine geçecek: {files}.", upload_doubled: "Birkaç dosya aynı sekmeye düştü; sonuncusu kullanılıyor: {files}.",
    upload_skipped: "Kullanılmadı (bu bölümün dosyası değil): {files}.", continue_q: "Devam edilsin mi?",
    undo_confirm: "Son yüklemeden önceki kodunuz şu dosyalara geri konsun mu: {files}?",
    compiler_loading: "Derleyici yükleniyor…", compiler_ready: "{lang} derleyicisi hazır", compiler_failed: "Derleyici yüklenemedi",
    compiler_failed_long: "{lang} derleyicisi yüklenemedi: {msg}. Sayfayı yenileyin; sorun sürerse başka bir tarayıcı deneyin.",
    st_compiling: "derleniyor…", st_running: "çalışıyor…", st_compile_error: "derlenmiyor",
    no_compile: "Kodunuz derlenmiyor, bu yüzden bu kontroller çalıştırılamadı:",
    api_java: "Sınıflarınız derleniyor, ama istenen API'ye uymuyor.",
    api_c: "Kodunuz derleniyor, ama bu bölümün istediği fonksiyonlara uymuyor.",
    deps_one: "Bu kontroller, yukarıda sorunları görünen {deps} kodunuzu kullanıyor. Önce onu düzeltin: oradaki hatalar bu kontrolleri de bozabilir.",
    deps_many: "Bu kontroller, yukarıda sorunları görünen {deps} kodunuzu kullanıyor. Önce onları düzeltin: oradaki hatalar bu kontrolleri de bozabilir.",
    program_output: "Programın çıktısı",
    run_btn: "Çalıştır", run_stop: "Durdur", run_title: "Kendi main'inizi aşağıdaki girdiyle derleyip çalıştırır (not verilmez)",
    run_output: "Çıktı", run_close: "Çıktıyı gizle", run_input: "Hazır girdi (isteğe bağlı)", run_prompt_label: "Programa girdi",
    run_input_ph: "Programın, konsola yazdıklarınızdan önce okuyacağı satırlar",
    run_prompt_ph: "Girdi yazıp Enter'a basın",
    run_compiling: "Derleniyor…", run_running: "Çalışıyor…", run_done: "{s} sn'de bitti.", run_stopped: "Durduruldu.",
    run_timeout: "{s} sn sonra durduruldu: program bitmedi (sonsuz bir döngü olabilir ya da daha fazla girdi bekliyor olabilir).",
    run_compile_error: "Kodunuz derlenmiyor:", run_crash: "Program bir hatayla durdu: {err}",
    run_waiting: "Girdi bekleniyor: aşağıya yazıp Enter'a basın.",
    run_exit: "Program {c} çıkış koduyla bitti.", run_empty: "(program hiçbir şey yazdırmadı)",
    run_note: "Çalıştırmak not vermez; kontrol için \"Kodumu kontrol et\"i kullanın.", run_no_main: "Çalıştırılacak bir main yok.",
    view_code: "Kod", view_output: "Çıktı",
    summary_done: "{total} kontrolden {passed} tanesi geçti", summary_running: "Kontrol ediliyor… şu ana kadar {total} kontrolden {passed} tanesi geçti",
    checking: "Kontrol ediliyor…", check_btn: "Kodumu kontrol et", checked_in: "{s} sn'de kontrol edildi.", check_failed: "Kontrol başarısız oldu: {msg}",
    open_files: "Dosya yükle…", download_btn: "Kodu indir", download_title: "Bu sayfadaki dosyaları bilgisayarınıza kaydeder (birden çok dosya .zip olarak)", download_none: "İndirilecek kod henüz yok.", download_done: "{n} dosya {f} olarak kaydedildi.", carry_btn: "Önceki bölümden kodu kopyala", carry_title: "Önceki bölümdeki kodunuzu bu bölüme yeniden kopyalar",
    reset_btn: "Bu dosyayı sıfırla", reset_title: "Bu dosyayı boş şablonla değiştirir",
    undo_btn: "Yüklemeyi geri al", undo_title: "Son yüklemenin değiştirdiği kodu geri koyar", saved_note: "Kodunuz bu tarayıcıda saklanır.",
    part_done: "Bölüm {k}/{n} tamamlandı.", next_part: 'Sıradaki: <a href="{url}">Bölüm {k} - {title} →</a> (kodunuz oraya kopyalanır).',
    last_part: "Bu son bölümdü: projeniz bitti. Portfolyonuza nasıl koyacağınız föyün sonunda anlatılıyor.",
    prev_unfinished: 'Bölüm {k} henüz bitmedi. Bu bölüme bakabilirsiniz, ama bu bölüm <a href="{url}">Bölüm {k}</a> üzerine kurulu: önce onu bitirin.',
    carried: "Bölüm {k}'deki kodunuz bu bölüme kopyalandı: {files}.",
    carried_from: "{title} bölümündeki kodunuz bu bölüme kopyalandı: {files}.", part_word: "Bölüm",
    back_exercises: "Alıştırmalara dön", part_of: "{title} · Bölüm {k}/{n}",
    project_disclaimer: "Bu bir alıştırma projesidir: kontroller yalnızca tarayıcınızda çalışır ve not verilmez. Kodunuz bu tarayıcıda saklanır; ilerledikçe bir kopyasını (örneğin GitHub'da) tutun.",
    no_prev_code: "Bu tarayıcıda önceki bölümden kaydedilmiş kod bulunamadı.",
    carry_confirm: "Buradaki {files} dosyaları önceki bölümdeki kodunuzla değiştirilsin mi? Bu bölümde bu dosyalarda yaptığınız değişiklikler silinir.",
    timeout: "{s} sn içinde bitmedi ve durduruldu. {hint}",
    timeout_default: "Sonsuz bir döngü ya da görevin verdiğinden fazla girdi bekleyen bir program olup olmadığına bakın.",
    crashed: "Kodunuz çöktü: {err}", prog_crashed: "Programınız çöktü: {err}", no_result: "Kontrol bir sonuç vermeden bitti.",
    exited_early: "Program kontrol bitmeden sona erdi (çıkış kodu {code}). İstenen fonksiyonlarda exit() çağırmayın.",
    load_error: 'Bu kontroller çalıştırılamadı: {msg}. İnternet bağlantınızı kontrol edip "Kodumu kontrol et"e yeniden basın.',
    compiler_stopped: '{lang} derleyicisi durdu ({msg}). "Kodumu kontrol et"e yeniden basın; sürerse sayfayı yenileyin.',
    compile_slow: "Derleme {s} sn'den uzun sürdü ve durduruldu. Sayfayı yenileyip yeniden deneyin.",
    undefined_fn: "{name}() fonksiyonu bildirilmiş ya da çağrılmış ama hiç tanımlanmamış (adını ve gövdesini yazıp yazmadığınızı kontrol edin)",
    c_warning: "{file}, satır {line} uyarı: {msg}",
    exp_contains: "Çıktıda {x} olması bekleniyordu.", exp_not_contains: "Çıktıda {x} olmamalı.",
    exp_line: "Tam olarak {x} olan bir satır bekleniyordu.", exp_lines: "Şu satırlar, bu sırayla bekleniyordu:\n{x}",
    exp_number: "{what} {v}{tol} olmalıydı, {got} çıktı.", exp_number_after: "{x} sonrasındaki sayı", exp_number_first: "İlk sayı", exp_no_number: "sayı yok",
    exp_regex: "Çıktı beklendiği gibi değil.", exp_exit: "main'in {v} döndürmesi bekleniyordu, ama program {got} ile bitti.",
    exp_input: " (girdi: {x})", exp_printed: " Programınızın yazdığı: {x}", nothing: "(hiçbir şey)",
    trap_oob: "program kendisine ait olmayan belleği okudu ya da yazdı (dizinin dışında bir indis ya da geçersiz/NULL bir işaretçi)",
    trap_div0: "tam sayı sıfıra bölündü", trap_stack: "büyük olasılıkla hiç durmayan bir özyineleme (recursion)",
    trap_unreachable: "program olağan dışı biçimde durdu (örneğin abort() ya da başarısız bir assert)",
    ex_load_failed: "Alıştırma listesi yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.",
    ex_none: "Henüz açık bir alıştırma yok.", ex_state_done: "Bitti", ex_state_locked: "Kilitli", ex_state_progress: "Devam ediyor", ex_state_next: "Sıradaki", ex_try: "Bitmiş uygulamayı deneyin", ex_parts: "{n} bölüm", ex_show_parts: "{n} bölümü göster", ex_progress: "{n} bölümden {d} tanesi bitti",
    ex_finished: "Tamamlandı", ex_start: "Bölüm {k} ile başlayın", ex_continue: "Bölüm {k} ile devam edin",
    ex_done_title: "bitti", ex_locked_title: "önce önceki bölümü bitirin", ex_in_progress: "devam ediyor", ex_next: "sıradaki",
    ex_locked_link: "Önce Bölüm {k}'i bitirin; yine de açabilirsiniz.",
    exc_NullPointerException: "NullPointerException, null üzerinde bir metot ya da alan kullanıldığı anlamına gelir: hiç oluşturulmamış bir nesne, kurucuda atanmamış bir alan ya da dizinin boş bir yeri (count'tan sonrası).",
    exc_ArrayIndexOutOfBoundsException: "ArrayIndexOutOfBoundsException, dizinin dışında bir indise gidildiği anlamına gelir: döngülerde < ile <= farkına bakın ve yalnızca kullanılan yer sayısına kadar dönün.",
    exc_StringIndexOutOfBoundsException: "StringIndexOutOfBoundsException, charAt/substring'in String'in sonunu geçtiği anlamına gelir: indisi length() ile karşılaştırın.",
    exc_ArithmeticException: "ArithmeticException genellikle tam sayının sıfıra bölündüğünü gösterir: önce böleni kontrol edin (örneğin boş bir liste).",
    exc_NumberFormatException: "NumberFormatException, sayı olmayan bir metnin sayıya çevrilmeye çalışıldığı anlamına gelir (Integer.parseInt): önce trim edin ya da kontrol edin.",
    exc_ClassCastException: "ClassCastException, bir nesnenin olmadığı bir türe dönüştürüldüğü anlamına gelir: önce türünü kontrol edin (instanceof).",
    exc_ConcurrentModificationException: "ConcurrentModificationException, bir for-each döngüsü dönerken liste ya da map'in değiştirildiği anlamına gelir: değişiklikleri önce toplayın ya da Iterator kullanın.",
    exc_StackOverflowError: "StackOverflowError genellikle temel duruma hiç ulaşmayan bir özyineleme (ya da birbirini sonsuza kadar çağıran iki metot) demektir.",
    exc_IllegalMonitorStateException: "IllegalMonitorStateException, wait()/notify()'ın o nesne üzerinde synchronized bir metot ya da blok dışında çağrıldığı anlamına gelir.",
    mut_running: "Testleriniz, kodunuzun bilerek bozulmuş sürümleriyle deneniyor… {n} sürümden {k}",
    mut_skipped: "Önce kendi testleriniz çalışsın ve geçsin; sonra kodunuzun bozulmuş sürümleriyle denenecekler.",
    mut_none: "{where} içinde henüz değiştirilebilecek kod bulunamadı.",
    mut_ok: "Testleriniz, kodunuzun bilerek bozulmuş {n} sürümünden {k} tanesini yakaladı.",
    mut_fail: "Testleriniz, kodunuzun bilerek bozulmuş {n} sürümünden yalnızca {k} tanesini yakaladı (en az {min} gerekli). Gerçek testler kod yanlış olduğunda bunu fark eder; her zaman PASS yazan testler fark etmez.",
    mut_missed: "Hiçbir testinizin fark etmediği değişiklikler:", mut_change: "satır {line}{m}: {from} → {to}", mut_in: " ({m}() içinde)",
    mut_advice: "Bu satırlar değişseydi beklenen değeri farklı olacak testler ekleyin.",
    mut_dropped: "(Diğer {d} değişiklik yalnızca kodunuzu çökertti ya da dondurdu; kodu çalıştıran her test bunu fark edeceği için sayılmadı.)",
    mut_all_dropped: "{where} içinde denenen her değişiklik kodu yalnızca çökertti ya da dondurdu ({d}); bu yüzden testleriniz değerlendirilemedi. Sonuçları beklenen değerlerle karşılaştıran testler ekleyin.",
    think_title: "Düşünün", think_intro: "Bunları kendiniz için cevaplayın; not verilmez, ama bölümü kalıcı kılar. Cevaplarınız bu tarayıcıda saklanır ve REFLECTION.md dosyasına girer.",
    predict_h: "Çalıştırmadan önce tahmin edin", predict_ph: "tahmininiz", show_answer: "Cevabı göster", answer: "Cevap:",
    explain_h: "Açıklayın", explain_ph: "kendi cümlelerinizle cevabınız",
    reflection_dl: "REFLECTION.md indir", reflection_dl_title: "Bu projede şimdiye kadarki bütün cevaplarınız, deponuz için bir Markdown dosyası olarak",
    think_reminder: "Devam etmeden önce \"Düşünün\" bölümündeki soruları cevaplayın.",
    md_title: "Yansıtma", md_predict: "Tahmin", md_actual: "Gerçek", md_none: "(henüz cevaplanmadı)",
    editor_label: "Kod düzenleyici (çıkmak için Esc, sonra Tab)", syntax_error: "Sözdizimi hatası: kod burada eksik ya da bir parantez veya noktalı virgül eksik.",
    format_btn: "Biçimlendir", resize_label: "Düzenleyicinin yüksekliğini değiştirmek için sürükleyin (ok tuşları da çalışır; çift tıklama sıfırlar)", expand_btn: "⤢ Genişlet", shrink_btn: "⤡ Daralt", expand_title: "Koda daha fazla yer ver (daha geniş ve uzun düzenleyici)", shrink_title: "Normal boyuta dön", src_syntax: "sözdizimi", src_compiler: "derleyici", format_title: "Bu dosyanın girintilerini ve boşluklarını düzenler (Shift+Alt+F)", format_failed: "Biçimlendirilemedi: {msg}", format_errors: "Bu dosyada hatalar var. Biçimlendirme, kodun eksik olduğu yerlerde satırları birleştirebilir ya da taşıyabilir. Yine de biçimlendirilsin mi? (Ctrl+Z ile geri alabilirsiniz.)",
  },
};

export function makeT(lang) {
  const d = S[lang] || S.en;
  return (key, vars = {}) => String(d[key] ?? S.en[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

// lab.json + its "i18n"[lang] overlay -> a lab with the texts in that language.
// Overlay shape: {title, note, instructions, timeout_hint, project:{…}, templates:{file: text},
//   groups:{gid:{title, api_hint, timeout_hint, hints:[msg…] (by index), static:{sid:{title, message}},
//   tests:{tid:{title, timeout_hint, expect:[message…] (by index)}}}}}
export function localizeLab(lab, lang) {
  const o = lab?.i18n?.[lang];
  if (!o) return lab;
  const L = structuredClone(lab);
  for (const k of ["title", "note", "instructions", "timeout_hint"]) if (o[k]) L[k] = o[k];
  if (o.project && L.project) Object.assign(L.project, o.project);
  if (o.templates) Object.assign(L.templates ||= {}, o.templates);
  if (o.reflect) L.reflect = o.reflect;
  for (const g of L.groups || []) {
    const og = o.groups?.[g.id];
    if (!og) continue;
    for (const k of ["title", "api_hint", "timeout_hint", "stage"]) if (og[k]) g[k] = og[k];
    (g.hints || []).forEach((h, i) => { if (og.hints?.[i]) h.message = og.hints[i]; });
    for (const s of g.static || []) { const os = og.static?.[s.id]; if (os) { if (os.title) s.title = os.title; if (os.message) s.message = os.message; } }
    for (const t of g.tests || []) {
      const ot = og.tests?.[t.id];
      if (!ot) continue;
      if (ot.title) t.title = ot.title;
      if (ot.timeout_hint) t.timeout_hint = ot.timeout_hint;
      (t.expect || []).forEach((r, i) => { if (ot.expect?.[i]) r.message = ot.expect[i]; });
    }
  }
  return L;
}

// texts of an index.json entry in a language (title, note, project fields)
export function localizeEntry(e, lang) {
  const o = e?.i18n?.[lang];
  if (!o) return e;
  return { ...e, title: o.title || e.title, note: o.note || e.note, project: e.project ? { ...e.project, ...(o.project || {}) } : e.project };
}

// A short explanation of a Java exception named in a message ("" if none is known).
export function explainException(message, t) {
  const m = /\b(?:java\.lang\.|java\.util\.)?([A-Z]\w*(?:Exception|Error))\b/.exec(String(message || ""));
  if (!m) return "";
  const key = "exc_" + m[1], text = t(key);
  return text === key ? "" : text;
}
