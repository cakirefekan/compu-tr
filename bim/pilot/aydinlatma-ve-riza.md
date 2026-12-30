# Pilot: aydınlatma metni ve açık rıza metni

> **TASLAK: bir avukat kontrol edecek. Bu bir hukuki görüş değildir.** Köşeli parantezli yerleri avukat ve eğitmen
> doldurur. Gerçek değerler depoya yazılmaz: yalnızca eğitmenin basılı kopyasına ve depo dışındaki yerel kopyasına
> (`node scripts/pilot-form-copy.mjs --out <depo dışında bir klasör> --set "[VERİ SORUMLUSU]=…"`).

Bu metin pilot formunun (bim/public/pilot/) başında aynen gösterilir. İki bölüm alt alta, ayrı başlıklarla durur:
önce aydınlatma metni (tek beyanı "okudum, bilgi edindim"), sonra ayrı ve isteğe bağlı açık rıza kutusu. Form önce
18 yaş sorusunu sorar; "hayır" denirse başka bir şey sormaz ve hiçbir şey kaydetmez. "Evet"ten sonra bu metni
gösterir; metin okunmadan hiçbir soru sormaz ve tarayıcıya hiçbir şey yazmaz. Bu tarayıcıda bir taslak varsa önce
"Sizin mi?" diye sorar ve "hayır" denirse taslağı göstermeden siler. Maddeler:
`legal-requirements.json`; kaynaklar ve alıntılar depo dışındaki hukuk kontrol listesindedir.
`bim/tests/pilot-legal.test.mjs` bu dosyanın, İngilizce kopyasının (`notice-and-consent.en.md`) ve formun
(`bim/public/pilot/strings.js`) aynı cümleleri taşıdığını ve her maddeyi karşıladığını denetler.

| Yer tutucu | Ne yazılır | Kim karar verir |
|---|---|---|
| [VERİ SORUMLUSU] | Veri sorumlusunun adı: eğitmen mi, kurum mu | avukat |
| [İLETİŞİM] | Başvuru yolu: bir e-posta ya da posta adresi | eğitmen |
| [KATILIMCI KODU] | Ö1 … Ö5; eğitmen her öğrenciye elden verir | eğitmen |
| [SÜRE] | Pilot bittikten sonra en geç ne zaman silinir; üç ayı geçmez (öneri: 30 gün) | avukat |
| [HUKUKİ SEBEP] | Açık rıza mı, 6698 m.5/2'deki bir şart mı | avukat |
| [RAPORU OKUYANLAR] | Pilot raporunu kimler okur (örneğin yalnızca eğitmen ve dersi yazanlar) | avukat ve eğitmen |

## Aydınlatma metni

### Veri sorumlusu

- Veri sorumlusu: [VERİ SORUMLUSU]. Ulaşmak için: [İLETİŞİM].

### Hangi veriler

- Adınızı istemiyoruz. Eğitmenin size elden verdiği katılımcı kodunu ([KATILIMCI KODU], örneğin Ö1) yazarsınız.
- Hangi kodun kime verildiğini eğitmen yalnızca kâğıttaki bir listede tutar. Oturumlarda size nerede yardım ettiğini de kodunuzla kâğıda not edebilir.
- 18 yaşında ya da üstünde olduğunuz (evet ya da hayır).
- Formdaki yanıtlarınız: her dersin bölümlerine harcadığınız dakikalar, takıldığınız adımlar ve notlarınız, ders dosyası denetiminin sonucu, zorluk puanı (1-5), soru puanınız, ders yorumlarınız ve genel yorumunuz.
- Formun kendisinin yazdıkları: aydınlatma metnini okuduğunuz ve metnin sürümü, rıza kutusunun durumu, zip'in kaydedildiği gün, formun dili ve dakikayı kendiniz yazıp yazmadığınız.
- Yalnızca sizin seçtiğiniz, bim.compu.tr ile yaptığınız dosyalar: proje dosyası (.json), IFC, paftaların PDF'i, liste metni. Form, kaydetmeden önce bu dosyalardaki kişi alanlarını (çizen, kontrol eden, hazırlayan, işveren, adres ve benzerleri) ve proje adını size gösterir ve siler; isterseniz işareti kaldırırsınız.
- PDF'in sayfalarındaki yazılar silinemez: antette bir ad varsa onu araçta silip PDF'i yeniden indirin.

