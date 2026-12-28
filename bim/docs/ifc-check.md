# IFC denetim listesi (bir insan için)

Amaç: 3d.compu.tr'nin yazdığı IFC4 dosyasının gerçek bir BimApp ve ücretsiz bir IFC görüntüleyicide nasıl açıldığını
bir kez, elle ve kayıtlı olarak görmek. 3d/README.md bugün "IFC4 yazılır (gerçek bir BIM programında henüz açılmadı)"
diyor; bu liste o boşluğu kapatır ve BIM aracının (bim/) IFC'si için de ölçü olur. Sonuç bu dosyanın sonundaki forma
yazılır ve forma eklenen ekran görüntüleri ile log dosyası `bim/docs/ifc-check/<tarih>/` altına konur.

BimApp IFC davranışı hakkında buradaki her bilgi aşağıdaki Vendor yardım sayfalarından okunmuştur (2026-12-27).
Sürüm farkı olabilir: denetimi yapan, kendi BimApp sürümünün aynı sayfasına bakar ve sürümü forma yazar.

- Using IFC Files (BimApp 2027): https://example.invalid/removed-link
- Link an IFC File (BimApp 2026): https://example.invalid/removed-link
- About Linking to IFC Files (BimApp 2026): https://example.invalid/removed-link
- Open an IFC File (BimApp 2026): https://example.invalid/removed-link

## 1. Dosyayı hazırlamak (3d.compu.tr)

1. https://3d.compu.tr (ya da yerelde `php -S localhost:8095 3d/scripts/dev-router.php`) açılır.
2. "?" menüsünden **Örnek ev** açılır (iki katlı ev, `3d/public/examples/iki-katli-ev.json`).
3. Üst çubukta **6 Teslim** adımı açılır, **Diğer biçimler** altından **IFC** indirilir. Dosya adı ve boyutu forma yazılır.
   (Aynı dosya Teslim klasörünün `04_model/` klasöründe de vardır.)
4. Karşılaştırma için beklenen sayılar. Bunlar örnek evin bütününün node'da yazılan IFC'sinden sayıldı (2026-12-27,
   `3d/public/app/ifc.js`); Teslim panelindeki seçim ve ayarlar sayıları biraz değiştirebilir, fark forma yazılır:

   | IFC varlığı | sayı |
   |---|---|
   | IfcBuildingStorey | 2 ("Zemin Kat" +0,00 m, "1. Kat" +3,00 m) |
   | IfcWall | 25 |
   | IfcSlab | 3 |
   | IfcColumn / IfcBeam | 23 / 44 |
   | IfcWindow / IfcDoor | 14 / 7 |
   | IfcOpeningElement (IfcRelVoidsElement, IfcRelFillsElement) | 21 (21, 21) |
   | IfcSpace | 8 (her birinde Qto_SpaceBaseQuantities: Height, NetFloorArea, NetVolume) |
   | IfcRoof, IfcStair | 1, 1 |
   | IfcRailing | 12 |
   | IfcCovering (sıva, şap, kaplama katmanları) | 92 |
   | IfcMaterialLayerSet | 5 |
   | IfcPropertySet | 0: dosyada bugün özellik kümesi (Pset_WallCommon vb.) **yoktur**; yalnız miktar kümeleri vardır |

   Dosyanın başlığı: `FILE_SCHEMA(('IFC4'))`, `ViewDefinition [DesignTransferView_V1.0]`; birimler metre, metrekare,
   metreküp, radyan; Z yukarı.

## 2. BimApp: bağlamak (Link IFC)

Vendor göre bağlamak IFC kullanmanın tercih edilen ve tam desteklenen yoludur; bağlı IFC BimApp salt okunurdur
ve kaynak dosya değişince yeniden yüklenerek güncellenir (Using IFC Files, About Linking). BimApp IFC2x3, IFC4 ve IFC4.3
şemalarına dayanan dosyaların bağlanmasını destekler (Using IFC Files).

Adımlar (Link an IFC File):
1. (İsteğe bağlı) File > Open > IFC Options: Import IFC Options penceresinde varsayılan şablon, sınıf eşleme dosyası.
   Şablon seçilmezse BimApp Options > File Locations'taki ilk şablon kullanılır. Hangi şablonun kullanıldığı forma yazılır.
2. Bağlantıyı alacak bir BimApp modeli açılır (yeni, boş bir proje yeter).
3. Insert sekmesi > Link paneli > **Link IFC**.
4. Open IFC File penceresinde dosya seçilir.
5. Positioning: çoğu durumda **Auto - Origin to Origin**.
6. Open.

