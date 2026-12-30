// The pilot form's words, Turkish first, then English. The notice (NOTICE) and the consent text (CONSENT) carry the
// same sentences as bim/pilot/aydinlatma-ve-riza.md and bim/pilot/notice-and-consent.en.md (DRAFT: a lawyer checks
// them; bim/tests/pilot-legal.test.mjs keeps them the same and checks them against bim/pilot/legal-requirements.json).
// The bracketed placeholders stay as they are in the repository; the instructor fills them only in a local copy
// outside it (scripts/pilot-form-copy.mjs).
export const PLACEHOLDERS = ["[VERİ SORUMLUSU]", "[İLETİŞİM]", "[KATILIMCI KODU]", "[SÜRE]", "[HUKUKİ SEBEP]", "[RAPORU OKUYANLAR]"];
// false: the pilot itself rests on a ground other than consent and the consent part asks only about quotes (the
// default). true: the lawyer bases the pilot itself on explicit consent; the form then shows a second box, needed to
// save, and the consent part's first sentence changes (CONSENT.*.introCore). Only the instructor's local copy sets it
// (node scripts/pilot-form-copy.mjs --core-consent); bim/pilot/aydinlatma-ve-riza.md "Seçenek: pilotun kendisi açık
// rızaya dayanırsa" has the same sentences.
export const CORE_CONSENT = false;
export const NOTICE_VERSION = "taslak-2026-12-30b";
export const NOTICE = {
  tr: {
    title: "Aydınlatma metni",
    draft: "TASLAK: bir avukat kontrol edecek. Köşeli parantezli yerleri eğitmen kendi kopyasında doldurur.",
    parts: [
      ["Veri sorumlusu", ["Veri sorumlusu: [VERİ SORUMLUSU]. Ulaşmak için: [İLETİŞİM]."]],
      ["Hangi veriler", [
        "Adınızı istemiyoruz. Eğitmenin size elden verdiği katılımcı kodunu ([KATILIMCI KODU], örneğin Ö1) yazarsınız.",
        "Hangi kodun kime verildiğini eğitmen yalnızca kâğıttaki bir listede tutar. Oturumlarda size nerede yardım ettiğini de kodunuzla kâğıda not edebilir.",
        "18 yaşında ya da üstünde olduğunuz (evet ya da hayır).",
        "Formdaki yanıtlarınız: her dersin bölümlerine harcadığınız dakikalar, takıldığınız adımlar ve notlarınız, ders dosyası denetiminin sonucu, zorluk puanı (1-5), soru puanınız, ders yorumlarınız ve genel yorumunuz.",
        "Formun kendisinin yazdıkları: aydınlatma metnini okuduğunuz ve metnin sürümü, rıza kutusunun durumu, zip'in kaydedildiği gün, formun dili ve dakikayı kendiniz yazıp yazmadığınız.",
        "Yalnızca sizin seçtiğiniz, bim.compu.tr ile yaptığınız dosyalar: proje dosyası (.json), IFC, paftaların PDF'i, liste metni. Form, kaydetmeden önce bu dosyalardaki kişi alanlarını (çizen, kontrol eden, hazırlayan, işveren, adres ve benzerleri) ve proje adını size gösterir ve siler; isterseniz işareti kaldırırsınız.",
        "PDF'in sayfalarındaki yazılar silinemez: antette bir ad varsa onu araçta silip PDF'i yeniden indirin.",
      ]],
      ["Amaç", [
        "Yalnızca dersleri ve aracı düzeltmek için: bir dersin ne kadar sürdüğü, nerede takıldığınız, ders dosyası denetiminin doğru karar verip vermediği, soruların ve arayüzün nerede zorladığı. Sizi değerlendirmek için değildir; not verilmez.",
        "Aşağıdaki ayrı kutuyu işaretlerseniz bir amaç daha: yazdıklarınızdan kısa alıntıların, adınız ve kodunuz olmadan, pilot raporunda kullanılması.",
      ]],
      ["Nasıl toplanır", [
        "Kısmen otomatik yollarla (form ve eğitmenin bilgisayarındaki içe aktarma betiği) ve otomatik olmayan yolla (eğitmenin kâğıttaki kod listesi ve notları).",
        "Formu kendi tarayıcınızda doldurursunuz. Sayfa eğitmenin bilgisayarından (aynı odanın ağında) ya da kendi bilgisayarınızdan açılır. Form yazdıklarınızı hiçbir yere göndermez, eğitmenin bilgisayarına da; bize hiçbir şey gönderilmez.",
        "Taslağınız yalnızca bu tarayıcıda, \"compu-bim-pilot-taslak\" adlı tek bir kayıtta durur; seçtiğiniz dosyalar taslağa yazılmaz. Formdaki \"Verilerimi sil\" düğmesi bu kaydı siler; tarayıcının site verilerini temizlemek de siler. Ortak bir bilgisayarda zip'i kaydedince Verilerimi sil'e basın.",
        "Araç da çalışmanızı yalnızca bu tarayıcıda tutar: Dosya › Yeni proje ya da tarayıcının site verilerini temizlemek onu siler.",
        "Formun kaydettiği tek zip dosyasını eğitmene kendiniz, elden verirsiniz (USB bellekle, aynı odada). E-posta, bulut sürücü, mesajlaşma uygulaması ya da çevrimiçi form kullanılmaz.",
      ]],
      ["Hukuki sebep", ["Hukuki sebep: [HUKUKİ SEBEP]. Alıntılar için: aşağıdaki ayrı kutuyla vereceğiniz açık rıza."]],
      ["Kimlere aktarılır", [
        "Verileriniz yurt içinde ya da yurt dışında kimseye aktarılmaz ve hiçbir zaman herkese açık depoya konmaz.",
        "Pilot raporunda sayılar ve kimliksiz özetler yer alır; rıza verdiyseniz yazdıklarınızdan kısa alıntılar da, kodsuz. Raporu okuyanlar: [RAPORU OKUYANLAR].",
      ]],
      ["Ne kadar saklanır", [
        "Zip dosyanız ve içindekiler eğitmenin tek, şifreli bir cihazında durur. Pilot raporu yazılınca, en geç pilot bittikten [SÜRE] sonra, kâğıttaki kod listesi ve notlarla birlikte silinir; [SÜRE] üç ayı geçmez.",
        "Silinmesini istediğiniz an isteyebilirsiniz: [İLETİŞİM]. Her silme, adınız yazılmadan, tarihi ve katılımcı kodunuzla kaydedilir.",
      ]],
      ["Haklarınız", [
        "Kanun'un 11'inci maddesi kapsamındaki haklarınız için [İLETİŞİM] üzerinden yazılı olarak başvurabilirsiniz. Başvurunuz en geç otuz gün içinde sonuçlandırılır. Kural olarak ücretsizdir; işlem ayrıca bir maliyet gerektirirse Kurul'un tarifesindeki ücret alınabilir.",
      ]],
      ["Katılım", [
        "Katılmak isteğe bağlıdır ve yalnızca 18 yaş ve üstü içindir. İstediğiniz an bırakabilirsiniz; bırakmanın derse ya da notunuza hiçbir etkisi yoktur.",
      ]],
    ],
    ack: "Aydınlatma metnini okudum, bilgi edindim.",
  },
  en: {
    title: "Privacy notice",
    draft: "DRAFT: a lawyer will check it. The instructor fills in the bracketed parts on their own copy.",
    parts: [
      ["Data controller", ["The data controller: [VERİ SORUMLUSU]. Contact: [İLETİŞİM]."]],
      ["Which data", [
        "We do not ask for your name. You type the participant code the instructor hands you ([KATILIMCI KODU], for example Ö1).",
        "The instructor keeps which code went to whom only on a paper list. They may also note on paper, with your code, where they helped you in a session.",
        "That you are 18 or over (yes or no).",
        "Your answers in the form: the minutes you spent on each part of a lesson, the steps where you got stuck and your notes, the result of the lesson file check, a difficulty score (1-5), your question score, your lesson comments and your general comment.",
        "What the form itself writes: that you read the notice and its version, the state of the consent box, the day the zip was saved, the form's language, and whether you typed the minutes yourself.",
        "Only the files you choose that you made with bim.compu.tr: the project file (.json), the IFC, the sheets' PDF, a schedule's text. Before saving, the form shows you the people fields in these files (drawn by, checked by, author, client, address and the like) and the project name, and clears them; you may untick the box.",
        "The text on a PDF's pages cannot be cleared: if a title block shows a name, delete it in the tool and download the PDF again.",
      ]],
      ["Purpose", [
        "Only to improve the lessons and the tool: how long a lesson takes, where you get stuck, whether the lesson file check decides right, where the questions and the interface are hard. It is not to assess you; there is no grade.",
        "If you tick the separate box below, one more purpose: short quotes from what you wrote may be used in the pilot report, without your name or code.",
      ]],
      ["How it is collected", [
        "Partly by automated means (the form and the import script on the instructor's computer) and by non-automated means (the instructor's paper code list and notes).",
        "You fill in the form in your own browser. The page opens from the instructor's computer (over the room's network) or from your own computer. The form sends what you write nowhere, not to the instructor's computer either; nothing is sent to us.",
        "Your draft stays only in this browser, in one entry named \"compu-bim-pilot-taslak\"; the files you choose are not written to it. The form's \"Delete my data\" button deletes that entry; clearing the browser's site data deletes it too. On a shared computer, press Delete my data once you have saved the zip.",
        "The tool, too, keeps your work only in this browser: File › New project or clearing the browser's site data deletes it.",
        "You hand the one zip file the form saves to the instructor yourself, in person (on a USB stick, in the same room). No e-mail, cloud drive, chat app or online form is used.",
      ]],
      ["Legal ground", ["Legal ground: [HUKUKİ SEBEP]. For quotes: the explicit consent you give with the separate box below."]],
      ["Who receives it", [
        "Your data go to no one, at home or abroad, and are never put into the public repository.",
        "The pilot report holds counts and anonymous summaries; if you consented, also short quotes from what you wrote, without your code. Who reads the report: [RAPORU OKUYANLAR].",
      ]],
      ["How long it is kept", [
        "Your zip file and what it holds stay on one encrypted device of the instructor. They are deleted, with the paper code list and notes, once the pilot report is written, at the latest [SÜRE] after the pilot ends; [SÜRE] is not more than three months.",
        "You may ask for deletion at any time: [İLETİŞİM]. Each deletion is logged with its date and your participant code, never your name.",
      ]],
      ["Your rights", [
        "For your rights under Article 11 of the Law, apply in writing through [İLETİŞİM]. Your request is settled within thirty days at the latest. As a rule it is free of charge; if the work has a cost of its own, the fee in the Board's tariff may be charged.",
      ]],
      ["Taking part", [
        "Taking part is voluntary and only for people aged 18 or over. You may stop at any time; stopping has no effect on the course or your grade.",
      ]],
    ],
    ack: "I have read the privacy notice.",
  },
};
export const CONSENT = {
  tr: {
    title: "Açık rıza (isteğe bağlı)",
    intro: [
      "Bu bölüm aydınlatma metninden ayrıdır. Kutu işaretsiz gelir ve isteğe bağlıdır; işaretlemeseniz de pilota katılırsınız.",
      "Hayır demenin ya da pilotu istediğiniz an bırakmanın derse ya da notunuza hiçbir etkisi yoktur.",
      "Rızanızı istediğiniz an geri alabilirsiniz: [İLETİŞİM]. Geri alma, veri sorumlusuna ulaştığı andan itibaren geçerlidir: ondan sonra yazılan bir raporda alıntılarınız kullanılmaz.",
    ],
    quotes: "Formda yazdıklarımdan kısa alıntıların, adım ve katılımcı kodum olmadan, pilot raporunda kullanılmasına açık rıza veriyorum.",
    titleCore: "Açık rıza",
    introCore: "Bu bölüm aydınlatma metninden ayrıdır. Kutular işaretsiz gelir. Pilota katılmak için ilk kutu gerekir; ikincisi (alıntılar) isteğe bağlıdır.",
    core: "Aydınlatma metninde yazılan verilerimin, orada yazılan amaçla, bu pilot için işlenmesine açık rıza veriyorum.",
  },
  en: {
    title: "Explicit consent (optional)",
    intro: [
      "This part is separate from the notice. The box comes unticked and is optional; you take part even if you leave it unticked.",
      "Saying no, or leaving the pilot at any time, has no effect on the course or your grade.",
      "You may withdraw your consent at any time: [İLETİŞİM]. A withdrawal takes effect from the moment it reaches the data controller: a report written after that uses none of your quotes.",
    ],
    quotes: "I give my explicit consent that short quotes from what I wrote in the form may be used in the pilot report, without my name or participant code.",
    titleCore: "Explicit consent",
    introCore: "This part is separate from the notice. The boxes come unticked. The first box is needed to take part; the second (quotes) is optional.",
    core: "I give my explicit consent that the data listed in the privacy notice are processed for this pilot, for the purpose stated there.",
  },
};
export const S = {
  tr: {
    other: "EN", pageTitle: "Pilot geri bildirim formu",
    lead: "Bu form aracı ve derslerini sınar, sizi değil. Yanıtlarınız bu bilgisayarda kalır; en sonda tek bir zip dosyası kaydeder ve onu eğitmene elden verirsiniz.",
    ageQ: "18 yaşında ya da daha büyük müsünüz?", yes: "Evet", no: "Hayır",
    minor: "Teşekkürler. Bu pilot yalnızca 18 yaş ve üstü içindir; başka bir şey sorulmayacak ve hiçbir şey kaydedilmedi.", ageBack: "Geri",
    codeH: "Katılımcı kodunuz", codeHelp: "Eğitmenin verdiği kod, örneğin Ö1. Adınızı yazmayın.", codeBad: "Kod Ö ve bir sayıdır, örneğin Ö1.",
    draftH: "Taslak", draftOn: "Yanıtlarınız bu tarayıcıda taslak olarak tutuluyor (anahtar: compu-bim-pilot-taslak). Seçtiğiniz dosyalar taslağa yazılmaz: sayfayı yeniden açarsanız onları yeniden seçin.",
    restored: "Taslağınız geri yüklendi.",
    lessonsH: "Dersler", order: "Sıra: 01, 02, 03, 05, 06, 07 (04 yok). 16 ve 18 (Proje 1) isteğe bağlıdır. Bir bölüme başlarken saati başlatın, ara verince durdurun; ya da dakikayı kendiniz yazın.",
    lesson: "Ders", est: "Derslerin verdiği süre:", min: "dk", noEst: "süre verilmemiş", optional: "isteğe bağlı",
    parts: { tutorial: "Öğretici (araçta)", reading: "Nasıl yapılır, başvuru, açıklama", questions: "Sorular" },
    start: "Başlat", stop: "Durdur", typed: "ya da dakika:",
    stuckH: "Nerede takıldınız?", stuckAdd: "Takıldığım bir yer ekle", stuckPart: "Bölüm", stuckStep: "Adım no", remove: "Kaldır",
    checkH: "Ders dosyası denetimi", checkHelp: "Dersin sonunda dosyanızı ders dosyası denetimine verdiyseniz sonucu seçin.", checkNone: "Bu dersin dosya denetimi yok (kendi kendine denetim listesiyle biter).",
    results: { "": "Çalıştırmadım", pass: "Geçti", warn: "Uyarılarla geçti", fail: "Hata verdi", cannot: "Çalıştıramadım" },
    checkTextH: "Denetimin dediği yanlış mı geldi? Hangi satır, neden? (isteğe bağlı)",
    diffH: "Zorluk", diffHelp: "1 çok kolay, 5 çok zor",
    qH: "Sorular", of: "doğru, toplam",
    filesH: "Aracın dosyaları (isteğe bağlı)", filesHelp: "Bu derste araçtan indirdiğiniz dosyalar: proje dosyası (.json), IFC, paftaların PDF'i, liste metni (.txt, .csv). Ekran görüntüsü ya da fotoğraf eklemeyin.",
    found: "Bu dosyada şunlar var:", noneFound: "Aracın bilinen kişi alanlarında bir şey yok. Kendi yazdığınız yerlerde (adlar, açıklamalar, notlar) bir ad varsa onu araçta silin.", clearBox: "Kişi alanlarını ve proje adını temizle (önerilir)",
    pdfNote: "PDF'in sayfalarındaki yazılar temizlenemez: antette ad varsa araçta silip PDF'i yeniden indirin.",
    kinds: { project: "proje dosyası", ifc: "IFC", pdf: "PDF", text: "liste metni", csv: "liste metni (CSV)" },
    refused: { picture: "Resim dosyaları alınmaz.", notOurs: "Bu dosya aracın dışa aktardığı bir dosya değil; yalnızca bim.compu.tr'nin proje dosyası, IFC'si, PDF'i ve liste metni (TXT ya da CSV) alınır.", tooBig: "Dosya çok büyük (en çok 25 MB).", tooMuch: "Dosyaların toplamı çok büyük (bir zip'te en çok 100 MB).", empty: "Dosya boş." },
    commentH: "Bu ders hakkında bir yorum",
    generalH: "Genel yorum", generalHelp: "Arayüz, dersler, sorular: aklınıza ne gelirse.",
    freeWarn: "Buraya sağlık, inanç gibi özel nitelikli bilgiler ya da kimsenin adını (sizinki dahil) yazmayın.",
    saveH: "Kaydet", previewH: "Zip dosyasının içinde şunlar olacak:", save: "Zip dosyasını kaydet",
    saveHelp: "Zip dosyası bu bilgisayarın İndirilenler klasörüne kaydedilir. Onu eğitmene elden verin.",
    saved: "Kaydedildi:", needAck: "Önce aydınlatma metnini okuyun.", needCode: "Önce katılımcı kodunuzu yazın.",
    wipe: "Verilerimi sil", wipeAsk: "Bu tarayıcıdaki taslak ve formdaki her şey silinsin mi? Kaydettiğiniz zip dosyaları silinmez.", wiped: "Silindi. Bu tarayıcıda pilotun taslağı yok.",
    unsaved: "kaydedilmemiş değişiklik var", brief: "Yönerge: eğitmenin verdiği öğrenci yönergesi. Bırakmak isterseniz önce Verilerimi sil'e basın, sonra formu kapatın.",
    needCore: "Pilota katılmak için önce açık rıza kutusunu işaretleyin.",
    draftAsk: "Bu tarayıcıda bir pilot taslağı var (son kayıt: {date}). Sizin mi?", draftMine: "Evet, benim", draftNot: "Hayır, sil ve baştan başla",
    afterSave: "Ortak bir bilgisayardaysanız taslağı şimdi silin; sonra gelen kişi yanıtlarınızı görmesin.", afterSaveWipe: "Taslağı bu tarayıcıdan sil",
    stopped: "Sayfa kapandığında çalışan saat durduruldu: {what}. Çalışmaya devam ediyorsanız yeniden Başlat'a basın.",
    l18Needs: "Proje 1 ders 01–17'nin hepsini ister (listeler, paftalar, etiketler, revizyonlar ders 11, 13 ve 14'te). Bu pilot onların yalnızca altısını kapsar: 01–17'yi bitirmediyseniz bu dersi atlayın.",
  },
  en: {
    other: "TR", pageTitle: "Pilot feedback form",
    lead: "This form tests the tool and its lessons, not you. Your answers stay on this computer; at the end it saves one zip file, which you hand to the instructor in person.",
    ageQ: "Are you 18 or older?", yes: "Yes", no: "No",
    minor: "Thank you. This pilot is for people aged 18 or over only; nothing else will be asked and nothing was saved.", ageBack: "Back",
    codeH: "Your participant code", codeHelp: "The code the instructor gave you, for example Ö1. Do not type your name.", codeBad: "A code is Ö and a number, for example Ö1.",
    draftH: "Draft", draftOn: "Your answers are kept as a draft in this browser (key: compu-bim-pilot-taslak). The files you choose are not written to the draft: if you open the page again, choose them again.",
    restored: "Your draft was restored.",
    lessonsH: "Lessons", order: "Order: 01, 02, 03, 05, 06, 07 (there is no 04). 16 and 18 (Project 1) are optional. Start the clock when you start a part and stop it for a break, or type the minutes yourself.",
    lesson: "Lesson", est: "Time the lesson states:", min: "min", noEst: "no time stated", optional: "optional",
    parts: { tutorial: "Tutorial (in the tool)", reading: "How-to, reference, explanation", questions: "Questions" },
    start: "Start", stop: "Stop", typed: "or minutes:",
    stuckH: "Where did you get stuck?", stuckAdd: "Add a place where I got stuck", stuckPart: "Part", stuckStep: "Step no.", remove: "Remove",
    checkH: "Lesson file check", checkHelp: "If you gave your file to the lesson file check at the end of the lesson, choose its result.", checkNone: "This lesson has no file check (it ends in a self-check list).",
    results: { "": "I did not run it", pass: "Passed", warn: "Passed with warnings", fail: "Gave errors", cannot: "I could not run it" },
    checkTextH: "Did the check say something wrong? Which line, and why? (optional)",
    diffH: "Difficulty", diffHelp: "1 very easy, 5 very hard",
    qH: "Questions", of: "right, out of",
    filesH: "The tool's files (optional)", filesHelp: "The files you downloaded from the tool in this lesson: the project file (.json), the IFC, the sheets' PDF, a schedule's text (.txt, .csv). Do not add screenshots or photos.",
    found: "This file holds:", noneFound: "Nothing in the tool's known people fields. If a place you wrote yourself (names, descriptions, notes) holds a name, delete it in the tool.", clearBox: "Clear the people fields and the project name (recommended)",
    pdfNote: "The text on the PDF's pages cannot be cleared: if a title block shows a name, delete it in the tool and download the PDF again.",
    kinds: { project: "project file", ifc: "IFC", pdf: "PDF", text: "schedule text", csv: "schedule text (CSV)" },
    refused: { picture: "Pictures are not taken.", notOurs: "This is not a file the tool exports; only bim.compu.tr's project file, IFC, PDF and schedule text (TXT or CSV) are taken.", tooBig: "The file is too big (25 MB at most).", tooMuch: "The files are too big together (100 MB at most in one zip).", empty: "The file is empty." },
    commentH: "A comment on this lesson",
    generalH: "General comment", generalHelp: "The interface, the lessons, the questions: whatever comes to mind.",
    freeWarn: "Do not write health, belief or other special-category information here, or anyone's name (yours included).",
    saveH: "Save", previewH: "The zip file will hold:", save: "Save the zip file",
    saveHelp: "The zip file is saved in this computer's Downloads folder. Hand it to the instructor in person.",
    saved: "Saved:", needAck: "Read the privacy notice first.", needCode: "Type your participant code first.",
    wipe: "Delete my data", wipeAsk: "Delete the draft in this browser and everything in the form? Zip files you saved are not deleted.", wiped: "Deleted. There is no pilot draft in this browser.",
    unsaved: "unsaved changes", brief: "Brief: the student brief the instructor gave you. If you want to stop, first press Delete my data, then close the form.",
    needCore: "To take part, first tick the explicit consent box.",
    draftAsk: "This browser holds a pilot draft (last saved: {date}). Is it yours?", draftMine: "Yes, it is mine", draftNot: "No, delete it and start again",
    afterSave: "On a shared computer, delete the draft now, so that the next person does not see your answers.", afterSaveWipe: "Delete the draft from this browser",
    stopped: "A clock that was running when the page closed was stopped: {what}. If you are still working, press Start again.",
    l18Needs: "Project 1 needs all of lessons 01–17 (schedules, sheets, tags and revisions are in lessons 11, 13 and 14). This pilot covers only six of them: skip this lesson unless you have finished 01–17.",
  },
};
