# compu.tr çekirdeği: terminalde süreçler

İşletim sistemleri dersinin shell konusu için terminalde gerçek süreç davranışı: aynı anda çalışan
süreçler, ortak dosya sistemi, akan borular, `fork`/`exec`/`wait`, sinyaller ve iş kontrolü.
Her şey tarayıcıda çalışır; arkada sunucu yoktur.

## Neden

Bugünkü terminalde her komut, dosya sisteminin bir kopyasıyla ayrı bir işçide (Web Worker) çalışır.
Borudaki komutlar sırayla çalışır: öncekinin çıktısı tamponlanıp sonrakine verilir. Bu yüzden
arka plan işleri (`&`), gerçek borular (`yes | head`), `fork` ve sinyaller yapılamaz.

## Yapı

```
 sayfa (terminal.js, xterm.js)          çekirdek işçisi (kernel.js)            süreç işçileri
 ─────────────────────────────          ──────────────────────────────          ─────────────────
 kabuk (shell.js) ── spawn, wait ──▶    süreç tablosu (pid, ppid, pgid,  ◀──▶   proc-worker.js
 Ctrl+C / Ctrl+Z ── sinyal ────────▶    durum, çıkış kodu)                      + WASI + computr
 ekran ◀────────── tty çıktısı ─────    dosya sistemi (tek, ortak)               içe aktarımları
 proje dosyaları ◀─ değişiklikler ──    borular, tty, sinyaller                  (her süreç bir işçi)
```

- **Süreç işçilerini sayfa başlatır** (bazı tarayıcılar bir işçinin içinden başlatılan işçiyi
  yüklemiyor); çekirdek her süreçle kendi `MessageChannel`'ı üzerinden konuşur, yani sistem çağrıları
  sayfadan geçmez.
- **Çekirdek** ayrı bir işçide çalışır; arayüz donsa bile süreçler beklemez. Süreç tablosu,
  dosya sistemi, borular ve sinyaller yalnızca orada tutulur.
- **Sistem çağrıları** eşzamanlıdır: süreç işçisi isteğini çekirdeğe gönderir ve
  `SharedArrayBuffer` üzerinde `Atomics.wait` ile yanıtı bekler. Böylece `read` bir boruda
  gerçekten bekler; `waitpid` çocuk bitene kadar döner. Çekirdek yanıtı hazır olunca yazar ve
  `Atomics.notify` ile süreci uyandırır. Küçük okuma ve yazmalar toplu gönderilir.
- **Dosya sistemi** tektir; bütün süreçler aynı dosyaları görür. Proje dosyalarıyla eşitleme
  çekirdek ile sayfa arasındadır (metin dosyaları projeye yazılır, ikili dosyalar oturumda kalır).
- **Borular** çekirdekte sınırlı tamponlardır: yazan dolunca, okuyan boşalınca bekler; okuyan
  kalmayınca yazana `SIGPIPE` gider.
- **tty**: terminal ekranı bir aygıttır (`/dev/tty`). Yalnızca ön plan süreç grubu (`tcsetpgrp`, sayfadan
  `k.fg`) ondan okuyabilir; arka plandaki bir süreç okumak isteyince `SIGTTIN` ile durur (yok sayıyorsa
  `EIO` alır). Ctrl+C ön plan grubuna `SIGINT`, Ctrl+Z `SIGTSTP` gönderir. Kabuk bir işi ön plana
  alırken `k.fg(pgid)`, bitince `k.fg(1)` çağırmalıdır.

## Süreç çağrıları (C)

xcc'nin C kütüphanesi bunları WebAssembly için tanımlamaz. compu.tr bunları ekler:
`usr/include` başlıkları (`unistd.h`, `sys/wait.h`, `signal.h`) ve `computr` modülünden içe
aktarılan çağrılar (`__attribute__((import_module("computr")))`).