BimApp IFC'nin yanına üç dosya yazar: `<dosya>.ifc.RVT` (ara model), `<dosya>.ifc.log.html` (log) ve
`<dosya>.ifc.sharedparameters.txt` (Link an IFC File). Log dosyası forma eklenir. Ara model doğrudan değiştirilmez (About Linking).
BimApp 2024.1'den beri Link IFC varsayılan olarak yeni bir bağlama işlemcisi kullanır (Link an IFC File); kullanılan
sürüm forma yazılır.

Bakılacaklar:
- [ ] Bağlantı hatasız yüklendi mi? Log'daki uyarı ve hata sayısı, tekrar eden ilk üç ileti.
- [ ] Bina yerinde mi (Origin to Origin): proje başlangıç noktasına göre konum, kuzey; ölçeği doğru mu (bir duvar boyu
      ölçülür: metre/santimetre karışıklığı 100 kat fark olarak görünür).
- [ ] Katlar: iki kat (Zemin Kat, 1. Kat) ve kotları görünüyor mu? Kat planı görünümlerinde bağlı geometri doğru kattan mı kesiliyor?
- [ ] Duvarlar: 25 duvar, kalınlıkları; duvarların kategorisi (Walls) ve tipi; malzeme katmanları (IfcMaterialLayerSet)
      görünüyor mu?
- [ ] Açıklıklar: duvarlardaki kapı ve pencere boşlukları açık mı, kapılar (7) ve pencereler (14) yerinde ve doğru
      kategoride mi? (Not: bağlı bir IFC duvarına BimApp kapı ya da pencere eklenemez: Using IFC Files.)
- [ ] Mekanlar: IfcSpace'ler (8) görünüyor ya da seçilebiliyor mu, adları ve alanları (NetFloorArea) okunuyor mu?
      BimApp kendi odaları (Room) bağlı duvarlarla sınırlanabiliyor mu? (About Linking: IFC duvarları, çatıları, döşemeleri,
      tavanları, kolonları, kapıları ve pencereleri oda sınırı olabilir, IFC duvarında sınır duvarın bitmiş yüzüdür; bağlanan IFC'de
      Room Bounding özelliği varsayılan olarak kapalıdır, gerekirse açılır.)
- [ ] Özellikler: bir duvar, bir pencere, bir mekan seçilip Properties'te IFC'den gelen değerlere bakılır (GlobalId, ad,
      tip, miktarlar). Dosyada IfcPropertySet olmadığı bilinir: eksik görünen özellikler buna bağlı mı, not edilir.
- [ ] Ölçü ve etiket: bağlı geometrinin yüzüne ölçü verilebiliyor, eleman etiketlenebiliyor mu (About Linking bunları destekler)?
- [ ] Güncelleme: 3d.compu.tr'de bir duvar değiştirilip IFC yeniden indirilir, aynı adla eskisinin yerine konur, BimApp
      bağlantı yeniden yüklenir (About Linking: yeniden yükleyince model değişikliği gösterir; menüdeki yeri sürüme göre forma yazılır). Değişen duvar güncellendi mi, değişmeyenler aynı mı kaldı? BimApp
      güncellemede IFC GUID'lerini kullanır (About Linking); 3d.compu.tr GlobalId'leri projenin kimliğinden ve nesnenin
      kimliğinden üretir, bu yüzden aynı nesne aynı GlobalId'yi almalıdır.

## 3. BimApp: açmak (Open IFC)

Vendor 2027 yardımı bu yolun tam desteklenmediğini ve dikkatle kullanılması gerektiğini söyler; açılan dosya kaynak
IFC'ye bağlı olmayan ayrı bir model olur (Using IFC Files). Yine de öğrencinin "IFC'den düzenlenebilir model"
beklentisini görmek için bir kez denenir.

Adımlar (Open an IFC File):
1. File > Open > **IFC**. Gerekirse Files of type: ifc.
2. **Auto-Join Elements** varsayılan olarak seçilidir (duvarlar duvarlara ve kolonlara birleşir); ilk denemede seçili
   bırakılır, sonuç kötüyse kapatılıp ikinci kez denenir; ikisi de forma yazılır.
3. **Correct lines that are slightly off axis** varsayılan olarak seçilidir (0,1 dereceden az sapan çizgileri düzeltir);
   seçili bırakılır.
4. Open. BimApp varsayılan şablondan yeni bir model kurar. Log: IFC'nin yanında `<dosya>.ifc.log`.