### Amaç

- Yalnızca dersleri ve aracı düzeltmek için: bir dersin ne kadar sürdüğü, nerede takıldığınız, ders dosyası denetiminin doğru karar verip vermediği, soruların ve arayüzün nerede zorladığı. Sizi değerlendirmek için değildir; not verilmez.
- Aşağıdaki ayrı kutuyu işaretlerseniz bir amaç daha: yazdıklarınızdan kısa alıntıların, adınız ve kodunuz olmadan, pilot raporunda kullanılması.

### Nasıl toplanır

- Kısmen otomatik yollarla (form ve eğitmenin bilgisayarındaki içe aktarma betiği) ve otomatik olmayan yolla (eğitmenin kâğıttaki kod listesi ve notları).
- Formu kendi tarayıcınızda doldurursunuz. Sayfa eğitmenin bilgisayarından (aynı odanın ağında) ya da kendi bilgisayarınızdan açılır. Form yazdıklarınızı hiçbir yere göndermez, eğitmenin bilgisayarına da; bize hiçbir şey gönderilmez.
- Taslağınız yalnızca bu tarayıcıda, "compu-bim-pilot-taslak" adlı tek bir kayıtta durur; seçtiğiniz dosyalar taslağa yazılmaz. Formdaki "Verilerimi sil" düğmesi bu kaydı siler; tarayıcının site verilerini temizlemek de siler. Ortak bir bilgisayarda zip'i kaydedince Verilerimi sil'e basın.
- Araç da çalışmanızı yalnızca bu tarayıcıda tutar: Dosya › Yeni proje ya da tarayıcının site verilerini temizlemek onu siler.
- Formun kaydettiği tek zip dosyasını eğitmene kendiniz, elden verirsiniz (USB bellekle, aynı odada). E-posta, bulut sürücü, mesajlaşma uygulaması ya da çevrimiçi form kullanılmaz.

### Hukuki sebep

- Hukuki sebep: [HUKUKİ SEBEP]. Alıntılar için: aşağıdaki ayrı kutuyla vereceğiniz açık rıza.

### Kimlere aktarılır

- Verileriniz yurt içinde ya da yurt dışında kimseye aktarılmaz ve hiçbir zaman herkese açık depoya konmaz.
- Pilot raporunda sayılar ve kimliksiz özetler yer alır; rıza verdiyseniz yazdıklarınızdan kısa alıntılar da, kodsuz. Raporu okuyanlar: [RAPORU OKUYANLAR].

### Ne kadar saklanır

- Zip dosyanız ve içindekiler eğitmenin tek, şifreli bir cihazında durur. Pilot raporu yazılınca, en geç pilot bittikten [SÜRE] sonra, kâğıttaki kod listesi ve notlarla birlikte silinir; [SÜRE] üç ayı geçmez.
- Silinmesini istediğiniz an isteyebilirsiniz: [İLETİŞİM]. Her silme, adınız yazılmadan, tarihi ve katılımcı kodunuzla kaydedilir.

### Haklarınız

- Kanun'un 11'inci maddesi kapsamındaki haklarınız için [İLETİŞİM] üzerinden yazılı olarak başvurabilirsiniz. Başvurunuz en geç otuz gün içinde sonuçlandırılır. Kural olarak ücretsizdir; işlem ayrıca bir maliyet gerektirirse Kurul'un tarifesindeki ücret alınabilir.

### Katılım

- Katılmak isteğe bağlıdır ve yalnızca 18 yaş ve üstü içindir. İstediğiniz an bırakabilirsiniz; bırakmanın derse ya da notunuza hiçbir etkisi yoktur.

- [ ] Aydınlatma metnini okudum, bilgi edindim.

## Açık rıza (isteğe bağlı)

Bu bölüm aydınlatma metninden ayrıdır. Kutu işaretsiz gelir ve isteğe bağlıdır; işaretlemeseniz de pilota katılırsınız.