| Çağrı | Nasıl |
|---|---|
| `getpid`, `getppid`, `getpgrp`, `setpgid`, `tcsetpgrp`, `tcgetpgrp` | çekirdek tablosundan |
| `pipe`, `dup`, `dup2`, `close`, `open`, `read`, `write` | dosya tanıtıcı tablosu çekirdekte, süreç başına |
| `execvp`, `execve`, `execv`, `execl...` | aynı işçide yeni programı başlatır; pid ve açık dosyalar kalır. Program yolu dosya sistemindeki bir WebAssembly dosyası ya da yerleşik komut (`ls` → coreutils) |
| `waitpid`, `wait` (`WNOHANG`, `WUNTRACED`) | çekirdek çocuğun durumu değişene kadar yanıtlamaz |
| `kill`, `raise`, `signal`, `sigaction`, `pause`, `alarm` | aşağıda |
| `fork` | aşağıda |

### Sinyaller

Çekirdek bekleyen sinyali sürece işaretler. Süreç her sistem çağrısından dönerken bekleyen
sinyale bakar: işleyici varsa onu çağırır (programın işlev tablosu `--export-table` ile açılır;
C'deki işlev göstericisi tablodaki sıradır), yoksa varsayılan davranış uygulanır (sonlandırma,
durdurma ya da yok sayma). Bekleyen bir çağrı (`read`, `waitpid`, `pause`) sinyalle kesilir ve
`EINTR` döner. Hiç sistem çağrısı yapmayan bir döngü yalnızca sonlandırılabilir
(`SIGINT`/`SIGKILL` varsayılanları işçiyi durdurur); işleyicisi bir sonraki çağrıda çalışır.

### fork

WebAssembly'de çalışan bir programın çağrı yığını kopyalanamaz. Çözüm, C programını derledikten
sonra Binaryen'in **asyncify** dönüşümünden geçirmektir: dönüştürülen program, yığınını belleğe
yazıp (unwind) sonra aynı yerden devam edebilir (rewind). `fork()`:

1. Süreç yığınını belleğe yazar ve çekirdeğe belleğinin kopyasını gönderir.
2. Çekirdek yeni pid ile yeni bir işçi başlatır: aynı program, aynı belleğin kopyası, aynı açık
   dosyalar. Yeni işçi yığını geri kurar ve `fork()` ondan 0 ile döner.
3. Ana süreç de yığınını geri kurar ve `fork()` ondan çocuğun pid'iyle döner.

Asyncify yalnızca `fork` kullanan programlara uygulanır (derlenen programın içe aktarımlarına
bakılır); diğer programlar olduğu gibi kalır. Binaryen'in tarayıcı sürümü yalnızca o an yüklenir.

## Kabuk

Kabuk (`shell.js`, `terminal.js`) komutları çekirdeğe başlatır; borular gerçek çekirdek borularıdır.
`&`, `jobs`, `fg`, `bg`, `wait`, `kill`, Ctrl+Z ve `$!` çekirdeğin süreç grupları ve sinyalleri
üzerinedir. Öğrencinin C ile yazdığı shell de aynı çağrıları kullanır.

## Dosyalar ve API

- `public/app/kernel/kernel.js`: çekirdek işçisi. `vfs.js`: dosya sistemi ve açık dosyalar.
- `public/app/kernel/proc-worker.js`: bir süreç; WASI ve `computr` çağrıları.
- `public/app/kernel/client.js`: sayfanın tarafı.
- `scripts/xcc-posix.py`: xcc'nin `unistd.h`, `sys/wait.h`, `signal.h`, `sys/types.h` dosyalarına süreç
  çağrılarını ekler. C programları `-Wl,--export-table` ile derlenir (sinyal işleyicileri için).

```js
import { Kernel, WIFEXITED, WEXITSTATUS, WIFSIGNALED, WTERMSIG, WIFSTOPPED, WSTOPSIG } from "/app/kernel/client.js";
const k = new Kernel({ onTty(bytes), onChanged(paths), onExit(pid, status), onStopped(pid, status), onContinued(pid), onFg(pgid) });
await k.init(fs, { ls: coreutilsModule, ... });     // dosya sistemi ({files, dirs}) ve adla çalışan komutlar
const p = await k.pipe();                            // boru hattı için bir boru
const a = await k.spawn({ argv: ["seq", "5"], env, cwd: "/", fds: ["tty", { pipe: p, end: "w" }, "tty"], pgid: 0 });
const b = await k.spawn({ argv: ["sort", "-r"], fds: [{ pipe: p, end: "r" }, "tty", "tty"], pgid: a, releasePipes: [p] });
const { pid, status } = await k.wait(a);              // waitpid gibi; WUNTRACED her zaman açık
k.kill(-a, 2); k.fg(a); k.input(bytes); k.eof();      // sinyal, ön plan grubu, tty girdisi, Ctrl+D
await k.takeInput();                                  // okunmamış tty girdisi (kabuğun istemine geri döner)
await k.readFile(p), k.writeFile(p, bytes), k.stat(p), k.list(p), k.mkdir(p), k.remove(p), k.ps(); k.setFile(p, bytes | null);
```

