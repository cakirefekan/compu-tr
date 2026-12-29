---
lesson: 03-roofs-attach
kind: explanation
lang: tr
title: "Çatı neden kenarlarıyla anlatılır, duvarlar ona neden bağlanır?"
objectives: [1.3.c, 1.1.c]
minutes: 15
tool: bim.compu.tr
---

# Çatı neden kenarlarıyla anlatılır, duvarlar ona neden bağlanır?

## Aşağıdan çizilen çatı

Bir usta eğimli çatıyı planından kurar: dört bir yandaki saçak çizgisi, ve her saçak için oradan bir eğimin kalkıp
kalkmadığı, ne kadar dik olduğu. Yükselen iki eğim buluştuğu yerde mahya ya da kırma çizgisi olur; yükselmeyen
saçakta uç düşey kalır ve duvarın üstünde bir alınlık belirir. İzdüşüm çatısı tam bu anlatımdır: her biri *eğim
verir*, *eğim* ve *saçak* taşıyan kapalı bir kenar döngüsü. Düzlemleri ve nerede buluştuklarını araç (BimApp gibi)
bulur.

Kırma çatıyı beşiğe çevirmek bu yüzden iki tıklama sürdü ve plana dokunmadı: çatının çevresini değil, iki kenarın ne
söylediğini değiştirdiniz. Her yüz yine aynı planın üstünde 30° eğimli olduğu için alan da aynı kaldı: çatının eğimli
alanı, biçimi ne olursa olsun, plan alanının eğimin kosinüsüne bölümüdür.

## Saçak nereden başlar?

Duvarlardan yapılınca çatının kenarları duvarın bir yüzünden başlamak zorundadır. BimApp varsayılanı ve bu aracınki
**dış bitmiş yüzdür**: saçak, saçağın bitmiş duvardan ne kadar taştığıdır. *Duvarın çekirdeğine kadar uzat* ile
kenarlar **çekirdeğin dış yüzünden**, yani taşıyıcı kısımdan (burada tuğla) başlar ve saçak oradan ölçülür; aynı 50
cm ile saçak 2 cm, sıvanın kalınlığı kadar, içeri gelir. Hangisinin doğru olduğu çizimdeki ölçünün ne demek
istediğine bağlıdır: saçağın bitmiş yüzden mi, çatıyı taşıyan yapıdan mı taştığı.

## Duvarı uzatmak yerine neden bağlamak?

Doğu duvarının mahyaya ulaşması için bir üst kaçıklık yazabilirdiniz. Bir dikdörtgen olurdu: uçlarında çok yüksek,
çatıyı delen, ve eğim değiştiği anda yine yanlış. Bağlı duvarın üstte kendine ait bir yüksekliği yoktur: üstü duvar
boyunca *çatının alt yüzüdür*. Eğimi 35° yaptığınızda alınlık duvarları dokunulmadan izledi.

Bu, bir duvarı bir seviyeye bağlamakla (ders 01) aynı fikrin bir adım ötesidir: bir sayı yerine bir ilişki. İlişki
geri alınabilir: çözülen duvar, hep koruduğu seviye kısıtına döner.

Saçak duvarları hangi duvarları bağlayacağınızı neden seçtiğinizi gösterir. Saçağı 50 cm taşan bir çatının altında,
duvarın orta çizgisinin üstünde alt yüz zaten 300 cm'nin yaklaşık 12 cm üstündedir; bağlanınca kuzey duvarı ona kadar
yükseldi. Bunun doğru olup olmadığı bir tasarım kararıdır (bir oturma kirişi, bir hatıl), yazılımın karar vereceği bir
şey değil.

BimApp ilişkiyi bir adım daha götürür: bir duvar birkaç elemana bağlanabilir ve "only the overlapped part will attach
to the floor" (yalnız örtüşen kısım bağlanır). İki ayrı yükseklikteki çatının altındaki bir duvar, böylece her birini
altında kaldığı yerde izleyebilir. Bu araç da üst için böyle yapar (alt tek döşemede kalır). Duvarın yalnız bir
kısmının üstünde kalan tek bir döşeme ya da tavanda yalnız o kısım onun yüzünü izler, gerisi duvarın kendi üstünde
kalır; iki çatıda üstün her parçası üstündeki çatıyı izler, ikisi birden duvarın
üstündeyse alçak olan kazanır (bizim kuralımız, sayfa söylemediği için).

## IFC4'te

| Burada | IFC4 | IFC belgelerinden |
|---|---|---|
| Çatı | bir IfcRoof, PredefinedType kenarlarından (burada GABLE_ROOF) | GABLE_ROOF: "A roof sloping downward in two parts from a central ridge" |
| Yüzleri | her yüz için bir IfcSlab (ROOF), IfcRoof'un topladığı (IfcRelAggregates) | "A roof may be aggregated into slabs for each face." |
| Eğim | her çatı parçasında Pset_SlabCommon.PitchAngle | PitchAngle: "Angle of the slab to the horizontal when used as a component for the roof" |
| Bağlı duvar | gövdesi bağlı biçimde olan bir IfcWall | |

Aracın dışa aktarımı onu yapan kuralı değil sonucu (duvarın biçimini) yazar. Dosyayı açan program doğru biçimde bir
alınlık duvarı görür, ama dosyamızda çatı değişirse duvarı çatının altında tutmasını söyleyen bir şey yoktur.

BimApp varsayılan eşlemesi çatıları IfcRoof'a gönderir (sources.md A7). BimApp çatının biçimini ve PitchAngle'ı
yazıp yazmadığı açtığımız bir sayfada yazmıyor; bu yüzden ayna görevinin denetleyicisi bu ikisi için yalnız uyarır,
IfcRoof'u ister ve duvarların yüksekliklerini okur.

> **BimApp bunun adı…** *Roof by Footprint*, *Defines Roof Slope*, *Attach Top/Base*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