Hayır demenin ya da pilotu istediğiniz an bırakmanın derse ya da notunuza hiçbir etkisi yoktur.

Rızanızı istediğiniz an geri alabilirsiniz: [İLETİŞİM]. Geri alma, veri sorumlusuna ulaştığı andan itibaren geçerlidir: ondan sonra yazılan bir raporda alıntılarınız kullanılmaz.

- [ ] Formda yazdıklarımdan kısa alıntıların, adım ve katılımcı kodum olmadan, pilot raporunda kullanılmasına açık rıza veriyorum.

> Bu bölüm yalnızca avukat alıntı kullanımını açık rızaya dayandırırsa kalır. Avukat rıza dışı bir şart seçerse ya da
> alıntı hiç kullanılmayacaksa bölüm formdan (`bim/public/pilot/strings.js` CONSENT, `index.html` #s-consent) ve bu
> dosyadan kaldırılır; "Amaç", "Hukuki sebep" ve "Kimlere aktarılır"daki alıntı cümleleri de (C-ONLY-IF-NEEDED).

## Seçenek: pilotun kendisi açık rızaya dayanırsa

Avukat pilotun kendisini (yalnızca alıntıları değil) açık rızaya dayandırırsa aydınlatma metninin onayı rızanın yerine
geçemez (Tebliğ m.5/1-f; ilke kararı 2026/347). Eğitmen yerel kopyayı `--core-consent` ile yapar
(`node scripts/pilot-form-copy.mjs --out … --core-consent`). Form o zaman rıza bölümünü şöyle gösterir ve ilk kutu
işaretlenmeden zip kaydedilmez; [HUKUKİ SEBEP] "açık rızanız" olur (C-CORE-IF-CHOSEN):

### Açık rıza

Bu bölüm aydınlatma metninden ayrıdır. Kutular işaretsiz gelir. Pilota katılmak için ilk kutu gerekir; ikincisi (alıntılar) isteğe bağlıdır.

(Sonra yukarıdaki ikinci ve üçüncü paragraf.)

- [ ] Aydınlatma metninde yazılan verilerimin, orada yazılan amaçla, bu pilot için işlenmesine açık rıza veriyorum.
- [ ] (yukarıdaki alıntı kutusu)

## Avukatın karar vereceği yerler

Bunlar hukuk kontrol listesinin 5. bölümündeki soruların aynısıdır, aynı numaralarla (tek liste orada, kaynaklarıyla).
1-7 yanıtlanmadan pilot başlamaz; 8-10 yayından önce sorulur.

1. **Veri sorumlusu ve hukuki sebep:** eğitmen mi, kurum mu? Pilot açık rızaya mı, m.5/2'deki bir şarta mı dayanır?
   Rıza ise yukarıdaki seçenek kullanılır; alıntılar için rıza gerekmiyorsa rıza bölümü kaldırılır.
2. **Kanun uygulanır mı:** m.28/1-b (anonim hâle getirilerek istatistik) ve m.28/1-c (bilimsel amaçlar) istisnaları
   pilota uyar mı? Kit, Kanun'un uygulandığını varsayar.
3. **VERBİS ve saklama:** sicil istisnası bizim için geçerli mi? Pilot bitiminden [SÜRE] sonra silme (üç ayı geçmez),
   üç yıl tutulan silme kaydı ve [SÜRE] için 30 gün yeterli mi?
4. **Katılımcı kodu ve kâğıttaki liste:** kod takma addır; eğitmen kod listesini ve yardım notlarını kâğıtta tutar
   (egitmen-rehberi.md §2, §6). Bu kâğıtlar "veri kayıt sisteminin parçası" mı (Tebliğ m.5/1-i), metindeki
   "Nasıl toplanır" cümlesi doğru mu?
5. **Alıntılar:** beş kişilik bir grupta kodsuz bir alıntı da yazanı belli edebilir. Alıntılar kişisel veri mi; açık
   rıza doğru dayanak mı; [RAPORU OKUYANLAR] kim olmalı?
6. **Tarayıcıdaki taslak ve sayfanın sunulması:** taslak öğrencinin tarayıcısında tek kayıtta durur. Form ve araç
   eğitmenin bilgisayarından odanın ağında açılırsa o bilgisayar sayfa isteklerini (öğrencinin IP adresiyle) görür.
   Metindeki notlar yeterli mi; istek kayıtları tutulmazsa (egitmen-rehberi.md §2) başka bir şey gerekir mi?
7. **Başvuru yolu:** [İLETİŞİM] ne olmalı? Kanun m.13/1 "yazılı olarak veya Kurulun belirleyeceği diğer yöntemlerle"
   der; kodla katılan öğrencinin kayıtlı bir e-posta adresi yoktur. Ücret cümlesi (m.13/2) doğru mu?
8. **Gizli deneme sınavı** (yayından önce): bağlantısız ve sunulmuyor, ama kamuya açık depoda.
9. **Aracın tarayıcı deposu ve barındırma kayıtları** (yayından önce).
10. **IFC4 belgeleri ve adların betimleyici kullanımı** (yayından önce, düşük öncelik).

## Maddeler nerede karşılanıyor

| Madde | Nerede |
|---|---|
| N-BEFORE | Form önce 18 yaş sorusunu, sonra bu metni gösterir; metin okunmadan soru yok, taslak yok. Test: pilot-form, pilot-legal, bench pilot |
| N-CONTROLLER | "Veri sorumlusu": [VERİ SORUMLUSU], [İLETİŞİM] |
| N-PURPOSE | "Amaç": dersleri ve aracı düzeltmek; değerlendirme yok; rızayla alıntılar |
| N-DATA | "Hangi veriler": kod ve kâğıttaki kod listesi, yardım notları, 18 yaş yanıtı, formun her alanı, formun yazdıkları, seçilen dosyalar, PDF sayfalarının temizlenemediği. Test: pilot-legal |
| N-RECIPIENTS | "Kimlere aktarılır": kimseye, yurt içi ya da dışı; depoya hiç; raporda sayılar, özetler ve rızayla kodsuz alıntılar; [RAPORU OKUYANLAR] |
| N-METHOD-GROUND | "Nasıl toplanır" (kısmen otomatik, kısmen otomatik olmayan; elden teslim), "Hukuki sebep" ([HUKUKİ SEBEP]; alıntılar için açık rıza) |
| N-RETENTION | "Ne kadar saklanır": [SÜRE], üç ayı geçmez; kâğıtlarla birlikte |
| N-RIGHTS | "Haklarınız": Kanun'un 11'inci maddesi, [İLETİŞİM], yazılı, otuz gün, kural olarak ücretsiz, m.13/2'deki ücret |
| N-ACK-ONLY | Tek beyan "okudum, bilgi edindim"; metni kabul etmek ya da onaylamak istenmez. Test: pilot-legal |
| N-BROWSER-STORAGE | "Nasıl toplanır": taslak bu tarayıcıda tek kayıtta; bize ve eğitmenin bilgisayarına hiçbir şey gönderilmez; Verilerimi sil, ortak bilgisayar, tarayıcı verileri; aracın kendi deposu |
| N-PLAIN | Kısa, sade cümleler; İngilizce kopyası `notice-and-consent.en.md` |
| C-ONLY-IF-NEEDED | Yukarıdaki not; avukat karar verir |
| C-CORE-IF-CHOSEN | "Seçenek: pilotun kendisi açık rızaya dayanırsa"; `--core-consent`. Test: pilot-legal, pilot-import |
| C-SEPARATE | Ayrı başlık, aydınlatma metninin altında, kendi beyanıyla. Test: pilot-legal |
| C-SPECIFIC-UNTICKED | Tek iş için tek kutu (alıntı), işaretsiz, isteğe bağlı. Test: pilot-legal, bench pilot |
| C-FREE | "Hayır demenin ya da pilotu istediğiniz an bırakmanın derse ya da notunuza hiçbir etkisi yoktur." |
| C-WITHDRAW | "Rızanızı istediğiniz an geri alabilirsiniz": ulaştığı andan itibaren, sonra yazılan raporda alıntı yok |