- `fds[i]`: `"tty"`, `{ pipe, end: "r" | "w" }`, `{ path, mode: "r" | "w" | "a" }` ya da `null`.
- `pgid`: yok = kabuğun grubu, `0` = yeni grup (lideri bu süreç), `n` = n grubuna katıl.
  `foreground: true`: yeni süreç başlamadan grubu terminalin ön planı olur (`k.fg` ile aradaki
  yarış olmaz).
- `k.pipe({ read: true })` / `k.pipe({ write: true })`: borunun bir ucunu sayfa tutar. `k.readPipe(p)`
  bütün yazanlar kapanana kadar gelenleri verir (`$(...)`), `k.writePipe(p, bytes)` ve
  `k.closePipe(p, "w")` sayfadan yazar (here-doc, JS yerleşik komutlarının çıktısı).
- `releasePipes`: borunun son kullanıcısı başlatılınca sayfanın elindeki boru bırakılır (yoksa okuyan
  hiç dosya sonu görmez).
- **Sayfa süreçleri:** kabuğun kendi yürüttüğü işler (alt kabuk, döngü ya da fonksiyonlardan oluşan
  bir `&` işi, `sh x.sh`) için `k.pageProcess({argv, pgid, ppid, foreground})` → `{pid, pgid}`: işçisi
  olmayan bir süreç. Ona gelen sinyaller `onPageSignal(pid, sig)` ile kabuğa gelir (durdurma ve devam
  durumu çekirdekte de tutulur, SIGKILL onu hemen bitirir); iş bitince `k.pageExit(pid, code, signal)`.
  Çocuklarını `spawn({ppid})` ile başlatır, `k.wait(pid, options, as)` ile bekler; `onExit` ve
  `onStopped` olayları ebeveynin pid'ini de verir.
- Komut adı: önce `init`/`addBuiltins` ile verilen adlar, sonra `PATH` (dosya sistemindeki
  WebAssembly dosyaları). Kabuk betikleri çekirdekte değil kabukta çalışır.

## Sınırlar