Yardım sayfasının notu: çok sayıda ya da büyük negatif koordinat geometrinin beklenen yerde durmamasına yol açabilir.
Örnek evin koordinatları parselin köşesine yakındır; yine de konum forma yazılır.

Bakılacaklar: Bölüm 2'deki liste, ayrıca:
- [ ] Duvarlar BimApp duvarı (düzenlenebilir sistem ailesi) olarak mı geldi, yoksa genel model / içe aktarılmış geometri olarak mı?
- [ ] Bir pencere taşınabiliyor mu, boşluğu onunla birlikte gidiyor mu?
- [ ] Döşemeler, çatı, merdiven, korkuluk hangi kategoride?

## 4. Ücretsiz bir IFC görüntüleyicide

BimApp bağımsız ikinci bir okuma: dosyanın kendisinde mi, BimApp yorumunda mı bir sorun olduğunu ayırır. Denetimi
yapan ücretsiz bir IFC görüntüleyici seçer (örnekler: BIMvision, Open IFC Viewer, FreeCAD'in IFC açması, Bonsai
(eski adıyla BlenderBIM) ile IfcOpenShell). Hangisi ve sürümü forma yazılır. Bu depo hiçbirini indirmez ve önermez;
seçim denetimi yapanındır.

- [ ] Dosya hatasız açıldı mı? Görüntüleyicinin uyarıları.
- [ ] Ağaç: IfcProject > IfcSite > IfcBuilding > IfcBuildingStorey (2) ve altında elemanlar.
- [ ] Sayılar Bölüm 1'deki tabloyla aynı mı?
- [ ] Açıklıklar duvarlarda gerçekten oyulmuş mu (bir duvarın içine bakılır)?
- [ ] Mekanların miktarları (NetFloorArea) 3d.compu.tr'nin Listeler panelindeki mahal alanlarıyla aynı mı (iki ondalıkta)?
- [ ] Malzemeler: bir duvarın katmanları (iç sıva, duvar, dış sıva) ve kalınlıkları.
- [ ] Birimler: metre; bir duvarın boyu 3d.compu.tr'dekiyle aynı.
- [ ] Varsa görüntüleyicinin şema denetimi (IFC4) ne diyor?

## 5. Sonuç formu

Her deneme için bir kopya doldurulur ve `bim/docs/ifc-check/<YYYY-MM-DD>-<ad>.md` olarak kaydedilir.

```
Tarih:
Denetleyen:
3d.compu.tr sürümü (git commit ya da sayfanın tarihi):
IFC dosyası: adı, boyutu (bayt), Teslim panelinde seçilenler:
İşletim sistemi:

BimApp sürümü ve güncellemesi:
Şablon (Import IFC Options):
Bağlama işlemcisi: yeni (varsayılan) / eski
Link IFC:     yüklendi  evet / hayır      süre:      log uyarı sayısı:      log hata sayısı:
  konum ve ölçek:                 doğru / yanlış   not:
  katlar (2):                     görünen:         kotlar doğru: evet / hayır
  duvarlar (25):                  görünen:         kategori:        katmanlar görünüyor: evet / hayır
  açıklıklar (21):                boş: evet / hayır   kapılar (7):    pencereler (14):
  mekanlar (8):                   görünen:         alanlar okunuyor: evet / hayır
  odalar bağlı duvarlarla sınırlandı: evet / hayır  (Room Bounding açıldı mı: )
  özellikler (bir duvar, bir pencere, bir mekan):
  yeniden yükleme sonrası değişen duvar güncellendi: evet / hayır   diğerleri aynı: evet / hayır
Open IFC:     açıldı  evet / hayır      Auto-Join: açık / kapalı      süre:
  duvarlar düzenlenebilir BimApp duvarı: evet / hayır    pencere boşluğuyla taşınıyor: evet / hayır
  döşeme / çatı / merdiven / korkuluk kategorileri:

IFC görüntüleyici ve sürümü:
  açıldı: evet / hayır    uyarılar:
  ağaç doğru: evet / hayır     sayılar tabloyla aynı: evet / hayır (farklar: )
  açıklıklar oyulmuş: evet / hayır    mekan alanları Listeler'le aynı: evet / hayır
  birimler ve bir duvar boyu:
  şema denetimi:

Bulunan sorunlar (her biri: ne, nerede, ekran görüntüsü dosyası, log satırı):
1.
2.
3.

Ekler: <dosya>.ifc.log.html, <dosya>.ifc.log, ekran görüntüleri
```
