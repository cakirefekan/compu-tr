# IFC denetim listesi (bir insan için)

Amaç: 3d.compu.tr'nin ve BIM aracının (bim/) yazdığı IFC4 dosyasının ücretsiz bir IFC görüntüleyicide nasıl açıldığını
bir kez, elle ve kayıtlı olarak görmek. 3d/README.md bugün "IFC4 yazılır (gerçek bir BIM programında henüz açılmadı)"
diyor; bu liste o boşluğu kapatır ve BIM aracının IFC'si için de ölçü olur. Sonuç bu dosyanın sonundaki forma yazılır
ve forma eklenen ekran görüntüleri ile görüntüleyicinin uyarıları `bim/docs/ifc-check/<tarih>/` altına konur.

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

## 2. Ücretsiz bir IFC görüntüleyicide

Dosyanın kendisini, aracın dışında bir okuyucuyla görmek. Denetimi yapan ücretsiz bir IFC görüntüleyici seçer. Hangisi ve sürümü forma yazılır. Bu depo hiçbirini indirmez ve önermez;
seçim denetimi yapanındır.

- [ ] Dosya hatasız açıldı mı? Görüntüleyicinin uyarıları.
- [ ] Ağaç: IfcProject > IfcSite > IfcBuilding > IfcBuildingStorey (2) ve altında elemanlar.
- [ ] Sayılar Bölüm 1'deki tabloyla aynı mı?
- [ ] Açıklıklar duvarlarda gerçekten oyulmuş mu (bir duvarın içine bakılır)?
- [ ] Mekanların miktarları (NetFloorArea) 3d.compu.tr'nin Listeler panelindeki mahal alanlarıyla aynı mı (iki ondalıkta)?
- [ ] Malzemeler: bir duvarın katmanları (iç sıva, duvar, dış sıva) ve kalınlıkları.
- [ ] Birimler: metre; bir duvarın boyu 3d.compu.tr'dekiyle aynı.
- [ ] Varsa görüntüleyicinin şema denetimi (IFC4) ne diyor?

## 3. Sonuç formu

Her deneme için bir kopya doldurulur ve `bim/docs/ifc-check/<YYYY-MM-DD>-<ad>.md` olarak kaydedilir.

```
Tarih:
Denetleyen:
3d.compu.tr sürümü (git commit ya da sayfanın tarihi):
IFC dosyası: adı, boyutu (bayt), Teslim panelinde seçilenler:
İşletim sistemi:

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