- Kullanıcılar, izinler ve `setuid` yok; tek kullanıcı.
- `mmap`, paylaşılan bellek, iş parçacıkları (pthreads) ve `ptrace` (dolayısıyla `gdb`) yok.
- Sinyal işleyicileri yalnızca sistem çağrısı sınırlarında çalışır.
- Süreçler kendi işçilerinde çalıştığı için `fork` bir işçi açılışı kadar sürer (milisaniyeler).
- Kaynak sınırları (`kernel.js`'te `limits`; sayfa `init(fs, builtins, { limits })` ile değiştirebilir).
  Bir program (fork bombası, durmayan `malloc`) sayfayı kilitleyemesin diye:
  - **Süreç sayısı:** en çok 64 çalışan süreç (zombiler ve pid 1 sayılmaz). Fazlasında `fork` ve
    başlatma EAGAIN döner; fork bombası 64'te durur, grubuna giden tek sinyal (Ctrl+C) hepsini bitirir.
  - **Süreç başına bellek:** 256 MB. Programın bellek bölümünün üst sınırı yüklenirken buna
    ayarlanır; `malloc` sınırda NULL döner. xcc'nin `brk`'ı büyüyemeyen belleği fark etmediği için
    çekirdek yüklerken onu da düzeltir (`fixBrk`): `memory.grow` başarısızsa `brk` -1 döner.
  - **Toplam bellek:** 1 GB. Bunu aşacak bir `fork` ENOMEM döner. Bir sistem çağrısında toplamın
    aştığı görülürse en büyük süreç SIGKILL ile sonlandırılır (Linux'un bellek tükenince yaptığı
    gibi). Süreçler bellek boyutlarını her sistem çağrısında bildirir.

## Erişimi sınırlı dosyalar

Bir dosya yalnızca belli programların okuyabileceği şekilde verilebilir: `fs.files` girdisinde ya da
`k.setFile(path, data, { access })` ile `access: ["wc", "grep", "./*"]`. Bir alıştırmanın gizli
verisini öğrenci görmeden belli komutlarla işletmek içindir.

- **Program kimliği:** süreç çalıştırdığı programla tanınır: ada göre bir komut (`wc`, `grep`,
  çekirdeğin `pwd`'si) ya da dosya yoluyla bir program (`/sayac`). `fork` kimliği korur, `exec`
  değiştirir. Sayfa (kabuğun kendi işleri, editör) bir program değildir ve okuyamaz.
- **Kalıplar:** `/` içermeyen bir kalıp komut adıdır (`wc`, `*` bütün komutlar); `/` içeren bir kalıp
  program dosyalarına uyar (`./*` projedeki bütün programlar, `./okur` yalnızca o). Öğrencinin kendi
  derlediği `wc` adlı bir program komut sayılmaz, çünkü kimliği yoludur.
- **İzinsiz programlar ve sayfa için dosya yoktur:** `stat`, `open`, `readdir` (dolayısıyla `ls`,
  `cat`, `find`), `exec` ve sayfanın dosya istekleri onu görmez. Aynı adla dosya oluşturulamaz
  (EACCES).
- **İzinli programlar:** dosyayı okur, ama değiştiremez. Yazma, kısaltma, silme, ad değiştirme EACCES
  verir.
- **Yönlendirmeler** (`wc < veri.txt`) başlatılan programın kimliğiyle açılır. Açılamayan bir
  yönlendirme sayfaya `{errno, fd}` olarak döner; `k.spawn` hatası `e.fd` ve dosyanın adıyla gelir.
- **Bilinmesi gereken:** içeriği yazdıran bir komuta (`sort`, `grep ''`) ya da öğrenci programlarına
  (`./*`) izin vermek içeriği gösterir. Böyle bir dosya gözden uzaktır, sır değildir.

## Durum

Çekirdek, C süreç çağrıları, sinyaller ve `fork` çalışıyor; `tests/kernel.html` (yerelde
`/__tests/kernel.html`) 17 senaryoyu sınar: exec, borular, SIGPIPE, `$(...)`, sinyal işleyicisi,
durdurma/devam, tty, fork, birden çok fork, fork ile boru hattı, `chdir`/`pwd`, süreç sınırı, fork
bombası, süreç başına ve toplam bellek sınırı, erişimi sınırlı dosyalar. Kabuk (iş kontrolü dahil) çekirdekte çalışıyor.

`computr` içe aktarımlarının adları `c_` ile başlar (`c_fork`, `c_execve` ...): xcc'nin bağlayıcısı
libc'de aynı adlı bir işlev varsa (`chdir`) içe aktarmayı onunla eşleştirir.
Çalıştır düğmesi (çekirdeksiz, `runtime/c-run-worker.js`) bu çağrıların basit karşılıklarını verir:
`sleep` bekler, `getpid` yanıtlar; `fork`, `exec`, `pipe` gibi süreç çağrıları ENOSYS döner ve
terminali önerir. `pwd` çekirdeğin kendi komutudur (coreutils'inki WASI'de klasörü soramıyor).

## Aşamalar

1. Çekirdek: süreç tablosu, ortak dosya sistemi, borular, tty, eşzamanlı sistem çağrıları;
   kabuğun komutları çekirdekte başlatması.
2. C: `exec*`, `wait*`, `pipe`, `dup2`, `getpid` ailesi, süreç grupları.
3. Sinyaller ve iş kontrolü (`kill`, `signal`/`sigaction`, Ctrl+C/Ctrl+Z, `jobs`/`fg`/`bg`).
4. `fork` (asyncify).
5. Ders tipi ödevlerle sınama: küçük bir shell (yönlendirme, borular, arka plan, iş kontrolü).
