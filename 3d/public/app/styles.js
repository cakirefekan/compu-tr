// 3d.compu.tr: style guides (Üslup yönergesi). A design panel of architecture teachers wrote them for
// this tool: each approach in Turkish and English, with the steps in 3d.compu.tr and what a teacher checks.
// Approaches are described in their own words; buildings are named only as examples.
export const STYLES = [
 {
  "id": "le-corbusier",
  "period": "1920s-1960s",
  "examples": [
   "Villa Savoye",
   "Villa Stein",
   "Unite d'Habitation",
   "Notre-Dame-du-Haut, Ronchamp",
   "Couvent de La Tourette"
  ],
  "tr": {
   "name": "Le Corbusier yaklaşımı",
   "summary": "Betonarme Dom-ino iskeleti taşıyıcıyı duvardan ayırır; plan ve cephe bu sayede serbest kalır. Beş nokta ve Modulor oranlarıyla yapı, içinde yürünerek okunan bir mimari gezinti olarak kurgulanır.",
   "principles": [
    "Taşıyan kolon ve döşemedir, duvar taşımaz",
    "Pilotis: zemin kat açık, kütle yerden kalkar",
    "Serbest plan: bölücü duvarlar kolon ızgarasından bağımsız",
    "Serbest cephe: cephe kolonların önünden geçen ince bir kabuk",
    "Bant pencere: köşeden köşeye yatay pencere şeridi",
    "Çatı bahçesi: yapının kapladığı zemin çatıda geri kazanılır",
    "Mimari gezinti: rampa ve merdivenle kurgulanan hareket"
   ],
   "plan": [
    "Önce aks ızgarasını kur (ör. 4,75 x 4,75 m), duvarları sonra ve ızgaradan bağımsız yerleştir",
    "Kolonları cephe hattının 1-1,5 m içine al; cephe konsol döşemenin ucunda kalsın",
    "Bölücü duvarlar kırık veya eğri olabilir, kolona yaslanmak zorunda değil",
    "Rampa veya merdiveni planın ortasına, hareket aksı olarak koy",
    "Zemin katta yalnızca giriş, servis ve araç dönüşü; yaşam üst katta",
    "Kat planları birbirinden farklı olabilir, kolon ızgarası her katta aynı kalır"
   ],
   "structure": [
    "Betonarme çerçeve: kolon 25x25 - 30x30 cm kare veya Ø25-30 cm yuvarlak",
    "Aks aralığı 4-5 m, iki yönde eşit",
    "Kirişsiz veya gizli kirişli düz döşeme, 20-25 cm",
    "Döşeme kolon hattından 1-1,5 m konsol çıkar",
    "Temel: kolon altında tekil temel"
   ],
   "massing": [
    "Saf prizma: kare veya dikdörtgen kutu",
    "Kutu pilotis üzerinde durur, zemin kat kütlesi geri çekilir",
    "Çatıda serbest eğri formlar: merdiven kulesi, rüzgar perdesi",
    "İçeride en az bir çift yükseklikli boşluk"
   ],
   "facade": [
    "Bant pencere: yükseklik 100-120 cm, denizlik 90-100 cm, köşeden köşeye",
    "Kolon pencerenin içinden geçmez: kolon cepheden 1 m içeride, camın arkasında kalır",
    "Dolu ve boş ölçüleri Modulor dizisinden seçilir",
    "Geç dönemde derin beton güneş kırıcı (brise-soleil) ızgara"
   ],
   "materials": [
    "Sıvalı, beyaz boyalı betonarme (erken dönem)",
    "Brüt beton, kalıp izi görünür (geç dönem)",
    "İnce profilli çelik doğrama",
    "İç duvarlarda ana renkler: kırmızı, mavi, sarı"
   ],
   "roof": [
    "Düz, kullanılabilir teras çatı ve bahçe; parapet 100-110 cm",
    "Çatıda serbest formlu perde duvarlar ve merdiven çıkışı",
    "Yağmur suyu yapı içinden iner, saçak ve oluk yok"
   ],
   "numbers": [
    "Modulor insan boyu: 183 cm, kol yukarıda 226 cm",
    "Modulor kırmızı dizi: 27, 43, 70, 113, 183 cm",
    "Aks aralığı: 4,75 m",
    "Döşeme konsolu: 1-1,5 m",
    "Bant pencere: 110 cm yükseklik, 90 cm denizlik",
    "Net kat yüksekliği: 2,26 m (Modulor) - brüt 3 m"
   ],
   "in_tool": [
    "Aks: 4,75 m aralıklı 4 x 4 ızgara (1-4 / A-D)",
    "Kolon: aks kesişimlerine 30x30 cm kolon",
    "Taşıyıcı > kolonlar arası kiriş, sonra kirişlere döşeme",
    "Döşeme: kolon hattının 1,2 m dışından Dikdörtgen çizerek konsollu döşeme yap",
    "Zemin kat: yalnızca giriş ve servis için geri çekilmiş iç duvar (15 cm), geri kalan açık",
    "Kat ekle: yaşam katında dış duvarı (25 cm) kolonların 1 m dışına, akslardan bağımsız çiz",
    "Kütüphane > pencere: 110 cm yükseklik, 90 cm denizlik ile köşeden köşeye bant pencere; Plan görünümünde hiçbir kolonun pencereye denk gelmediğini kontrol et",
    "Merdiven (düz veya U): planın ortasında hareket aksı olarak",
    "Çatı: düz, parapet 110 cm; Eğri + Çek-it ile çatı bahçesinde serbest formlu perde duvar",
    "Taşıyıcı > temel: tekil temel; Kesit ve Pafta ile kesit, cepheler ve gölgeli maket"
   ],
   "checks": [
    "Kolon pencere veya kapının içinden geçiyor mu",
    "Zemin kat gerçekten açık mı, kütle pilotis üzerinde mi",
    "Duvarlar taşıyıcı gibi kolon hattına bağlanmış mı, yoksa serbest mi",
    "Bant pencere kesintisiz mi, denizlik her yerde aynı mı",
    "Çatıya merdivenle çıkılıyor mu, parapet var mı",
    "Ana ölçüler Modulor dizisine yakın mı"
   ],
   "avoid": [
    "Kolonu dış duvarın içine gömüp bant pencereyi bölmek",
    "Pilotis yerine zemin katı tamamen kapatmak",
    "Her kattaki duvarı alt kat duvarının üstüne oturtmak (yığma mantığı)",
    "Beş noktayı bozan eğimli çatı",
    "Rampayı hareket kurgusu olmadan süs olarak koymak"
   ]
  },
  "en": {
   "name": "Le Corbusier's approach",
   "summary": "The reinforced concrete Dom-ino frame separates structure from walls, which frees both plan and facade. With the five points and Modulor proportions, the building is composed as an architectural promenade you understand by walking through it.",
   "principles": [
    "Columns and slabs carry the load, walls carry nothing",
    "Pilotis: the ground floor is open, the volume lifts off the ground",
    "Free plan: partitions are independent of the column grid",
    "Free facade: a thin skin passing in front of the columns",
    "Ribbon window: a horizontal strip running corner to corner",
    "Roof garden: the ground taken by the building is won back on the roof",
    "Architectural promenade: movement staged by ramps and stairs"
   ],
   "plan": [
    "Set up the grid first (e.g. 4.75 x 4.75 m), then place walls later and independently of it",
    "Pull columns 1-1.5 m inside the facade line; the facade sits at the tip of the cantilevered slab",
    "Partitions may be angled or curved and need not touch a column",
    "Put the ramp or stair in the middle of the plan as the axis of movement",
    "Ground floor holds only entrance, services and the car turn; living is upstairs",
    "Floor plans may differ between storeys, the column grid stays the same"
   ],
   "structure": [
    "RC frame: columns 25x25 - 30x30 cm square or Ø25-30 cm round",
    "Grid spacing 4-5 m, equal in both directions",
    "Flat slab without beams or with hidden beams, 20-25 cm",
    "Slab cantilevers 1-1.5 m beyond the column line",
    "Foundations: pad footings under the columns"
   ],
   "massing": [
    "Pure prism: a square or rectangular box",
    "The box stands on pilotis, the ground floor volume is set back",
    "Free curved forms on the roof: stair tower, wind screen",
    "At least one double-height void inside"
   ],
   "facade": [
    "Ribbon window: 100-120 cm high, sill 90-100 cm, corner to corner",
    "No column passes through a window: columns sit 1 m behind the facade, behind the glass",
    "Solid and void dimensions chosen from the Modulor series",
    "Later work: deep concrete sun-breaker (brise-soleil) grid"
   ],
   "materials": [
    "Rendered, white-painted reinforced concrete (early work)",
    "Exposed concrete with board marks (late work)",
    "Thin steel window frames",
    "Primary colours on interior walls: red, blue, yellow"
   ],
   "roof": [
    "Flat, usable roof terrace and garden; parapet 100-110 cm",
    "Free-form screen walls and the stair exit on the roof",
    "Rainwater drains inside the building, no eaves or gutters"
   ],
   "numbers": [
    "Modulor man: 183 cm, arm raised 226 cm",
    "Modulor red series: 27, 43, 70, 113, 183 cm",
    "Grid spacing: 4.75 m",
    "Slab cantilever: 1-1.5 m",
    "Ribbon window: 110 cm high, 90 cm sill",
    "Clear storey height: 2.26 m (Modulor) - gross 3 m"
   ],
   "in_tool": [
    "Axis: 4 x 4 grid at 4.75 m (1-4 / A-D)",
    "Column: 30x30 cm columns at the grid intersections",
    "Structure > beams between columns, then slab on beams",
    "Slab: draw a Rectangle 1.2 m outside the column line for a cantilevered slab",
    "Ground floor: only set-back inner walls (15 cm) for entrance and services, the rest stays open",
    "Add storey: on the living floor draw the outer wall (25 cm) 1 m outside the columns, independent of the grid",
    "Library > window: corner-to-corner ribbon window, 110 cm high, 90 cm sill; check in Plan view that no column falls in a window",
    "Stairs (straight or U): in the middle of the plan as the axis of movement",
    "Roof: flat, parapet 110 cm; Curve + Push-pull for a free-form screen wall in the roof garden",
    "Structure > foundations: pad footings; Section and Sheet for section, elevations and shadow maquette"
   ],
   "checks": [
    "Does a column pass through a window or door",
    "Is the ground floor really open, does the volume stand on pilotis",
    "Are walls tied to the column line like bearing walls, or truly free",
    "Is the ribbon window continuous, is the sill the same everywhere",
    "Can you reach the roof by stair, is there a parapet",
    "Are the main dimensions close to the Modulor series"
   ],
   "avoid": [
    "Burying columns in the outer wall so they cut the ribbon window",
    "Closing the whole ground floor instead of using pilotis",
    "Stacking every wall on the wall below (load-bearing masonry logic)",
    "A pitched roof that breaks the five points",
    "Adding a ramp as decoration without a movement idea"
   ]
  }
 },
 {
  "id": "modernism",
  "period": "1920s-1970s",
  "examples": [
   "Barcelona Pavilion",
   "Farnsworth House",
   "Seagram Building",
   "Crown Hall",
   "Neue Nationalgalerie"
  ],
  "tr": {
   "name": "Modernizm (Uluslararası Üslup)",
   "summary": "Düzenli bir çelik veya betonarme aks ızgarası üzerinde bölünmemiş, evrensel bir mekan kurulur. Az ama kusursuz eleman: düz çatı, cam cephe, tekrar eden modül ve ölçüye sadakat.",
   "principles": [
    "Az çoktur: her eleman gerekli olmalı",
    "Evrensel mekan: tek, esnek, açık hacim",
    "Düzenli aks ızgarası her kararı yönetir",
    "Taşıyıcı görünür, sade ve tekrar eder",
    "Cephe modüle bağlı cam ve çelik ızgara",
    "Islak hacim ve dolaşım tek çekirdekte toplanır",
    "Oran ve simetri var, süsleme yok"
   ],
   "plan": [
    "Önce modülü seç: 1,5 m cephe modülü, 7,5-9 m aks",
    "Tüm duvar, kapı ve pencere modül çizgisine otursun",
    "Islak hacim, merdiven ve asansör planın ortasında tek çekirdek",
    "Kalan alan açık; bölme gerekiyorsa serbest duran panel duvar",
    "Duvarlar birbirine değmeden kayarak mekan akışı kurar (Barcelona Pavyonu tipi)"
   ],
   "structure": [
    "Çelik çerçeve, aks 7,5-9 m; ofis kulesinde 9 x 9 m",
    "Kolon: çelik HEB 200-300 veya betonarme 40x40 cm",
    "Kompozit döşeme 15-20 cm, kiriş yüksekliği açıklık/20",
    "Kolonlar cephenin arkasında veya cephe kaydı ile aynı hizada"
   ],
   "massing": [
    "Tek dikdörtgen prizma, keskin köşe",
    "Podyum üzerinde duran veya yerden kalkmış platform",
    "Çok katlıda aynı kat tekrar eder, üst bitiş düz",
    "Zemin kat girişte geri çekilir, saçak altı oluşur"
   ],
   "facade": [
    "Döşemeden tavana cam veya giydirme cephe, modül 1,5 m",
    "Kayıt (dikme) aralığı her yerde aynı",
    "Kolon ile kayıt hizalı: kolon cam paneli ortadan bölmez",
    "Opak panel yalnızca döşeme bandında ve servis bölgesinde",
    "Denizlik 0-10 cm; cam döşemeden tavana"
   ],
   "materials": [
    "Çelik, siyah veya bronz boyalı",
    "Renksiz cam, büyük paneller",
    "Doğal taş: traverten, mermer, oniks",
    "Ahşap kaplama yalnızca çekirdek ve panel duvarlarda"
   ],
   "roof": [
    "Düz çatı, ince ve tek çizgi halinde saçak",
    "Konsol çatı plağı ile 1-2 m derin saçak",
    "Parapet gizli, çatı makineleri cepheden geri çekilmiş"
   ],
   "numbers": [
    "Cephe modülü: 1,5 m",
    "Aks: 7,5-9 m",
    "Kat yüksekliği: ofis 3,6-4 m, konut 3 m",
    "Kolon: HEB 240 veya 40x40 cm",
    "Döşeme: 20 cm",
    "Saçak: 1-2 m"
   ],
   "in_tool": [
    "Aks: 7,5 m aralıklı ızgara (ör. 5 x 3 aks)",
    "Kolon: aks kesişimlerine ince kolon (25x25 cm, çelik izlenimi)",
    "Taşıyıcı > kolonlar arası kiriş, sonra kirişlere döşeme",
    "Duvar (bölme 10 cm): servis çekirdeğini planın ortasında tek blok olarak çiz",
    "Duvar (dış 25 cm): cephe hattı; Kütüphane > pencere ile 1,5 m modülde döşemeden tavana pencereler, kolonları pencere aralarına hizala",
    "Mekan: açık alanı tek mekan olarak tanımla, net alanı oku",
    "Döşeme: Dikdörtgen + Çek-it ile çatı plağını duvarın 1,5 m dışına taşır, Çatı: düz, ince parapet",
    "Katı üste kopyala: çok katlıysa aynı katı tekrarla",
    "Taşıyıcı > temel: tekil temel; Plan görünümünde tüm elemanların modüle oturduğunu kontrol et, Pafta ile plan ve cepheler"
   ],
   "checks": [
    "Her eleman modül ızgarasına oturuyor mu",
    "Kolon ile cam kayıtları hizalı mı, kolon bir camı bölüyor mu",
    "Servisler tek çekirdekte mi",
    "Açık plan gerçekten açık mı, gereksiz duvar var mı",
    "Cephe tekrarı düzgün mü, köşe çözümü temiz mi"
   ],
   "avoid": [
    "Modülden kaçan rastgele pencere genişlikleri",
    "Kolonu cam panelin ortasına koymak",
    "Islak hacimleri plana dağıtmak",
    "Süs, korniş, kemer eklemek",
    "Saçak ve parapeti kalın ve hantal yapmak"
   ]
  },
  "en": {
   "name": "Modernism (International Style)",
   "summary": "An undivided, universal space is built on a regular steel or concrete grid. Few elements, made perfectly: flat roof, glass facade, a repeated module and strict loyalty to dimension.",
   "principles": [
    "Less is more: every element must be necessary",
    "Universal space: one flexible, open volume",
    "A regular grid governs every decision",
    "Structure is visible, plain and repeated",
    "Facade is a glass and steel grid tied to the module",
    "Wet rooms and circulation are gathered in one core",
    "Proportion and symmetry, no ornament"
   ],
   "plan": [
    "Choose the module first: 1.5 m facade module, 7.5-9 m grid",
    "Every wall, door and window lands on a module line",
    "Wet rooms, stair and lift form one core in the middle of the plan",
    "The rest stays open; if a division is needed, use a free-standing panel wall",
    "Walls slide past each other without touching to make space flow (Barcelona Pavilion type)"
   ],
   "structure": [
    "Steel frame, grid 7.5-9 m; 9 x 9 m in office towers",
    "Column: steel HEB 200-300 or RC 40x40 cm",
    "Composite slab 15-20 cm, beam depth span/20",
    "Columns behind the facade or aligned with a facade mullion"
   ],
   "massing": [
    "A single rectangular prism with sharp corners",
    "Set on a podium or a platform lifted off the ground",
    "In tall buildings the same floor repeats, flat top",
    "Ground floor set back at the entrance to form a canopy"
   ],
   "facade": [
    "Floor-to-ceiling glass or curtain wall, 1.5 m module",
    "Mullion spacing the same everywhere",
    "Columns aligned with mullions: no column splits a glass panel",
    "Opaque panels only at slab edges and service zones",
    "Sill 0-10 cm; glass from floor to ceiling"
   ],
   "materials": [
    "Steel, painted black or bronze",
    "Clear glass in large panels",
    "Natural stone: travertine, marble, onyx",
    "Timber veneer only on the core and panel walls"
   ],
   "roof": [
    "Flat roof with a thin, single-line edge",
    "Cantilevered roof slab with 1-2 m deep eaves",
    "Hidden parapet, roof plant set back from the facade"
   ],
   "numbers": [
    "Facade module: 1.5 m",
    "Grid: 7.5-9 m",
    "Storey height: office 3.6-4 m, housing 3 m",
    "Column: HEB 240 or 40x40 cm",
    "Slab: 20 cm",
    "Eaves: 1-2 m"
   ],
   "in_tool": [
    "Axis: grid at 7.5 m (e.g. 5 x 3 lines)",
    "Column: slim columns (25x25 cm, reads as steel) at the intersections",
    "Structure > beams between columns, then slab on beams",
    "Wall (partition 10 cm): draw the service core as one block in the middle of the plan",
    "Wall (outer 25 cm): the facade line; Library > window for floor-to-ceiling windows on the 1.5 m module, columns aligned between windows",
    "Room: define the open area as one room and read its net area",
    "Slab: Rectangle + Push-pull to extend the roof slab 1.5 m past the wall; Roof: flat, thin parapet",
    "Copy storey up: repeat the same floor if multi-storey",
    "Structure > foundations: pad footings; check in Plan view that everything sits on the module, then Sheet for plan and elevations"
   ],
   "checks": [
    "Does every element sit on the module grid",
    "Are columns aligned with mullions, does any column split a pane",
    "Are services in a single core",
    "Is the open plan really open, are there unneeded walls",
    "Is the facade rhythm regular, is the corner detail clean"
   ],
   "avoid": [
    "Random window widths that ignore the module",
    "A column in the middle of a glass panel",
    "Scattering wet rooms across the plan",
    "Adding ornament, cornices or arches",
    "Thick, heavy eaves and parapets"
   ]
  }
 },
 {
  "id": "brutalism",
  "period": "1950s-1970s",
  "examples": [
   "Barbican Estate",
   "Habitat 67",
   "Boston City Hall",
   "Trellick Tower",
   "Yale Art and Architecture Building"
  ],
  "tr": {
   "name": "Brütalizm",
   "summary": "Malzeme, taşıyıcı ve tesisat saklanmadan olduğu gibi gösterilir. Kalın brüt beton, derin girintiler ve tekrar eden ağır modüller anıtsal ve dürüst bir etki kurar.",
   "principles": [
    "Malzemenin dürüstlüğü: kaplama yok, kalıp izi görünür",
    "Taşıyıcı ve tesisat ifade edilir, gizlenmez",
    "Ağır, heykelsi kütle",
    "Tekrar eden hücre ve modül",
    "Derin gölge veren girinti ve çıkıntı",
    "Kamusal yürüyüş yolları, köprüler, avlular"
   ],
   "plan": [
    "Tekrarlanan bir birim hücreyle başla (oda, konut, ofis), sonra çoğalt",
    "Dolaşımı (koridor, köprü, galeri) ayrı ve okunur bir eleman yap",
    "Merdiven, asansör ve tesisat şaftlarını kütleden ayrı kule olarak koy",
    "Avlu ve yükseltilmiş kamusal platformları plana dahil et",
    "Duvarlar kalın: 25-40 cm betonarme perde"
   ],
   "structure": [
    "Betonarme perde ve çerçeve, aks 6-7,2 m",
    "Kolon 50x50 - 60x60 cm, kiriş 30x70 cm, görünür",
    "Nervürlü veya kaset döşeme 30-40 cm, alttan görünür",
    "Konsol 2-4 m, yalnızca kalın kiriş veya perde üzerinde"
   ],
   "massing": [
    "Kalın, ağır bloklar; üst katlar alt katlardan geniş olabilir (ters basamak)",
    "Tekrar eden çıkma kutular",
    "Kuleler ve köprülerle birleşen kütleler",
    "Zemin ile yapı arasında podyum veya kalın pilotis"
   ],
   "facade": [
    "Derin pencere girintisi 40-60 cm, beton güneş kırıcı kanatlar",
    "Dar dikey pencere veya bant pencere, düzenli tekrar",
    "Döşeme ve kiriş uçları cephede görünür",
    "Dolu yüzey oranı yüksek: %50-70 dolu"
   ],
   "materials": [
    "Brüt beton, ahşap kalıp izi (tahta genişliği 10-15 cm)",
    "Çekiçlenmiş (pürüzlü) beton yüzey",
    "Tuğla ve ham çelik",
    "İç mekanda da beton, en az kaplama"
   ],
   "roof": [
    "Düz çatı, kalın parapet veya teras",
    "Tesisat odaları ve su depoları heykelsi çatı elemanı olarak"
   ],
   "numbers": [
    "Aks: 6-7,2 m",
    "Kolon: 50x50 - 60x60 cm",
    "Perde duvar: 25-40 cm",
    "Pencere girintisi: 40-60 cm",
    "Kalıp tahtası: 10-15 cm",
    "Kat yüksekliği: 3-3,3 m"
   ],
   "in_tool": [
    "Aks: 6 m ızgara",
    "Kolon: 50x50 cm kolonlar",
    "Taşıyıcı > kolonlar arası kiriş, sonra kirişlere döşeme",
    "Duvar (dış 25 cm): tekrar eden birim hücreyi çiz; Mahal ile hücreyi adlandır",
    "Katı üste kopyala: hücreyi katlarda tekrarla; seçili katlarda Dikdörtgen + Çek-it ile 2-3 m çıkma kutu ekle, altına kiriş koy",
    "Dikdörtgen + Çek-it: merdiven ve tesisat kulesini ayrı kütle olarak yükselt, içine Merdiven (U)",
    "Kütüphane > pencere: dar, tekrar eden pencereler; Dikdörtgen + Çek-it ile 50 cm derin beton güneş kırıcı kanatlar",
    "Çatı: düz, kalın parapet",
    "Taşıyıcı > temel: radye veya sürekli temel",
    "Pafta > gölgeli maket: girintilerin derin gölge verdiğini kontrol et"
   ],
   "checks": [
    "Taşıyıcı görünür ve mantıklı mı, konsollar kiriş veya perde üzerinde mi",
    "Tekrar düzenli mi, ritim okunuyor mu",
    "Dolaşım ve servis kuleleri ana kütleden ayrışıyor mu",
    "Girinti derinliği gölge verecek kadar mı",
    "Ağır kütle zemine nasıl değiyor: podyum, pilotis"
   ],
   "avoid": [
    "İnce duvar ve küçük kolonla 'kağıt' görünüm",
    "Konsolu taşıyıcısız havada bırakmak",
    "Beton yüzeyi renkli kaplamayla örtmek",
    "Tekrarı olmayan rastgele pencereler",
    "Küçük bir konutta anıtsallığı abartmak"
   ]
  },
  "en": {
   "name": "Brutalism",
   "summary": "Material, structure and services are shown as they are, not hidden. Thick exposed concrete, deep recesses and heavy repeated modules create a monumental, honest effect.",
   "principles": [
    "Honesty of material: no cladding, board marks stay visible",
    "Structure and services are expressed, not concealed",
    "Heavy, sculptural massing",
    "Repeated cells and modules",
    "Deep recesses and projections that cast shadow",
    "Public walkways, bridges and courtyards"
   ],
   "plan": [
    "Start with one repeated unit cell (room, flat, office), then multiply it",
    "Make circulation (corridor, bridge, gallery) a separate, readable element",
    "Place stairs, lifts and service shafts as towers separate from the main mass",
    "Include courtyards and raised public decks in the plan",
    "Walls are thick: 25-40 cm RC shear walls"
   ],
   "structure": [
    "RC shear walls and frame, grid 6-7.2 m",
    "Columns 50x50 - 60x60 cm, beams 30x70 cm, exposed",
    "Ribbed or waffle slab 30-40 cm, visible from below",
    "Cantilevers 2-4 m, only on deep beams or walls"
   ],
   "massing": [
    "Thick, heavy blocks; upper floors may be wider than lower ones (inverted steps)",
    "Repeated projecting boxes",
    "Volumes joined by towers and bridges",
    "A podium or heavy pilotis between ground and building"
   ],
   "facade": [
    "Deep window reveals 40-60 cm, concrete sun-breaker fins",
    "Narrow vertical windows or ribbon windows, regularly repeated",
    "Slab and beam ends visible on the facade",
    "High solid ratio: 50-70 % solid"
   ],
   "materials": [
    "Exposed concrete with timber board marks (board width 10-15 cm)",
    "Bush-hammered concrete surface",
    "Brick and raw steel",
    "Concrete inside too, minimal finishes"
   ],
   "roof": [
    "Flat roof with a thick parapet or terrace",
    "Plant rooms and water tanks as sculptural roof elements"
   ],
   "numbers": [
    "Grid: 6-7.2 m",
    "Column: 50x50 - 60x60 cm",
    "Shear wall: 25-40 cm",
    "Window reveal: 40-60 cm",
    "Formwork board: 10-15 cm",
    "Storey height: 3-3.3 m"
   ],
   "in_tool": [
    "Axis: 6 m grid",
    "Column: 50x50 cm columns",
    "Structure > beams between columns, then slab on beams",
    "Wall (outer 25 cm): draw the repeated unit cell; name it with Room",
    "Copy storey up: repeat the cell on each floor; on chosen floors add a 2-3 m projecting box with Rectangle + Push-pull and put a beam under it",
    "Rectangle + Push-pull: raise the stair and service tower as a separate mass, with Stairs (U) inside",
    "Library > window: narrow repeated windows; Rectangle + Push-pull for 50 cm deep concrete fins",
    "Roof: flat, thick parapet",
    "Structure > foundations: raft or strip footings",
    "Sheet > shadow maquette: check that the recesses cast deep shadows"
   ],
   "checks": [
    "Is the structure visible and logical, do cantilevers sit on beams or walls",
    "Is the repetition regular, does the rhythm read",
    "Do circulation and service towers stand apart from the main mass",
    "Are recesses deep enough to cast shadow",
    "How does the heavy mass meet the ground: podium, pilotis"
   ],
   "avoid": [
    "Thin walls and small columns that look like paper",
    "Leaving a cantilever with no visible support",
    "Covering the concrete with coloured cladding",
    "Random windows without repetition",
    "Overdoing monumentality on a small house"
   ]
  }
 },
 {
  "id": "high-tech",
  "period": "1970s-today",
  "examples": [
   "Centre Pompidou",
   "HSBC Building, Hong Kong",
   "Lloyd's Building",
   "30 St Mary Axe",
   "Reichstag Dome"
  ],
  "tr": {
   "name": "High-tech (yüksek teknoloji) mimarlığı",
   "summary": "Hafif, uzun açıklıklı çelik taşıyıcı ve fabrikada üretilen parçalarla kolonsuz, esnek kat alanları kurulur. Taşıyıcı, bağlantı ve tesisat açıkça gösterilir; atrium ve çift kabuk ile gün ışığı ve enerji performansı tasarımın parçasıdır.",
   "principles": [
    "Hafiflik: az malzemeyle uzun açıklık",
    "Prefabrikasyon ve kuru montaj, tekrar eden parça",
    "Esnek kat: kolonsuz alan, yükseltilmiş döşeme",
    "Taşıyıcı ve tesisat cephede veya dışarıda",
    "Servis çekirdekleri kenarda, merkez boş",
    "Atrium, gün ışığı ve doğal havalandırma",
    "Bağlantı detayı tasarımın kendisidir"
   ],
   "plan": [
    "Uzun açıklıkla ortada 15-30 m kolonsuz esnek alan bırak",
    "Servis çekirdeklerini plan kenarına veya köşelere koy",
    "Merkezde atrium: katlar boyunca ışık ve hava",
    "Planı 1,5 m veya 1,2 m planlama modülüne göre kur",
    "Tesisat yükseltilmiş döşeme ve asma tavanda, bölmeler sökülüp takılabilir"
   ],
   "structure": [
    "Çelik kafes kiriş veya portal çerçeve; kat açıklığı 15-30 m, hangar 40 m ve üzeri",
    "Kafes kiriş yüksekliği açıklık/12 - açıklık/15",
    "Kolon çelik boru Ø40-60 cm, çapraz (X veya diagrid) rüzgar bağlantısı",
    "Kompozit döşeme 15 cm + yükseltilmiş döşeme 15-30 cm",
    "Dış taşıyıcıda yangın ve korozyon koruması"
   ],
   "massing": [
    "Hafif, saydam ana kütle",
    "Servis kuleleri ayrı, metal veya renkli",
    "Rüzgar ve enerji için yuvarlak veya aerodinamik form",
    "Uzun açıklıklı tek büyük hacim"
   ],
   "facade": [
    "Çift kabuk cephe, kabuklar arası 0,6-1 m",
    "Cam modül 1,5 m genişlik, kat boyu yükseklik",
    "Dışta hareketli güneş kırıcı lameller",
    "Örümcek bağlantılı veya strüktürel silikonlu cam",
    "Denizlik yok, tam boy cam; kolonlar cam modülünün derzine hizalı"
   ],
   "materials": [
    "Çelik, boyalı veya galvaniz",
    "Cam: low-e, çift, lamine",
    "Alüminyum panel ve lamel",
    "PTFE veya ETFE membran",
    "Paslanmaz çelik bağlantı parçaları"
   ],
   "roof": [
    "Hafif metal kabuk veya cam çatı, atrium üstünde gün ışığı",
    "Çatıda güneş paneli ve yağmur suyu toplama",
    "Kafes kirişle kolonsuz çatı açıklığı"
   ],
   "numbers": [
    "Planlama modülü: 1,5 m",
    "Kolonsuz açıklık: 15-30 m",
    "Kafes kiriş yüksekliği: açıklık/12",
    "Kat yüksekliği: 4-4,2 m (yükseltilmiş döşeme + asma tavan)",
    "Çift kabuk boşluğu: 0,6-1 m",
    "Atrium: en az 8 x 8 m"
   ],
   "in_tool": [
    "Aks: uzun yönde 7,5 m (1,5 m modülün katı), kısa yönde 18 m kolonsuz açıklık (A-B 18 m)",
    "Kolon: yalnızca cephe akslarında, Ø50 cm",
    "Taşıyıcı > kolonlar arası kiriş: 18 m açıklıkta kiriş yüksekliğini 1,2-1,5 m al (kafes kiriş izlenimi)",
    "Taşıyıcı > kirişlere döşeme",
    "Dikdörtgen + Çek-it: servis kulelerini plan kenarına ayrı kütle olarak koy, içine Merdiven (U)",
    "Dikdörtgen + Çek-it ile 8 x 8 m atrium kutusu, Çıkar ile döşemeden boşalt",
    "Katı üste kopyala: tekrar eden katlar",
    "Duvar (dış 25 cm) + Kütüphane > pencere: 1,5 m modülde tam boy cam; Ofset ile 0,8 m dışarıda ikinci kabuk çizgisi",
    "Çatı: düz veya Eğri + Süpür ile eğrisel metal kabuk",
    "Kesit: atrium ve çift kabuğu kesitte göster, Pafta ile maket"
   ],
   "checks": [
    "Kat alanı gerçekten kolonsuz mu",
    "Kiriş yüksekliği açıklığa uygun mu (açıklık/12-15)",
    "Servis çekirdekleri kenarda mı, yoksa merkezi bölüyor mu",
    "Atrium ışığı alt katlara ulaşıyor mu (kesitte)",
    "Cephe modülü ile kolon aksı hizalı mı"
   ],
   "avoid": [
    "Uzun açıklığı ince kirişle geçmek",
    "Teknolojiyi yalnızca süs olarak eklemek",
    "Çekirdeği plan ortasına koyup esnekliği öldürmek",
    "Tesisata yer kalmayan düşük kat yüksekliği",
    "Güneş kontrolü olmayan tam cam cephe"
   ]
  },
  "en": {
   "name": "High-tech architecture",
   "summary": "Light, long-span steel structure and factory-made parts create column-free, flexible floors. Structure, joints and services are shown openly; atria and double skins make daylight and energy performance part of the design.",
   "principles": [
    "Lightness: long spans with little material",
    "Prefabrication and dry assembly, repeated parts",
    "Flexible floor: column-free space, raised access floor",
    "Structure and services on the facade or outside",
    "Service cores at the edges, the centre stays free",
    "Atrium, daylight and natural ventilation",
    "The joint detail is the design itself"
   ],
   "plan": [
    "Use a long span to leave 15-30 m of column-free flexible space in the middle",
    "Put service cores on the plan edges or corners",
    "Atrium in the centre: light and air through all floors",
    "Lay out the plan on a 1.5 m or 1.2 m planning module",
    "Services in raised floor and ceiling void, partitions demountable"
   ],
   "structure": [
    "Steel trusses or portal frames; floor spans 15-30 m, hangars 40 m and more",
    "Truss depth span/12 - span/15",
    "Columns steel tubes Ø40-60 cm, cross bracing (X or diagrid) for wind",
    "Composite slab 15 cm + raised floor 15-30 cm",
    "Fire and corrosion protection for external structure"
   ],
   "massing": [
    "Light, transparent main volume",
    "Separate service towers, metal or coloured",
    "Round or aerodynamic form for wind and energy",
    "One large long-span volume"
   ],
   "facade": [
    "Double-skin facade, 0.6-1 m cavity",
    "Glass module 1.5 m wide, full storey high",
    "Movable external sun-shading louvres",
    "Spider-fixed or structural silicone glazing",
    "No sill, full-height glass; columns aligned with the glass module joints"
   ],
   "materials": [
    "Steel, painted or galvanised",
    "Glass: low-e, double, laminated",
    "Aluminium panels and louvres",
    "PTFE or ETFE membranes",
    "Stainless steel fittings"
   ],
   "roof": [
    "Light metal shell or glass roof, daylight over the atrium",
    "Solar panels and rainwater collection on the roof",
    "Column-free roof span with trusses"
   ],
   "numbers": [
    "Planning module: 1.5 m",
    "Column-free span: 15-30 m",
    "Truss depth: span/12",
    "Storey height: 4-4.2 m (raised floor + ceiling void)",
    "Double-skin cavity: 0.6-1 m",
    "Atrium: at least 8 x 8 m"
   ],
   "in_tool": [
    "Axis: 7.5 m in the long direction (a multiple of 1.5 m), an 18 m column-free span in the short direction (A-B 18 m)",
    "Column: only on the facade lines, Ø50 cm",
    "Structure > beams between columns: for the 18 m span set beam depth to 1.2-1.5 m (reads as a truss)",
    "Structure > slab on beams",
    "Rectangle + Push-pull: service towers as separate masses on the plan edge, with Stairs (U) inside",
    "Rectangle + Push-pull for an 8 x 8 m atrium box, then Difference to cut it from the slabs",
    "Copy storey up: repeated floors",
    "Wall (outer 25 cm) + Library > window: full-height glass on the 1.5 m module; Offset 0.8 m outward for the second skin line",
    "Roof: flat, or a curved metal shell with Curve + Sweep",
    "Section: show the atrium and double skin in section, then Sheet for the maquette"
   ],
   "checks": [
    "Is the floor really column-free",
    "Is beam depth right for the span (span/12-15)",
    "Are service cores at the edge, or do they split the centre",
    "Does atrium light reach the lower floors (in section)",
    "Are the facade module and column lines aligned"
   ],
   "avoid": [
    "Spanning a long distance with a thin beam",
    "Adding technology only as decoration",
    "Killing flexibility with a core in the middle of the plan",
    "A storey height too low for services",
    "A fully glazed facade with no solar control"
   ]
  }
 },
 {
  "id": "minimalism",
  "period": "1980s-today",
  "examples": [
   "Church of the Light",
   "Therme Vals",
   "Koshino House",
   "Bruder Klaus Field Chapel"
  ],
  "tr": {
   "name": "Minimalizm",
   "summary": "Mimari en az elemana indirgenir: bir iki malzeme, sade geometri ve ışık. Etki, kusursuz detay, gizlenmiş donatılar ve dikkatle ayarlanmış açıklıklarla elde edilir.",
   "principles": [
    "İndirgeme: çıkarılabilen her şey çıkarılır",
    "Az malzeme: en fazla 2-3",
    "Işık ana malzemedir",
    "Gizli detay: görünmeyen doğrama, gömme dolap, gizli aydınlatma",
    "Saf geometri: kare, dikdörtgen, tek bir eğri",
    "Boşluk ve sessizlik tasarımın parçası",
    "Derz ve ölçü düzeni her yüzeyde aynı"
   ],
   "plan": [
    "Az sayıda, net tanımlı mekan; koridor yerine birbirine açılan odalar",
    "Servis ve depolamayı 60 cm derin bir hizmet duvarında topla",
    "Tüm ölçüleri bir derz modülüne bağla (60 veya 90 cm)",
    "Kapı ve pencere üst kotları aynı, tavana kadar",
    "Avlu veya bahçeyle kontrollü, çerçevelenmiş manzara"
   ],
   "structure": [
    "Taşıyıcı perde duvar; kolon duvar içinde gizli, açık alanda kolon yok",
    "Betonarme perde 25-30 cm",
    "Düz döşeme, kiriş görünmez (gizli kiriş veya 25 cm kalın plak)",
    "Aks 5-6 m, açıklıklar perdeler arasında"
   ],
   "massing": [
    "Tek saf kütle veya birkaç kutunun yalın birleşimi",
    "Kenar, saçak ve parapet neredeyse görünmez",
    "Kütle zemine doğrudan oturur, kot farkı az",
    "Dışa kapalı, içe açılan avlu"
   ],
   "facade": [
    "Az ve büyük açıklık: ya tam duvar ya döşemeden tavana cam",
    "Doğrama gizli, çerçeve görünmez",
    "Işık yarığı: 5-10 cm genişlikte dar boşluk",
    "Denizlik ya 0 cm (kapı pencere) ya 180 cm üstü (yüksek ışık bandı)",
    "Açıklık kolon veya perdeyle çakışmaz, perdenin tam ortasına denk gelmez"
   ],
   "materials": [
    "Tek ana malzeme: brüt beton, beyaz sıva veya taş",
    "Zeminde açık meşe veya kireçtaşı",
    "Gizli çerçeveli cam",
    "Düzenli derz: 60 x 90 cm beton kalıp izi gibi"
   ],
   "roof": [
    "Düz çatı, parapet gizli, su tahliyesi görünmez",
    "Duvar ve çatı aynı yüzeyde birleşir, saçak yok",
    "Işık için çatıda tek yarık veya tepe penceresi"
   ],
   "numbers": [
    "Malzeme sayısı: en fazla 3",
    "Işık yarığı: 5-10 cm",
    "Perde duvar: 25-30 cm",
    "Hizmet duvarı derinliği: 60 cm",
    "Kapı yüksekliği: tavana kadar, 2,7-3 m",
    "Derz modülü: 60 veya 90 cm"
   ],
   "in_tool": [
    "Aks: 6 m ızgara, ölçüleri 60 cm derz modülünün katı seç",
    "Duvar (dış 25 cm): saf dikdörtgen kütleyi Dikdörtgen ile çiz",
    "Duvar (iç 15 cm): az sayıda oda; Mahal ile isim ve net alan",
    "Taşıyıcı > yapı öner: kolonları duvarların içinde tut, açık alanda kolon bırakma",
    "Kütüphane > pencere: tek büyük cam cephe ve bir ışık yarığı (10 cm genişlik, tam yükseklik); kolonla çakışmadığını Plan görünümünde kontrol et",
    "Çatı: düz, parapet en az; Dikdörtgen + Çek-it ile ince bir kutu yapıp Çıkar ile çatıda tepe yarığı aç",
    "Kütüphane > mobilya: yalnızca gerekli parçalar",
    "Taşıyıcı > temel: sürekli temel",
    "Pafta > gölgeli maket: ışığı ve gölgeyi farklı saatlerde incele; Kesit ile yarıktan düşen ışığı kontrol et"
   ],
   "checks": [
    "Malzeme sayısı 3'ü geçiyor mu",
    "Her açıklığın bir ışık veya manzara gerekçesi var mı",
    "Kolon veya kiriş açıkta kalıyor mu",
    "Ölçüler derz modülüne oturuyor mu",
    "Mobilya ve detaylar mekanı kalabalıklaştırıyor mu"
   ],
   "avoid": [
    "Boşluğu eksik tasarım sanıp süs eklemek",
    "Çok sayıda küçük pencere",
    "Kolonu pencerenin ortasına denk getirmek",
    "Görünür saçak, oluk, kalın doğrama",
    "Beyaz kutuyu ışık kurgusu olmadan bırakmak"
   ]
  },
  "en": {
   "name": "Minimalism",
   "summary": "Architecture is reduced to the fewest elements: one or two materials, plain geometry and light. The effect comes from precise detailing, hidden fixtures and carefully tuned openings.",
   "principles": [
    "Reduction: remove everything that can be removed",
    "Few materials: 2-3 at most",
    "Light is the main material",
    "Hidden detail: invisible frames, built-in storage, concealed lighting",
    "Pure geometry: square, rectangle, a single curve",
    "Emptiness and silence are part of the design",
    "One joint and dimension order on every surface"
   ],
   "plan": [
    "Few, clearly defined rooms; rooms opening into each other instead of corridors",
    "Gather services and storage in a 60 cm deep service wall",
    "Tie every dimension to a joint module (60 or 90 cm)",
    "Door and window heads at the same level, up to the ceiling",
    "A courtyard or garden for a controlled, framed view"
   ],
   "structure": [
    "Load-bearing shear walls; columns hidden inside walls, none in open space",
    "RC shear walls 25-30 cm",
    "Flat slab, no visible beams (hidden beams or a 25 cm thick plate)",
    "Grid 5-6 m, spans between walls"
   ],
   "massing": [
    "One pure volume or a plain composition of a few boxes",
    "Edges, eaves and parapets almost invisible",
    "The volume sits directly on the ground, small level changes",
    "Closed to the outside, open to an inner courtyard"
   ],
   "facade": [
    "Few, large openings: either solid wall or floor-to-ceiling glass",
    "Hidden frames, no visible profile",
    "Light slot: a narrow gap 5-10 cm wide",
    "Sill either 0 cm (door-window) or above 180 cm (high light band)",
    "Openings never clash with a column or wall, nor land on its centre"
   ],
   "materials": [
    "One main material: exposed concrete, white render or stone",
    "Light oak or limestone floors",
    "Glass with hidden frames",
    "Regular joints: 60 x 90 cm, like concrete formwork marks"
   ],
   "roof": [
    "Flat roof, hidden parapet, invisible drainage",
    "Wall and roof meet in one plane, no eaves",
    "A single roof slot or skylight for light"
   ],
   "numbers": [
    "Number of materials: 3 at most",
    "Light slot: 5-10 cm",
    "Shear wall: 25-30 cm",
    "Service wall depth: 60 cm",
    "Door height: up to the ceiling, 2.7-3 m",
    "Joint module: 60 or 90 cm"
   ],
   "in_tool": [
    "Axis: 6 m grid, choose dimensions as multiples of the 60 cm joint module",
    "Wall (outer 25 cm): draw the pure rectangular volume with Rectangle",
    "Wall (inner 15 cm): few rooms; name them and read net area with Room",
    "Structure > suggest a structure: keep columns inside the walls, none in open space",
    "Library > window: one large glass wall and one light slot (10 cm wide, full height); check in Plan view that it does not clash with a column",
    "Roof: flat, minimal parapet; make a thin box with Rectangle + Push-pull and cut a roof slot with Difference",
    "Library > furniture: only the necessary pieces",
    "Structure > foundations: strip footings",
    "Sheet > shadow maquette: study light and shadow at different hours; use Section to check the light falling from the slot"
   ],
   "checks": [
    "Are more than 3 materials used",
    "Does every opening have a reason in light or view",
    "Is any column or beam left exposed",
    "Do dimensions sit on the joint module",
    "Do furniture and details clutter the space"
   ],
   "avoid": [
    "Reading emptiness as unfinished design and adding ornament",
    "Many small windows",
    "A column landing in the middle of a window",
    "Visible eaves, gutters, thick frames",
    "Leaving a white box without a light concept"
   ]
  }
 },
 {
  "id": "gehry",
  "period": "1978-present",
  "examples": [
   "Guggenheim Museum Bilbao",
   "Walt Disney Concert Hall",
   "Dancing House",
   "Fondation Louis Vuitton",
   "Gehry Residence"
  ],
  "tr": {
   "name": "Frank Gehry yaklaşımı",
   "summary": "Heykelsi, parçalı ve kavisli metal kaplı hacimlerin kolajı. Tasarım el maketiyle başlar, sonra sayısallaştırılır. İçeride düzenli bir kutu (işlevler ve taşıyıcı), dışta serbest bir kabuk vardır.",
   "principles": [
    "Önce el maketi: kağıt, karton ve kumaşla hızlı denemeler, sonra sayısallaştırma",
    "Hacim kolajı: her ana işlev ayrı bir kütle, kütleler çarpışır ve üst üste biner",
    "Rasyonel kutu + serbest kabuk: düzenli plan, özgür dış yüzey",
    "Kavisler üretilebilir kalır: panel boyu ve eğrilik sınırlı",
    "Işık ve yansıma: parlak metal yüzey günün saatine göre değişir",
    "Kentsel jest: bina meydana, nehre ya da yola tepki verir"
   ],
   "plan": [
    "Planı iki katman olarak çiz: iç kutu (düz duvarlar, aks) ve dış kabuk izi",
    "İşlevleri 8x8 ya da 9x9 m aks ızgarasına yerleştir; ana salon ayrı bir kütle olsun",
    "Kabuk ile kutu arasında 1-4 m boşluk bırak: atrium, galeri, merdiven",
    "Giriş ve atrium merkezde; kütleler çevresine çiçek gibi açılır",
    "Kabuk izini Eğri ile çiz, iç duvarları Duvar ile düz tut"
   ],
   "structure": [
    "İç kutu: betonarme kolon-kiriş, aks 8-9 m, kolon 50x50 cm",
    "Kabuk: çelik ikincil iskelet, eleman aralığı 1-3 m, kutunun kirişlerine bağlanır",
    "Kaplama: yaklaşık 0,4-0,5 mm titanyum ya da 1-3 mm paslanmaz çelik, panel genişliği 60-100 cm",
    "Büyük salon açıklığı 30-40 m: çelik makas ya da uzay kafes; çatı makaslara oturur, duvara değil"
   ],
   "massing": [
    "3-7 ana kütle, her biri farklı yükseklik ve eğrilikte",
    "Bir kütle düşey vurgu olur (kule, yelken) ve girişi işaret eder",
    "Kütlelerin çarpıştığı yerler cam ile çözülür",
    "Kütle yüksekliği 10-50 m; düz kireç taşı kutular kavisli kütlelerle kontrast kurar"
   ],
   "facade": [
    "Opak metal kabuk ile büyük cam kesitler yan yana",
    "Panel derzleri eğrinin yönünü izler",
    "Kabukta pencereler serbest kesikler, iç kutuda düzenli bantlar",
    "Sağır yüzey ışığı yansıtır, cam yüzey içi gösterir"
   ],
   "materials": [
    "Titanyum, paslanmaz çelik ve alüminyum panel",
    "Kireç taşı ya da sıva kaplı düz kutular",
    "Erken dönemde ucuz malzeme: oluklu sac, tel örgü, kontrplak",
    "İç mekanda ahşap: salon kaplaması ve akustik paneller"
   ],
   "roof": [
    "Çatı ayrı bir eleman değil: yüzey cepheden çatıya kesintisiz akar",
    "İç kutuda parapetli düz çatı (parapet 90-110 cm) teknik hacimleri saklar",
    "Kütleler arasında cam çatılı atrium ve ışık yarıkları"
   ],
   "numbers": [
    "Aks: 8-9 m",
    "Kabuk-kutu boşluğu: 1-4 m",
    "Panel genişliği: 60-100 cm",
    "Kütle sayısı: 3-7",
    "Salon açıklığı: 30-40 m",
    "Maket ölçeği: 1/500 kütle, 1/200 detay"
   ],
   "in_tool": [
    "Aks ile 8 m aralıklı 1-2-3-4 / A-B-C ızgarasını kur",
    "Duvar (dış 25 cm) ile iç kutuyu çiz; Kolon'u aks kesişimlerine, duvar içine yerleştir",
    "Taşıyıcı menüsünden kirişleri ve kiriş üstü döşemeyi ekle; Kat ekle ile 2-3 kat çıkar",
    "Eğri ile kutunun 1-4 m dışında her kütle için ayrı kabuk izi çiz",
    "Çek-it ya da Süpür ile kabuk kütlelerini 12-40 m yüksekliğe kaldır",
    "Döndür ile bazı kütleleri 5-15 derece eğ, Ölçekle ile üst kısmı daralt",
    "Kabart ve Ayrıntı ekle ile yüzeye yumuşak şişkinlikler ver",
    "Çıkar ile kabukta cam kesikleri aç; Kütüphane'den pencere ve kapı ekle",
    "Kesit ile kabuk-kutu boşluğunu ve kolonların açıklıklara denk gelmediğini kontrol et",
    "Pafta ile gölgeli maket görünümünü al, ışığın kavislerde nasıl kaydığını incele"
   ],
   "checks": [
    "İç plan düzenli ve kullanılabilir mi, yoksa kabuk planı da bozmuş mu",
    "Kabuk ile kutu arasındaki boşluk tanımlı bir mekan mı (atrium, galeri)",
    "Kolonlar pencere ve kapı açıklıklarından geçmiyor mu",
    "Ölçek okunuyor mu: kapı, merdiven ve insan figürüyle karşılaştır",
    "Bina bağlama (giriş, meydan, su) tepki veriyor mu"
   ],
   "avoid": [
    "Planı da serbest çizip eğri kenarlı, kullanılamaz odalar üretmek",
    "Kabuğu taşıyıcısız bırakmak; kabuk iç kutunun kirişlerine bağlanmalı",
    "Tek bir büyük kütleye indirgemek; kolaj en az 3 kütle ister",
    "Her yüzeyi eğip ölçeği kaybetmek; düz kutularla kontrast kur"
   ]
  },
  "en": {
   "name": "Frank Gehry's approach",
   "summary": "A collage of sculptural, fragmented, curved metal-clad volumes. Design starts with hand-made models that are later digitised. Inside sits a rational box (functions and structure), outside a free skin.",
   "principles": [
    "Hand model first: quick trials in paper, card and cloth, then digitise",
    "Collage of volumes: each main function is its own mass; masses collide and overlap",
    "Rational box + free skin: an orderly plan, a free outer surface",
    "Curves stay buildable: panel size and curvature are limited",
    "Light and reflection: shiny metal changes with the time of day",
    "Urban gesture: the building responds to a square, river or road"
   ],
   "plan": [
    "Draw the plan in two layers: the inner box (straight walls, grid) and the outline of the skin",
    "Place functions on an 8x8 or 9x9 m grid; make the main hall a separate mass",
    "Leave a 1-4 m gap between skin and box: atrium, gallery, stairs",
    "Entrance and atrium at the centre; masses open around it like petals",
    "Draw the skin outline with Curve, keep inner walls straight with Wall"
   ],
   "structure": [
    "Inner box: reinforced concrete columns and beams, 8-9 m grid, 50x50 cm columns",
    "Skin: secondary steel frame at 1-3 m spacing, tied back to the beams of the box",
    "Cladding: about 0.4-0.5 mm titanium or 1-3 mm stainless steel, panels 60-100 cm wide",
    "Large halls span 30-40 m with steel trusses or space frames; the roof rests on the trusses, not on walls"
   ],
   "massing": [
    "3-7 main masses, each with its own height and curvature",
    "One mass is a vertical accent (tower, sail) that marks the entrance",
    "Where masses collide, the joint is glazed",
    "Mass heights 10-50 m; plain stone-clad boxes contrast with the curved masses"
   ],
   "facade": [
    "Opaque metal skin next to large glazed cuts",
    "Panel joints follow the direction of the curve",
    "Windows are free cuts in the skin, regular bands in the inner box",
    "Blank surfaces reflect light, glass shows the interior"
   ],
   "materials": [
    "Titanium, stainless steel and aluminium panels",
    "Flat boxes in limestone or render",
    "Early work: cheap materials such as corrugated sheet, chain-link, plywood",
    "Timber inside: hall linings and acoustic panels"
   ],
   "roof": [
    "The roof is not a separate element: the surface flows from wall to roof",
    "Flat roof with parapet (90-110 cm) on the inner box hides plant",
    "Glass-roofed atrium and light slots between masses"
   ],
   "numbers": [
    "Grid: 8-9 m",
    "Skin-to-box gap: 1-4 m",
    "Panel width: 60-100 cm",
    "Number of masses: 3-7",
    "Hall span: 30-40 m",
    "Model scale: 1/500 massing, 1/200 detail"
   ],
   "in_tool": [
    "Set up an 8 m Axis grid 1-2-3-4 / A-B-C",
    "Draw the inner box with Wall (outer 25 cm); place Columns at grid crossings inside the walls",
    "From the Structure menu add beams and slab on beams; build 2-3 floors with Add storey",
    "With Curve draw a separate skin outline 1-4 m outside the box for each mass",
    "Raise the skin masses 12-40 m with Push-pull or Sweep",
    "Tilt some masses 5-15 degrees with Rotate, taper the top with Scale",
    "Give the surface soft bulges with Sculpt and Subdivide",
    "Cut glazed openings in the skin with Difference; add windows and doors from the Library",
    "Use Section to check the skin-box gap and that no column falls in an opening",
    "Take a shaded maquette view on a Sheet and study how light slides over the curves"
   ],
   "checks": [
    "Is the inner plan orderly and usable, or has the skin distorted it too",
    "Is the gap between skin and box a defined space (atrium, gallery)",
    "Do columns stay clear of window and door openings",
    "Is scale readable: compare with doors, stairs and a human figure",
    "Does the building respond to its context (entrance, square, water)"
   ],
   "avoid": [
    "Drawing the plan freely too, producing unusable curved-edge rooms",
    "Leaving the skin without structure; it must tie back to the beams of the box",
    "Reducing everything to one big blob; a collage needs at least 3 masses",
    "Curving every surface and losing scale; set plain boxes against the curves"
   ]
  }
 },
 {
  "id": "hadid",
  "period": "1983-present",
  "examples": [
   "Vitra Fire Station",
   "MAXXI Rome",
   "Heydar Aliyev Center",
   "London Aquatics Centre",
   "Guangzhou Opera House"
  ],
  "tr": {
   "name": "Zaha Hadid yaklaşımı / parametrisizm",
   "summary": "Akışkan ve kesintisiz yüzeyler, dinamik çizgiler ve uzun konsollar. Zemin bir peyzaj gibi yükselip binaya dönüşür. Dik açıdan kaçılır; biçim eğriler (spline) ve kurala bağlı değişen alanlarla kurulur.",
   "principles": [
    "Kesintisizlik: zemin, duvar ve çatı tek bir yüzeyde birleşir",
    "Hareket: plan çizgileri hız ve yön anlatır, paralel akış hatları",
    "Dik açı yok: köşeler eğriyle yumuşar ya da keskin sivri açılarla çekilir",
    "Konsol ve havada duran kütle: yerçekimine meydan okuma etkisi",
    "Alan mantığı: elemanlar bir kurala göre kademeli değişir (gradyan)",
    "Peyzaj zemin: rampalar ve teraslar katları birbirine bağlar"
   ],
   "plan": [
    "Plana akış çizgileriyle başla: 5-9 paralel eğri, aralarında 4-8 m",
    "Mekanlar bu bantların arasına yerleşir; bant genişliği işlevi belirler",
    "Katlar rampa (eğim %5-8) ve geniş basamaklarla birbirine akar",
    "Kesit plan kadar önemli: kat boşlukları ve galeriler kesitte tasarlanır",
    "Eğri duvarları 30-60 cm uzunlukta kısa Duvar parçalarıyla ya da Eğri + Çek-it ile çiz"
   ],
   "structure": [
    "Betonarme kabuk ya da çelik uzay kafes; kabuk kalınlığı 25-40 cm",
    "Konsol 10-25 m; konsol kat yüksekliğinde makas ya da derin kirişle taşınır (derinlik açıklığın 1/5-1/8'i)",
    "Kolonlar eğik ya da dallanan olabilir, aralık 9-18 m",
    "Büyük açıklıklar 40-80 m: çelik ya da ahşap çatı makası; kabuk makaslara oturur"
   ],
   "massing": [
    "Tek, uzun ve akışkan kütle; uzunluk/yükseklik oranı 4-8",
    "Kütle zeminden yükselir, havada döner ve tekrar zemine iner",
    "Katlar birbirinden 1-3 m kayar",
    "Sivri uçlar ve keskin köşeler hızı vurgular"
   ],
   "facade": [
    "Yatay bantlar akışı izler; pencere bantları kesintisiz",
    "Panel düzeni parametrik: boyut ve açıklık kademeli değişir",
    "Opak beyaz yüzey ile koyu cam bantların kontrastı",
    "Cephe ile çatı arasında belirgin bir çizgi yok"
   ],
   "materials": [
    "Beyaz cam elyaf takviyeli beton (GRC) ve cam elyaf (GRP) paneller",
    "Brüt beton ve beyaz boyalı çelik",
    "Koyu tonlu cam ve eğri cam paneller",
    "İç mekanda kesintisiz zemin: epoksi, terrazzo"
   ],
   "roof": [
    "Çatı ayrı değil: cephenin yukarıda devam eden dalga yüzeyi",
    "Çatı yüzeyi yürünebilir peyzaj olabilir, yeşil ya da kaplamalı",
    "Işıklıklar akış çizgilerine paralel uzun yarıklar"
   ],
   "numbers": [
    "Akış bandı aralığı: 4-8 m",
    "Rampa eğimi: %5-8",
    "Konsol: 10-25 m",
    "Kat kayması: 1-3 m",
    "Eğri duvar parçası: 30-60 cm",
    "Köşe yarıçapı: 2-10 m"
   ],
   "in_tool": [
    "Arazi ile eş yükselti eğrilerinden zemini kur; Parsel ile çekme mesafelerini gör",
    "Eğri ile 5-7 paralel akış çizgisi çiz, aralık 4-8 m",
    "Ofset ile bantları çoğalt; Köşe birleştir ile köşeleri 2-10 m yarıçapla yumuşat",
    "Çek-it ile kat bantlarını kaldır; üst katın izini alttakinden 1-3 m kaydırarak çiz",
    "Süpür ile bir kesit profilini akış çizgisi boyunca sürükleyip kabuk üret",
    "Birleştir ile bantları tek kütleye bağla, Yuvarla ile kenarları yumuşat",
    "Kabart ve Ayrıntı ekle ile zeminin binaya kıvrıldığı yüzeyi şekillendir",
    "Araziye oturt ile kütleyi zemine yerleştir, Araziye izdüşür ile rampa ve yolları bağla",
    "Kolon ile konsol kökündeki desteği yerleştir; Kesit ile konsolun makas ya da derin kirişle taşındığını kontrol et",
    "Pafta ile gölgeli maketi, Kesit ile katlar arası akışı sun"
   ],
   "checks": [
    "Akış çizgileri planda okunuyor mu, mekanlar bantlara oturuyor mu",
    "Konsolun taşıyıcı mantığı var mı: derin kiriş, makas, karşı ağırlık",
    "Rampa eğimi ve kat yükseklikleri kullanılabilir mi (%8 üstü değil)",
    "Zeminden binaya geçiş kesintisiz mi",
    "Eğriler düzgün mü, kırık köşe görünüyor mu"
   ],
   "avoid": [
    "Eğriyi az parçayla çizip çokgen görünüm elde etmek",
    "Taşıyıcısız 30 m konsollar",
    "Akışkan kabuğun içine ilişkisiz dik açılı kutu odalar gömmek",
    "Her şeyi beyaz bir yumruya çevirip yön ve hız duygusunu kaybetmek"
   ]
  },
  "en": {
   "name": "Zaha Hadid's approach / parametricism",
   "summary": "Fluid, continuous surfaces, dynamic lines and long cantilevers. The ground rises like a landscape and becomes the building. Right angles are avoided; form is built from splines and fields that change by a rule.",
   "principles": [
    "Continuity: ground, wall and roof merge into one surface",
    "Movement: plan lines express speed and direction, parallel flow lines",
    "No right angles: corners are softened by curves or pulled into sharp points",
    "Cantilever and floating mass: the effect of defying gravity",
    "Field logic: elements change step by step by a rule (gradient)",
    "Landscape ground: ramps and terraces link the floors"
   ],
   "plan": [
    "Start the plan with flow lines: 5-9 parallel curves, 4-8 m apart",
    "Spaces sit between these bands; band width follows the function",
    "Floors flow into each other with ramps (5-8 % slope) and wide steps",
    "The section matters as much as the plan: voids and galleries are designed in section",
    "Draw curved walls as short Wall segments 30-60 cm long, or with Curve + Push-pull"
   ],
   "structure": [
    "Reinforced concrete shell or steel space frame; shell 25-40 cm thick",
    "Cantilever 10-25 m, carried by a storey-deep truss or deep beam (depth 1/5-1/8 of the span)",
    "Columns may be raking or branching, spaced 9-18 m",
    "Large spans 40-80 m with steel or timber roof trusses; the shell rests on the trusses"
   ],
   "massing": [
    "One long, fluid mass; length/height ratio 4-8",
    "The mass rises from the ground, turns in the air and lands again",
    "Floors shift 1-3 m relative to each other",
    "Sharp tips and edges stress speed"
   ],
   "facade": [
    "Horizontal bands follow the flow; continuous window strips",
    "Parametric panel pattern: size and openness change gradually",
    "Contrast of opaque white surface and dark glazed bands",
    "No clear line between facade and roof"
   ],
   "materials": [
    "White glass-fibre reinforced concrete (GRC) and fibreglass (GRP) panels",
    "Exposed concrete and white-painted steel",
    "Dark-tinted glass and curved glass panels",
    "Continuous interior floors: epoxy, terrazzo"
   ],
   "roof": [
    "The roof is not separate: it is the wave surface where the facade continues upward",
    "The roof can be a walkable landscape, green or paved",
    "Rooflights are long slots parallel to the flow lines"
   ],
   "numbers": [
    "Flow band spacing: 4-8 m",
    "Ramp slope: 5-8 %",
    "Cantilever: 10-25 m",
    "Floor shift: 1-3 m",
    "Curved wall segment: 30-60 cm",
    "Corner radius: 2-10 m"
   ],
   "in_tool": [
    "Build the ground with Terrain from contours; check setbacks with Plot",
    "Draw 5-7 parallel flow lines with Curve, 4-8 m apart",
    "Multiply the bands with Offset; soften corners with Fillet at 2-10 m radius",
    "Raise floor bands with Push-pull; draw each upper outline shifted 1-3 m from the one below",
    "Use Sweep to drag a section profile along a flow line and make the shell",
    "Join the bands into one mass with Union, soften edges with Round edges",
    "Shape the surface where the ground curls into the building with Sculpt and Subdivide",
    "Place the mass with Seat on terrain, connect ramps and paths with Drape on terrain",
    "Put Columns at the root of the cantilever; check in Section that a truss or deep beam carries it",
    "Present a shaded maquette on a Sheet and the flow between floors in Section"
   ],
   "checks": [
    "Do the flow lines read in plan, and do spaces sit within the bands",
    "Does the cantilever have a structural logic: deep beam, truss, counterweight",
    "Are ramp slopes and floor heights usable (not over 8 %)",
    "Is the transition from ground to building continuous",
    "Are curves smooth, or do faceted corners show"
   ],
   "avoid": [
    "Drawing a curve with too few segments so it looks like a polygon",
    "30 m cantilevers with no structure",
    "Burying unrelated right-angled box rooms inside the fluid shell",
    "Turning everything into a white blob and losing direction and speed"
   ]
  }
 },
 {
  "id": "deconstructivism",
  "period": "1982-2005",
  "examples": [
   "Parc de la Villette",
   "Jewish Museum Berlin",
   "Wexner Center for the Arts",
   "UFA Cinema Center Dresden",
   "Groninger Museum"
  ],
  "tr": {
   "name": "Dekonstrüktivizm",
   "summary": "Parçalanma, eğik düzlemler, çarpışan hacimler ve kırılmış ızgaralar. Bina tek parça bir bütün yerine bilinçli gerilimler taşıyan parçalardan oluşur. Düzen tamamen kaybolmaz: önce bir ızgara kurulur, sonra bilerek bozulur.",
   "principles": [
    "Önce düzen kur, sonra boz: ana ızgara ve döndürülmüş ikinci ızgara",
    "Çarpışma: iki ya da üç hacim birbirinin içine girer",
    "Eğik düzlemler: duvar ve döşeme 5-30 derece eğilir",
    "Parça ve boşluk: kırık hacimler arasında yarıklar ve ışık çizgileri",
    "Katmanlar üst üste bindirilir: nokta, çizgi ve yüzey sistemleri",
    "Dengesizlik algısı, ama taşıyıcı açıkça çözülmüş"
   ],
   "plan": [
    "Ana ızgarayı Aks ile kur (ör. 6x6 m)",
    "İkinci ızgarayı 10-30 derece döndür; iki ızgaranın çakıştığı yerler özel mekan olur",
    "Kullanım mekanları ana ızgarada düzenli, kırık hacimler ikinci ızgarada",
    "Koridorlar zigzag ya da kesik çizgi; yarıklar yön gösterir",
    "Planda boş kalan aralar (boşluk, void) bilinçli olarak işaretlenir"
   ],
   "structure": [
    "Betonarme ya da çelik çerçeve; açıklık 6-12 m",
    "Eğik kolonlar dikeyden 10-20 derece; yatay itki kirişlerle karşılanır",
    "Eğik duvarlar perde olarak çalışır, kalınlık 25-30 cm",
    "Çarpışma bölgelerinde transfer kirişi 60-120 cm yükseklikte"
   ],
   "massing": [
    "2-5 temel hacim: prizma, kama, çubuk",
    "Hacimler birbirine 10-45 derece açıyla girer",
    "Bir hacim zeminden kopar ve 4-12 m konsol yapar",
    "Kesişimler cam ya da ışık yarığıyla çözülür"
   ],
   "facade": [
    "Kırık, açılı pencere yarıkları hacmin geometrisini keser",
    "Cephe düzlemleri farklı malzemelerle birbirinden ayrılır",
    "Bant pencere yerine 10-60 cm genişlikte kesik yarıklar",
    "Bazı yüzeyler sağır, bazıları tam cam: kontrast"
   ],
   "materials": [
    "Çinko, paslanmaz çelik ve alüminyum kaplama",
    "Brüt beton eğik duvarlar",
    "Cam ve çelik profilli giydirme cephe",
    "Kırmızı, siyah gibi sert renk vurguları (çerçeveler, küçük pavyonlar)"
   ],
   "roof": [
    "Çatı eğik düzlemlerin devamı: farklı yönlere bakan tek eğimli parçalar",
    "Düz çatılar parapetli (90-110 cm), üstünden kama hacimler çıkar",
    "Hacimlerin çarpıştığı çizgide yarık ışıklıklar"
   ],
   "numbers": [
    "Ana ızgara: 6x6 m",
    "İkinci ızgara dönüşü: 10-30 derece",
    "Eğik eleman: dikeyden 10-20 derece",
    "Konsol: 4-12 m",
    "Pencere yarığı: 10-60 cm",
    "Transfer kirişi: 60-120 cm"
   ],
   "in_tool": [
    "Aks ile 6 m aralıklı ana ızgarayı kur",
    "Duvar ile ana hacmi ızgaraya oturt; Kolon ve Taşıyıcı menüsüyle kiriş ve kiriş üstü döşeme ekle",
    "Dikdörtgen ve Çek-it ile ikinci hacmi (çubuk ya da kama) ayrı kütle olarak çıkar",
    "Döndür ile ikinci hacmi planda 15-30 derece, gerekirse düşeyde 5-15 derece eğ",
    "Birleştir ile çarpışan hacimleri bağla ya da Çıkar ile birinin içinden yarık aç",
    "Kesişim ile çakışan bölgeyi ayrı parça olarak al ve camla kapla",
    "Çizgi ve Çıkar ile cephede açılı pencere yarıkları kes",
    "Çatı ile ana hacme parapetli düz çatı ver; kama hacimleri tek eğimli bırak",
    "Kesit ile eğik elemanların kolon ve kirişlere oturduğunu kontrol et",
    "Pafta ile cepheleri ve gölgeli maketi al"
   ],
   "checks": [
    "Bozulan bir düzen var mı, yoksa her şey rastgele mi",
    "Eğik elemanlar yükü nereye aktarıyor, kesitte görülüyor mu",
    "Eğik hacimlerde kullanılabilir yatay döşeme kalıyor mu",
    "Pencere yarıkları içeride işe yarıyor mu (göz hizası, ışık)",
    "Kolonlar yarık ve açıklıklardan geçmiyor mu"
   ],
   "avoid": [
    "Her şeyi döndürmek; referans olacak düz bir hacim kalmaz",
    "Mobilyayı ve odaları eğik döşemeye yerleştirmek",
    "Kolonun eğik yüzeyden ya da yarığın içinden geçmesi",
    "Rastgeleliği kavram sanmak; her kırılmanın bir nedeni olmalı"
   ]
  },
  "en": {
   "name": "Deconstructivism",
   "summary": "Fragmentation, tilted planes, colliding volumes and broken grids. The building is made of pieces carrying deliberate tension rather than one unified whole. Order does not vanish: a grid is set up first, then broken on purpose.",
   "principles": [
    "Set up order, then break it: a main grid and a rotated second grid",
    "Collision: two or three volumes push into each other",
    "Tilted planes: walls and slabs lean 5-30 degrees",
    "Fragment and gap: slots and lines of light between broken volumes",
    "Layers are superimposed: systems of points, lines and surfaces",
    "A sense of instability, but the structure is clearly resolved"
   ],
   "plan": [
    "Set the main grid with Axis (e.g. 6x6 m)",
    "Rotate a second grid 10-30 degrees; where the two grids overlap, special spaces appear",
    "Usable rooms stay orderly on the main grid, broken volumes follow the second grid",
    "Corridors zigzag or break; slots give direction",
    "Mark the leftover gaps (voids) in plan on purpose"
   ],
   "structure": [
    "Reinforced concrete or steel frame; spans 6-12 m",
    "Raking columns 10-20 degrees off vertical; horizontal thrust taken by beams",
    "Tilted walls act as shear walls, 25-30 cm thick",
    "Transfer beams 60-120 cm deep in collision zones"
   ],
   "massing": [
    "2-5 basic volumes: prism, wedge, bar",
    "Volumes enter each other at 10-45 degrees",
    "One volume lifts off the ground and cantilevers 4-12 m",
    "Intersections are resolved with glass or light slots"
   ],
   "facade": [
    "Broken, angled window slots cut across the volume",
    "Facade planes are separated by different materials",
    "Slots 10-60 cm wide instead of ribbon windows",
    "Some faces blank, others fully glazed: contrast"
   ],
   "materials": [
    "Zinc, stainless steel and aluminium cladding",
    "Exposed concrete tilted walls",
    "Glass and steel curtain wall",
    "Hard colour accents such as red and black (frames, small pavilions)"
   ],
   "roof": [
    "The roof continues the tilted planes: mono-pitch pieces facing different ways",
    "Flat roofs with parapets (90-110 cm), with wedges breaking through",
    "Slot rooflights along the line where volumes collide"
   ],
   "numbers": [
    "Main grid: 6x6 m",
    "Second grid rotation: 10-30 degrees",
    "Raking element: 10-20 degrees off vertical",
    "Cantilever: 4-12 m",
    "Window slot: 10-60 cm",
    "Transfer beam: 60-120 cm"
   ],
   "in_tool": [
    "Set a 6 m main grid with Axis",
    "Seat the main volume on the grid with Wall; add beams and slab on beams with Column and the Structure menu",
    "Make the second volume (bar or wedge) as a separate mass with Rectangle and Push-pull",
    "Rotate the second volume 15-30 degrees in plan and, if needed, 5-15 degrees vertically",
    "Join the colliding volumes with Union, or cut a slot through one with Difference",
    "Take the overlap as its own piece with Intersection and glaze it",
    "Cut angled window slots in the facade with Line and Difference",
    "Give the main volume a flat roof with parapet using Roof; leave the wedges mono-pitch",
    "Check in Section that tilted elements land on columns and beams",
    "Take elevations and a shaded maquette on a Sheet"
   ],
   "checks": [
    "Is there an order being broken, or is it all random",
    "Where do tilted elements carry their load, and does the section show it",
    "Do tilted volumes still have usable level floors",
    "Do window slots work inside (eye level, light)",
    "Do columns stay clear of slots and openings"
   ],
   "avoid": [
    "Rotating everything, so no straight volume is left as a reference",
    "Putting rooms and furniture on tilted floors",
    "A column passing through a tilted surface or a slot",
    "Mistaking randomness for a concept; every break needs a reason"
   ]
  }
 },
 {
  "id": "expressionism",
  "period": "1910-1965",
  "examples": [
   "Einstein Tower",
   "Berlin Philharmonie",
   "Glass Pavilion Cologne",
   "Chilehaus",
   "Goetheanum"
  ],
  "tr": {
   "name": "Ekspresyonizm",
   "summary": "Duyguyu ve hareketi biçimle anlatan, organik eğriler ve kristal metaforları kullanan bir mimarlık. Beton ya da tuğla heykel gibi yoğrulur. Bina bir sembol gibi okunur: kule, gemi, kristal, dağ.",
   "principles": [
    "Biçim duyguyu taşır: hız, yükseliş, sığınak",
    "Heykelsi kütle: köşeler yuvarlanır, yüzeyler akar",
    "Kristal metaforu: cam ve prizmatik geometri ışığı kırar",
    "Yatay hız çizgileri ve dikey yükselişler",
    "İçten dışa tasarım: merkezdeki ana mekan bütün biçimi belirler",
    "Zanaat ve doku: tuğla desenleri, sıva, renkli cam"
   ],
   "plan": [
    "Ana mekan merkezde, plan onun çevresinde organik olarak büyür",
    "Simetri olabilir ama katı değil: bir eksen ve akan yan kanatlar",
    "Köşeler 1-4 m yarıçaplı, koridorlar eğri",
    "Salonlarda oturma terasları sahneyi 'üzüm bağı' gibi çevreler",
    "Eğri duvarları 30-50 cm uzunlukta kısa Duvar parçalarıyla çiz"
   ],
   "structure": [
    "Yığma tuğla duvar 1-1,5 tuğla (25-38 cm) ya da betonarme",
    "Betonarme kubbe ve kabuk 10-20 cm, açıklık 15-60 m",
    "Kagir kemer ve tonozlar, açıklık 4-8 m",
    "Çelik ve cam kristal çatı, eleman aralığı 60-120 cm; çatı kirişlere ve kemerlere oturur"
   ],
   "massing": [
    "Tek güçlü heykelsi kütle, simgesel siluet",
    "Tabanda geniş, yukarı doğru incelen kütle (kule, dağ)",
    "Gemi pruvası gibi keskin bir köşe ya da yuvarlak bir burun",
    "Kulelerde yükseklik/taban oranı 2-3"
   ],
   "facade": [
    "Yatay pencere bantları yuvarlak köşeden döner",
    "Tuğla örgüde dikey nervürler ve gölge çizgileri",
    "Derin pencere boşlukları: duvar kalınlığı okunur",
    "Renkli ve prizmatik cam yüzeyler"
   ],
   "materials": [
    "Koyu tonlu, desenli örülmüş klinker tuğla",
    "Sıvalı beton ve tuğla, heykelsi yüzey",
    "Renkli ve prizmatik cam",
    "Bakır ve çinko kaplama (zamanla yeşillenir)"
   ],
   "roof": [
    "Kubbe, kristal piramit ya da çadır gibi çok yüzlü çatı",
    "Kulelerde kubbeli gözlem odası",
    "Salonlarda akustik için çadır biçimli tavan ve çatı"
   ],
   "numbers": [
    "Köşe yarıçapı: 1-4 m",
    "Tuğla duvar: 25-38 cm",
    "Eğri duvar parçası: 30-50 cm",
    "Pencere bandı yüksekliği: 80-120 cm",
    "Kule oranı (yükseklik/taban): 2-3",
    "Kabuk kalınlığı: 10-20 cm"
   ],
   "in_tool": [
    "Aks ile simetri eksenini ve ana salonun merkezini işaretle",
    "Eğri ile ana mekanın organik sınırını çiz; Duvar ile 30-50 cm parçalar halinde duvara dönüştür (dış 25)",
    "Köşe birleştir ile köşeleri 1-4 m yarıçapla yumuşat",
    "Mahal ile odaları adlandır, net alanları kontrol et",
    "Döşeme ve Kat ekle ile katları çıkar; tekrar eden katlarda Katı üste kopyala kullan",
    "Eğri + Çek-it ile kule ya da burun kütlesini serbest form olarak kaldır, Ölçekle ile üstü daralt",
    "Yuvarla ile kütle kenarlarını yumuşat, Kabart ile yüzeyi heykel gibi yoğur",
    "Çıkar ile yatay pencere bantlarını köşeden dönerek aç; Kütüphane'den kapı ekle",
    "Çatı ile düz çatı kur ya da Kesişim ve Pahla ile kristal çatı üret",
    "Pafta ile cepheleri ve gölgeli maketi al; siluetin okunduğunu kontrol et"
   ],
   "checks": [
    "Biçim bir fikir ya da duygu anlatıyor mu, sembol okunuyor mu",
    "Eğri duvarlar düzgün mü, parçalar yeterince kısa mı",
    "Duvar kalınlığı ve pencere derinliği gerçekçi mi",
    "Ana mekan planın merkezi mi, diğer mekanlar ona bağlanıyor mu",
    "Heykelsi kütle içindeki odalar kullanılabilir mi"
   ],
   "avoid": [
    "Eğriyi 2-3 uzun parçayla çizip kaba bir çokgen yapmak",
    "Kristal metaforunu düz bir cam kutuya indirgemek",
    "Yuvarlak cepheye dik köşeli odalar sıkıştırıp ölü köşe bırakmak",
    "Malzeme dokusunu unutmak; ekspresyonizm yüzey işçiliği ister"
   ]
  },
  "en": {
   "name": "Expressionism",
   "summary": "An architecture that expresses emotion and movement through form, using organic curves and crystal metaphors. Concrete or brick is moulded like sculpture. The building reads as a symbol: tower, ship, crystal, mountain.",
   "principles": [
    "Form carries emotion: speed, ascent, shelter",
    "Sculptural mass: corners are rounded, surfaces flow",
    "Crystal metaphor: glass and prismatic geometry break the light",
    "Horizontal speed lines and vertical ascents",
    "Inside out: the central main space shapes the whole form",
    "Craft and texture: brick patterns, render, coloured glass"
   ],
   "plan": [
    "The main space sits at the centre; the plan grows organically around it",
    "Symmetry is possible but loose: one axis with flowing side wings",
    "Corners with 1-4 m radius, curved corridors",
    "In halls, seating terraces surround the stage like a 'vineyard'",
    "Draw curved walls as short Wall segments 30-50 cm long"
   ],
   "structure": [
    "Load-bearing brick 1-1.5 bricks thick (25-38 cm) or reinforced concrete",
    "Concrete domes and shells 10-20 cm thick, spanning 15-60 m",
    "Masonry arches and vaults spanning 4-8 m",
    "Steel and glass crystal roofs, members at 60-120 cm; the roof rests on beams and arches"
   ],
   "massing": [
    "One strong sculptural mass with a symbolic silhouette",
    "Wide at the base, tapering upward (tower, mountain)",
    "A sharp corner like a ship's bow, or a rounded nose",
    "Towers with height/base ratio 2-3"
   ],
   "facade": [
    "Horizontal window bands wrap around rounded corners",
    "Vertical ribs and shadow lines in the brickwork",
    "Deep window reveals: the wall thickness reads",
    "Coloured and prismatic glass surfaces"
   ],
   "materials": [
    "Dark clinker brick laid in patterns",
    "Rendered concrete and brick, sculpted surface",
    "Coloured and prismatic glass",
    "Copper and zinc cladding (turns green with age)"
   ],
   "roof": [
    "Dome, crystal pyramid or tent-like faceted roof",
    "Domed observation room on towers",
    "Tent-shaped ceilings and roofs over halls for acoustics"
   ],
   "numbers": [
    "Corner radius: 1-4 m",
    "Brick wall: 25-38 cm",
    "Curved wall segment: 30-50 cm",
    "Window band height: 80-120 cm",
    "Tower ratio (height/base): 2-3",
    "Shell thickness: 10-20 cm"
   ],
   "in_tool": [
    "Mark the symmetry axis and the centre of the main hall with Axis",
    "Draw the organic edge of the main space with Curve; turn it into Walls in 30-50 cm segments (outer 25)",
    "Soften corners with Fillet at 1-4 m radius",
    "Name the rooms with Room and check net areas",
    "Build floors with Slab and Add storey; use Copy storey up for repeated floors",
    "Raise the tower or bow as a free form with Curve + Push-pull, taper the top with Scale",
    "Soften the edges with Round edges and mould the surface with Sculpt",
    "Cut horizontal window bands that wrap the corner with Difference; add doors from the Library",
    "Make a flat roof with Roof, or a crystal roof with Intersection and Chamfer",
    "Take elevations and a shaded maquette on a Sheet; check the silhouette reads"
   ],
   "checks": [
    "Does the form express an idea or emotion; does the symbol read",
    "Are curved walls smooth, with short enough segments",
    "Are wall thickness and window depth realistic",
    "Is the main space the centre of the plan, with other spaces tied to it",
    "Are rooms inside the sculptural mass usable"
   ],
   "avoid": [
    "Drawing a curve with 2-3 long segments, making a crude polygon",
    "Reducing the crystal metaphor to a plain glass box",
    "Squeezing right-angled rooms into a rounded facade and leaving dead corners",
    "Forgetting material texture; expressionism needs surface craft"
   ]
  }
 },
 {
  "id": "organic",
  "period": "1900-1960",
  "examples": [
   "Fallingwater",
   "Robie House",
   "Taliesin West",
   "Jacobs House",
   "Johnson Wax Headquarters"
  ],
  "tr": {
   "name": "Organik mimarlık",
   "summary": "Bina araziden doğmuş gibi görünür: yatay çizgiler, yerel taş ve ahşap, araziye uzanan konsollu teraslar. Plan merkezdeki ocağın (şömine) çevresinde akan açık mekanlarla kurulur. İç ile dış arasındaki sınır yumuşar.",
   "principles": [
    "Arazi ile bütünleşme: eğim, kaya, su ve ağaçlar tasarımın parçası",
    "Yatay vurgu: alçak kütleler, uzun saçaklar ve teraslar ufku izler",
    "Merkezde ocak: şömine ve taş çekirdek evin kalbi",
    "Akan plan: mekanlar duvarla değil, kot farkı ve tavan yüksekliğiyle ayrılır",
    "Malzeme dürüstlüğü: taş taş, ahşap ahşap olarak görünür",
    "Modül: bütün plan bir ızgaraya uyar (ör. 1,2 m)"
   ],
   "plan": [
    "Taş çekirdek (ocak, merdiven, ıslak hacimler) merkezde, mekanlar çevresine açılır",
    "Plan modül ızgarasında: 1,2 m kare ya da altıgen/üçgen ızgara",
    "L, T ya da haç biçimli kanatlar araziye ve manzaraya uzanır",
    "Giriş alçak ve dar, ana salon yüksek ve açık (sıkıştır-genişlet)",
    "Teraslar iç mekanın devamı, aynı döşeme kotunda"
   ],
   "structure": [
    "Taş çekirdek ya da yığma taş duvar 40-60 cm, yükleri toplar",
    "Betonarme konsol teras 3-6 m, kiriş yüksekliği 40-60 cm, karşı ağırlık çekirdek tarafında",
    "Ahşap çatı kirişleri 40-60 cm aralıkla, ana kirişlere ve çekirdeğe oturur",
    "Cam köşelerde kolon yok: köşe konsolla çözülür"
   ],
   "massing": [
    "Alçak, yatay kütleler; genelde 1-2 kat",
    "Kütleler araziyi izleyerek yarım kat (1,2-1,5 m) kademelenir",
    "Taş baca düşey bir çapa, yatay teraslara karşı",
    "Uzunluk/yükseklik oranı 4-6"
   ],
   "facade": [
    "Sürekli yatay pencere bantları, ahşap doğrama",
    "Cam köşeler iç ile dışı birleştirir",
    "Taş duvarlar ince ve yatay sıralarla örülür",
    "Derin saçak gölgesi cepheyi yatayda böler"
   ],
   "materials": [
    "Araziden çıkan yerel taş, yatay örgü",
    "Sıcak tonlu ahşap: sedir, kızıl çam",
    "Açık renk boyalı betonarme konsollar",
    "İnce uzun formatlı tuğla ve bakır detaylar"
   ],
   "roof": [
    "Düşük eğimli kırma ya da düz çatı, eğim 10-25 derece",
    "Derin saçak 1-2,5 m: yaz güneşini keser, kış güneşini içeri alır",
    "Düz konsol çatılar terasları örter"
   ],
   "numbers": [
    "Plan modülü: 1,2 m",
    "Saçak: 1-2,5 m",
    "Çatı eğimi: 10-25 derece",
    "Konsol teras: 3-6 m",
    "Tavan: girişte 2,1-2,3 m, salonda 3-4 m",
    "Taş duvar: 40-60 cm"
   ],
   "in_tool": [
    "Arazi ile eş yükselti eğrilerinden eğimli araziyi kur; Parsel ile TAKS, KAKS ve çekme mesafelerini gir",
    "Aks ile 1,2 m modül (ya da 2,4 m ana aks) ızgarasını kur",
    "Duvar ile merkezdeki taş ocak çekirdeğini kalın duvarlarla yerleştir",
    "Duvar ile kanatları araziye ve manzaraya doğru L ya da haç biçiminde çiz; Mahal ile salon, mutfak ve odaları adlandır",
    "Döşeme ile katları ver, araziye göre yarım kat kademelendir; Araziye oturt ile kütleyi zemine yerleştir",
    "Dikdörtgen ve Çek-it ile 3-6 m konsol terası çıkar; Taşıyıcı menüsünden kirişleri ve temelleri ekle",
    "Çatı ile 10-25 derece kırma ya da düz çatı ver, saçağı 1-2,5 m yap; çatının kirişlere oturduğunu Kesit ile kontrol et",
    "Merdiven ile kademeler arasını bağla",
    "Kütüphane'den bant pencereleri, kapıları ve bitkileri yerleştir; Araziye izdüşür ile yolu ve bahçeyi araziye oturt",
    "Pafta ile planı, cepheleri ve gölgeli maketi al"
   ],
   "checks": [
    "Bina araziye oturuyor mu, eğim ve ağaçlar korunmuş mu",
    "Ocak çekirdeği planın merkezinde mi ve yük taşıyor mu",
    "Konsol terasların taşıyıcı mantığı var mı (kiriş, karşı ağırlık)",
    "Yatay çizgiler sürekli mi, saçak derinliği yeterli mi",
    "Duvarlar, pencereler ve kolonlar modül ızgarasına uyuyor mu"
   ],
   "avoid": [
    "Araziyi düzleyip binayı düz zemine koymak",
    "Dikey ve yüksek kütle; organik ev yataydır",
    "Saçaksız, duvara gömülü çatı",
    "Taş ve ahşabı sahte doku gibi yapıştırmak; malzeme taşıyıcı mantığı izlemeli"
   ]
  },
  "en": {
   "name": "Organic architecture",
   "summary": "The building seems to grow out of its site: horizontal lines, local stone and timber, cantilevered terraces reaching over the land. The plan is a set of open, flowing spaces around a central hearth. The line between inside and outside softens.",
   "principles": [
    "Integration with the site: slope, rock, water and trees are part of the design",
    "Horizontal emphasis: low masses, long eaves and terraces follow the horizon",
    "Hearth at the centre: the fireplace and stone core are the heart of the house",
    "Flowing plan: spaces are separated by level changes and ceiling height, not walls",
    "Honesty of materials: stone shows as stone, timber as timber",
    "Module: the whole plan follows a grid (e.g. 1.2 m)"
   ],
   "plan": [
    "Stone core (hearth, stairs, wet rooms) at the centre; spaces open around it",
    "Plan on a module grid: 1.2 m square, or hexagonal/triangular",
    "L, T or cross-shaped wings reach toward the land and the view",
    "Entrance low and narrow, living room high and open (compress-release)",
    "Terraces continue the interior at the same floor level"
   ],
   "structure": [
    "Stone core or load-bearing stone walls 40-60 cm gather the loads",
    "Concrete cantilevered terraces 3-6 m, beams 40-60 cm deep, counterweight on the core side",
    "Timber roof joists at 40-60 cm resting on main beams and the core",
    "No column at glass corners: the corner is solved by a cantilever"
   ],
   "massing": [
    "Low, horizontal masses, usually 1-2 storeys",
    "Masses step with the land by half storeys (1.2-1.5 m)",
    "A stone chimney as a vertical anchor against the horizontal terraces",
    "Length/height ratio 4-6"
   ],
   "facade": [
    "Continuous horizontal window bands with timber frames",
    "Glass corners join inside and outside",
    "Stone walls laid in thin horizontal courses",
    "Deep eave shadows split the facade horizontally"
   ],
   "materials": [
    "Local stone from the site, laid horizontally",
    "Warm-toned timber: cedar, red pine",
    "Light-painted reinforced concrete cantilevers",
    "Long, thin brick and copper details"
   ],
   "roof": [
    "Low-pitched hip or flat roof, pitch 10-25 degrees",
    "Deep eaves 1-2.5 m: block summer sun, let winter sun in",
    "Flat cantilevered roofs cover the terraces"
   ],
   "numbers": [
    "Plan module: 1.2 m",
    "Eaves: 1-2.5 m",
    "Roof pitch: 10-25 degrees",
    "Cantilevered terrace: 3-6 m",
    "Ceiling: entrance 2.1-2.3 m, living room 3-4 m",
    "Stone wall: 40-60 cm"
   ],
   "in_tool": [
    "Build the sloping site with Terrain from contours; enter site coverage, floor area ratio and setbacks with Plot",
    "Set a 1.2 m module grid (or a 2.4 m main grid) with Axis",
    "Place the central stone hearth core with thick Walls",
    "Draw the wings toward the land and view in an L or cross with Wall; name living room, kitchen and bedrooms with Room",
    "Add floors with Slab, stepping half storeys with the land; place the mass with Seat on terrain",
    "Pull out a 3-6 m cantilevered terrace with Rectangle and Push-pull; add beams and foundations from the Structure menu",
    "Add a 10-25 degree hip or flat Roof with 1-2.5 m overhang; check in Section that it rests on the beams",
    "Connect the levels with Stairs",
    "Place ribbon windows, doors and plants from the Library; fit paths and garden to the ground with Drape on terrain",
    "Take the plan, elevations and a shaded maquette on a Sheet"
   ],
   "checks": [
    "Does the building sit into the site, with slope and trees kept",
    "Is the hearth core at the centre of the plan, and does it carry load",
    "Do the cantilevered terraces have structural logic (beam, counterweight)",
    "Are horizontal lines continuous and eaves deep enough",
    "Do walls, windows and columns follow the module grid"
   ],
   "avoid": [
    "Levelling the site and putting the house on flat ground",
    "Tall, vertical masses; the organic house is horizontal",
    "A roof buried in the walls with no eaves",
    "Gluing stone and timber on as fake texture; materials should follow the structure"
   ]
  }
 },
 {
  "id": "gothic",
  "period": "1140-1520",
  "examples": [
   "Basilica of Saint-Denis",
   "Chartres Cathedral",
   "Notre-Dame de Paris",
   "Amiens Cathedral",
   "Cologne Cathedral"
  ],
  "tr": {
   "name": "Gotik",
   "summary": "12. yüzyılda Kuzey Fransa'da doğan Gotik, sivri kemer, nervürlü tonoz ve uçan payandayı birlikte kullanarak yükü ince ayaklara toplar ve duvarı cama açar. Plan tekrar eden travelerden (bay) kurulur; hedef dikeylik ve ışıktır.",
   "principles": [
    "Yük duvarda değil, ayak ve payandada: iskelet sistemi",
    "Sivri kemer: farklı açıklıklarda aynı tepe yüksekliği",
    "Nervürlü tonoz: her travee ayrı bir taşıyıcı birim",
    "Uçan payanda tonozun yanal itkisini dıştaki payanda ayağına taşır",
    "Dikeylik: nef yüksekliği genişliğin 2,5-3,5 katı",
    "Işık mekanın malzemesidir: vitray ve rozet pencere",
    "Batı-doğu ekseni: giriş batıda, apsis doğuda"
   ],
   "plan": [
    "Latin haçı: orta nef + iki yan nef, transept, koro ve apsis",
    "Plan önce aks ızgarasıyla kurulur: travee boyunca 1, 2, 3..., enine A, B, C, D",
    "Orta nef travesi dikdörtgen (yaklaşık 1:2), yan nef travesi kare",
    "Koro sonunda yarım daire ambulatuvar ve ışınsal şapeller",
    "Batı cephesinde iki kule ve üç portal, orta ve yan neflerle aynı hizada"
   ],
   "structure": [
    "Ayak aralığı travee boyunca 6-8 m",
    "Orta nef açıklığı 12-15 m, tonoz tepesi 30-45 m",
    "Ayak çapı 1,5-2,5 m, ince sütunçe (kolonet) demeti",
    "Uçan payanda 1-2 kademe, dış payanda ayağı 2-3 m derinlikte",
    "Pencere aralarında duvar 0,6-1,0 m; asıl yük ayaklarda"
   ],
   "massing": [
    "Yüksek orta nef, alçak yan nefler: kesitte bazilikal basamak",
    "Üst pencere (clerestory) bandı yan nef çatısının üstünde",
    "Batı kuleleri ve haç kesişiminde ince sivri kule",
    "Dışta payanda dizisi kütleyi ritmik olarak böler"
   ],
   "facade": [
    "Üç bölgeli batı cephesi: portaller, rozet pencere, kuleler",
    "İçte üç kat: kemer dizisi (arkad), triforyum, üst pencere",
    "Pencerede taş dantel (tracery): ince dikmeler ve rozet",
    "Her travee cephede bir eksen; pencere iki ayağın tam ortasında"
   ],
   "materials": [
    "Kesme kalker taş, ince derzli kagir",
    "Vitray: kurşun çerçeveli renkli cam",
    "Tonozun üstünde ahşap çatı makası, kurşun veya arduvaz kaplama",
    "Demir gergi ve kenet gizli takviye olarak"
   ],
   "roof": [
    "Taş tonozun üstünde ayrı, dik ahşap beşik çatı: 50-60 derece",
    "Haç kesişiminde sivri kule; saçak kenarında oluk ve çörten (gargoyl)"
   ],
   "numbers": [
    "Travee: 6-8 m",
    "Orta nef genişlik:yükseklik: 1:2,5 ile 1:3,5",
    "Yan nef genişliği: orta nefin yarısı",
    "Sivri kemer: iki merkezli, yarıçap = açıklık",
    "Çatı eğimi: 50-60 derece",
    "Rozet pencere çapı: 8-13 m"
   ],
   "in_tool": [
    "Aks: travee boyunca 7 m aralıkla 1-9; enine A-D, aralıklar 6 m / 13 m / 6 m (yan nef, orta nef, yan nef)",
    "Kolon: aks kesişimlerine 1,8 m çaplı yuvarlak ayaklar; Kopyala x5 ile dizip Eş yap ile tek tip yap",
    "Duvar: dış 25 cm tipinde, yalnız ayaklar arasında; kalın kagir gerekirse Dikdörtgen + Çek-it ile 80 cm kütle",
    "Sivri kemer: yarıçapı açıklık kadar iki Silindir'i Kesişim ile mercek yap, alt yarısını kutu ile Çıkar, altına dikdörtgen kutuyu Birleştir; bu gövdeyi duvardan Çıkar",
    "Tonoz: her travee için iki dik yarım Silindir'i Birleştir (çapraz tonoz); köşegen nervürleri Eğri + Süpür ile; Kopyala x5 ile tekrarla",
    "Uçan payanda: Çizgi ve Eğri ile yarım kemer profili çiz, Çek-it ile 60 cm kalınlık ver, Eş yap ile her ayağa yerleştir",
    "Rozet: batı cephesine Daire çiz, İçe ötele ile halka yap, Çıkar ile duvardan oy",
    "Kütüphane: üst pencereleri travee ortasına yerleştir; Kesit ile orta nef ve yan nef yüksekliklerini kontrol et",
    "Çatı: beşik, eğim 55 derece, saçak 30 cm; yan neflere sundurma (shed) çatı",
    "Pafta: plan, batı cephesi, enine kesit ve gölgeli maket"
   ],
   "checks": [
    "Ayaklar aks kesişiminde mi, travee aralıkları eşit mi",
    "Kesitte orta nef yüksekliği genişliğin en az 2,5 katı mı",
    "Her tonozun itkisi bir payandaya ulaşıyor mu",
    "Pencere iki ayağın arasında mı; hiçbir ayak pencerenin içinden geçmiyor mu",
    "Batı-doğu yönlenmesi ve giriş ekseni doğru mu"
   ],
   "avoid": [
    "Duvarı kalın bırakıp küçük pencere açmak: sonuç Romanesk olur",
    "Sivri kemeri tek merkezli yarım daire olarak çizmek",
    "Payandayı süs gibi rastgele koymak; itki hattıyla hizasız",
    "Taş tonozu çatı sanmak: ahşap çatı ayrı bir katmandır"
   ]
  },
  "en": {
   "name": "Gothic",
   "summary": "Born in northern France in the 12th century, Gothic combines the pointed arch, the ribbed vault and the flying buttress to gather loads onto slender piers and open the wall to glass. The plan is built from repeated bays; the aim is verticality and light.",
   "principles": [
    "Loads go to piers and buttresses, not walls: a skeleton system",
    "Pointed arch: the same crown height over different spans",
    "Ribbed vault: each bay is its own structural unit",
    "Flying buttresses carry the vault thrust out to external buttress piers",
    "Verticality: nave height 2.5-3.5 times its width",
    "Light is the material of the space: stained glass and rose windows",
    "West-east axis: entrance to the west, apse to the east"
   ],
   "plan": [
    "Latin cross: nave + two aisles, transept, choir and apse",
    "Set up the grid first: 1, 2, 3... along the bays, A, B, C, D across",
    "Nave bays are rectangular (about 1:2), aisle bays square",
    "Semicircular ambulatory with radiating chapels at the end of the choir",
    "West front with two towers and three portals, aligned with nave and aisles"
   ],
   "structure": [
    "Pier spacing along the bays 6-8 m",
    "Nave span 12-15 m, vault crown 30-45 m",
    "Pier diameter 1.5-2.5 m, a cluster of slender colonnettes",
    "Flying buttresses in 1-2 tiers, buttress piers 2-3 m deep",
    "Wall between windows 0.6-1.0 m; the real load is in the piers"
   ],
   "massing": [
    "Tall nave, low aisles: a stepped basilican section",
    "Clerestory band above the aisle roofs",
    "West towers and a slender spire over the crossing",
    "Rows of buttresses give the outside mass its rhythm"
   ],
   "facade": [
    "Three-zone west front: portals, rose window, towers",
    "Three-storey interior elevation: arcade, triforium, clerestory",
    "Stone tracery in the windows: thin mullions and roses",
    "Each bay is one facade axis; the window sits exactly between two piers"
   ],
   "materials": [
    "Dressed limestone, finely jointed masonry",
    "Stained glass in lead cames",
    "Timber roof trusses above the vault, lead or slate covering",
    "Iron ties and cramps as hidden reinforcement"
   ],
   "roof": [
    "A separate steep timber gable roof above the stone vault: 50-60 degrees",
    "Spire over the crossing; gutters and gargoyles along the eaves"
   ],
   "numbers": [
    "Bay: 6-8 m",
    "Nave width:height: 1:2.5 to 1:3.5",
    "Aisle width: half the nave",
    "Pointed arch: two centres, radius = span",
    "Roof pitch: 50-60 degrees",
    "Rose window diameter: 8-13 m"
   ],
   "in_tool": [
    "Axis: 1-9 along the building at 7 m; A-D across at 6 m / 13 m / 6 m (aisle, nave, aisle)",
    "Column: 1.8 m round piers on the grid intersections; array with Copy x5 and Make twins so they are one type",
    "Wall: outer 25 cm type, only between piers; for thick masonry use Rectangle + Push-pull to make an 80 cm block",
    "Pointed arch: Intersection of two Cylinders with radius = span gives a lens; Difference its lower half with a box, Union a box below; Difference this solid from the wall",
    "Vault: for each bay Union two perpendicular half Cylinders (groin vault); diagonal ribs with Curve + Sweep; repeat with Copy x5",
    "Flying buttress: draw a half-arch profile with Line and Curve, Push-pull to 60 cm, place on every pier with Make twins",
    "Rose: draw a Circle on the west front, Offset inward to a ring, cut it from the wall with Difference",
    "Library: place clerestory windows in the middle of each bay; check nave and aisle heights with Section",
    "Roof: gable, pitch 55 degrees, overhang 30 cm; shed roofs over the aisles",
    "Sheet: plan, west elevation, cross section and maquette with shadows"
   ],
   "checks": [
    "Are piers on the grid intersections and bays equal?",
    "In section, is the nave at least 2.5 times as tall as it is wide?",
    "Does every vault thrust reach a buttress?",
    "Is each window between two piers, with no pier running through a window?",
    "Are the west-east orientation and entrance axis correct?"
   ],
   "avoid": [
    "Thick walls with small windows: that is Romanesque",
    "Drawing the pointed arch as a single-centre semicircle",
    "Placing buttresses as random decoration, off the thrust lines",
    "Mistaking the stone vault for the roof: the timber roof is a separate layer"
   ]
  }
 },
 {
  "id": "classical",
  "period": "600 BC - 400 AD; 1750-1850",
  "examples": [
   "Parthenon",
   "Pantheon, Rome",
   "Villa Rotonda",
   "British Museum",
   "Brandenburg Gate"
  ],
  "tr": {
   "name": "Klasik ve Neoklasik",
   "summary": "Klasik mimari bir modül üzerinden kurulan oranlar sistemidir: sütunun alt çapı bütün yapının ölçüsünü verir. Simetri, eksen ve üç bölümlü düzen (kaide-gövde-taç) plandan cepheye her ölçekte tekrarlanır. Neoklasik bu dili 18-19. yüzyılda müze, banka ve kamu yapılarında yeniden kurar.",
   "principles": [
    "Modül: sütunun alt çapı (D) tüm ölçülerin birimi",
    "Düzenler: Dor, İon, Korint (ayrıca Toskan, Kompozit)",
    "Ana eksen ve ona dik ikincil eksenler; simetri",
    "Üç bölüm: kaide (podyum), gövde (sütun), taç (saçaklık)",
    "Çift sayıda sütun, tek sayıda açıklık: ortada giriş",
    "Hiyerarşi: en önemli mekan eksende, en büyük ve en yüksek"
   ],
   "plan": [
    "Önce eksenler: ana giriş ekseni ve ona dik enine eksen",
    "Aks ızgarası sütun aralığından türetilir: D sütun + 2,25 D boşluk = 3,25 D modül",
    "Mekanlar kare, çift kare ve daire gibi basit geometrilerle; merkezde rotunda veya salon",
    "Portik cephe ortasında; sütun sayısı 4, 6 veya 8",
    "Mekanlar eksen boyunca dizilir (enfilad): kapılar aynı hizada"
   ],
   "structure": [
    "Sütun yüksekliği: Dor 6-7 D, İon 8-9 D, Korint 10 D",
    "Sütun aralığı 1,5-3 D, en yaygın 2,25 D; orta açıklık 3 D",
    "Saçaklık (arşitrav + friz + korniş) sütun yüksekliğinin yaklaşık 1/4'ü",
    "Kagir taşıyıcı duvar 60-100 cm; Neoklasikte gizli çelik veya betonarme olabilir"
   ],
   "massing": [
    "Podyum üstünde blok kütle; giriş 1,2-2 m yükseltilmiş",
    "Merkez kütle yüksek, kanatlar alçak: üçlü kompozisyon",
    "Kubbe veya alınlık ana eksenin sonunu işaretler"
   ],
   "facade": [
    "Alınlıklı portik, alınlık eğimi 12-15 derece",
    "Pencere eksenleri sütun eksenleriyle aynı hizada",
    "Kat hiyerarşisi: zemin rustik, soylu kat (piano nobile) yüksek, üst kat alçak",
    "Silmeler: kaide silmesi, kat silmesi, korniş"
   ],
   "materials": [
    "Mermer, kalker veya taş derzli sıvalı tuğla",
    "Açık tonlu tek renk; renk yerine gölge çalışır",
    "Bronz veya ahşap kapı, kurşun kaplı kubbe"
   ],
   "roof": [
    "Alınlığın arkasında alçak eğimli beşik çatı: 12-15 derece",
    "Ya da parapetli düz çatı + korkuluk (balüstrad); ortada kubbe"
   ],
   "numbers": [
    "Modül: sütun alt çapı D",
    "Sütun yüksekliği: Dor 7 D, İon 9 D, Korint 10 D",
    "Sütun aralığı: 2,25 D (orta açıklık 3 D)",
    "Saçaklık: sütun yüksekliğinin 1/4'ü",
    "Alınlık eğimi: 12-15 derece",
    "Podyum: 1,2-2 m"
   ],
   "in_tool": [
    "Aks: D = 1 m seç; 6 sütunlu portik için enine 1-6 aksları 3,25 m aralıkla, ortadaki açıklık 4 m; derinlik A-C",
    "Dikdörtgen + Çek-it: 1,5 m podyum; Merdiven (düz) ile girişe basamak",
    "Kolon: yuvarlak, çap 1 m, yükseklik 9 m (İon); Kopyala x5 ve Eş yap ile tek tip sütun",
    "Taşıyıcı: kolonlar arasına kiriş = arşitrav; saçaklık toplam 2,25 m (9 m / 4)",
    "Süpür: kaide silmesi ve korniş profilini çizip cephe hattı boyunca süpür",
    "Duvar: dış 25 cm, simetri ekseninden başlayarak; Kütüphane'den pencereleri sütun eksenlerine hizala, Eş yap",
    "Mekan: eksendeki salonu adlandır, net alanını kontrol et; kanatlardaki simetrik eşleri de",
    "Çatı: beşik, eğim 13 derece, saçak 0; alınlık üçgeni ön cephede",
    "Kubbe gerekirse: Küre'nin alt yarısını kutu ile Çıkar, Silindir kasnağın üstüne koy",
    "Pafta: plan, ön cephe ve gölgeli maket; eksen ve simetriyi kontrol et"
   ],
   "checks": [
    "Tüm ölçüler D modülüyle açıklanabiliyor mu",
    "Sütun sayısı çift, ortada açıklık var mı; giriş eksende mi",
    "Plan ve cephe aynı eksen sistemine oturuyor mu",
    "Pencere ve sütun eksenleri çakışıyor mu",
    "Saçaklık ve alınlık oranı seçilen düzene uygun mu"
   ],
   "avoid": [
    "Ortaya sütun koymak: giriş ekseni kapanır",
    "Düzene uymayan, aşırı ince veya kalın sütun",
    "Portiği simetrik olmayan bir plana yapıştırmak",
    "Aynı katta farklı düzenleri karıştırmak"
   ]
  },
  "en": {
   "name": "Classical and Neoclassical",
   "summary": "Classical architecture is a system of proportions built on a module: the lower diameter of the column sets the measure of the whole building. Symmetry, axis and the tripartite order (base-shaft-crown) repeat at every scale from plan to facade. Neoclassicism rebuilt this language in 18th-19th century museums, banks and public buildings.",
   "principles": [
    "Module: the lower column diameter (D) is the unit of every dimension",
    "Orders: Doric, Ionic, Corinthian (plus Tuscan, Composite)",
    "A main axis with secondary cross axes; symmetry",
    "Three parts: base (podium), shaft (column), crown (entablature)",
    "Even number of columns, odd number of openings: entrance in the middle",
    "Hierarchy: the most important room sits on the axis, largest and tallest"
   ],
   "plan": [
    "Axes first: the main entrance axis and a cross axis",
    "Derive the grid from the intercolumniation: D column + 2.25 D gap = 3.25 D module",
    "Rooms as simple geometry: square, double square, circle; a rotunda or hall at the centre",
    "Portico in the middle of the front; 4, 6 or 8 columns",
    "Rooms lined up along the axis (enfilade): doors aligned"
   ],
   "structure": [
    "Column height: Doric 6-7 D, Ionic 8-9 D, Corinthian 10 D",
    "Intercolumniation 1.5-3 D, most common 2.25 D; central opening 3 D",
    "Entablature (architrave + frieze + cornice) about 1/4 of the column height",
    "Load-bearing masonry 60-100 cm; Neoclassical buildings may hide steel or concrete"
   ],
   "massing": [
    "A block on a podium; entrance raised 1.2-2 m",
    "Tall centre, lower wings: a tripartite composition",
    "A dome or pediment marks the end of the main axis"
   ],
   "facade": [
    "Pedimented portico, pediment pitch 12-15 degrees",
    "Window axes aligned with column axes",
    "Storey hierarchy: rusticated ground floor, tall piano nobile, low attic",
    "Mouldings: base moulding, string course, cornice"
   ],
   "materials": [
    "Marble, limestone or rendered brick with ashlar joints",
    "One light colour; shadow does the work of colour",
    "Bronze or timber doors, lead-covered dome"
   ],
   "roof": [
    "Low-pitched gable behind the pediment: 12-15 degrees",
    "Or a flat roof with parapet and balustrade; a dome at the centre"
   ],
   "numbers": [
    "Module: lower column diameter D",
    "Column height: Doric 7 D, Ionic 9 D, Corinthian 10 D",
    "Intercolumniation: 2.25 D (central opening 3 D)",
    "Entablature: 1/4 of column height",
    "Pediment pitch: 12-15 degrees",
    "Podium: 1.2-2 m"
   ],
   "in_tool": [
    "Axis: take D = 1 m; for a 6-column portico, axes 1-6 across at 3.25 m with a 4 m central opening; depth A-C",
    "Rectangle + Push-pull: a 1.5 m podium; Stairs (straight) up to the entrance",
    "Column: round, 1 m diameter, 9 m high (Ionic); Copy x5 and Make twins for a single column type",
    "Structure: beams between columns = architrave; total entablature 2.25 m (9 m / 4)",
    "Sweep: draw the base moulding and cornice profile and sweep it along the facade line",
    "Wall: outer 25 cm, drawn from the symmetry axis; align Library windows to the column axes, Make twins",
    "Room: name the hall on the axis and check its net area, and its symmetric twins in the wings",
    "Roof: gable, 13 degrees, overhang 0; keep the pediment triangle on the front",
    "Dome if needed: Difference the lower half of a Sphere with a box, set it on a Cylinder drum",
    "Sheet: plan, front elevation and maquette with shadows; check axis and symmetry"
   ],
   "checks": [
    "Can every dimension be explained with the module D?",
    "Even number of columns with an opening in the middle; is the entrance on the axis?",
    "Do plan and elevation share the same axis system?",
    "Do window axes coincide with column axes?",
    "Do entablature and pediment fit the chosen order?"
   ],
   "avoid": [
    "A column on the centre line: it blocks the entrance axis",
    "Columns too thin or too thick for their order",
    "Gluing a portico onto an asymmetric plan",
    "Mixing different orders on the same storey"
   ]
  }
 },
 {
  "id": "postmodern",
  "period": "1966-1995",
  "examples": [
   "Vanna Venturi House",
   "Portland Building",
   "Piazza d'Italia",
   "Neue Staatsgalerie Stuttgart",
   "Sainsbury Wing, National Gallery"
  ],
  "tr": {
   "name": "Postmodern",
   "summary": "Postmodernizm modernizmin soyut ve tek anlamlı diline karşı tarihi referansları, ironiyi ve rengi geri getirir. Yapı hem işlevsel bir kutu hem de bir işaret olabilir: süslü baraka (decorated shed) fikri. Klasik öğeler ölçeği değiştirilerek, kesilerek ve kolaj olarak kullanılır.",
   "principles": [
    "Karmaşıklık ve çelişki: ya o ya bu değil, hem o hem bu",
    "Süslü baraka: basit kutu + iletişim kuran cephe",
    "Tarihi öğeler alıntı olarak: alınlık, kemer, sütun, kilit taşı",
    "Ölçek oyunu: büyütülmüş veya küçültülmüş klasik parça",
    "Renk ve desen anlam taşır",
    "Bağlama ve kullanıcıya gönderme; ironi"
   ],
   "plan": [
    "Ana şema çoğu zaman simetrik ve klasik; içinde bilinçli bozulmalar",
    "Merkezde baca veya merdiven gibi bir çekirdek, mekanlar onun etrafına sıkışır",
    "Katmanlı plan: dış kabuk ile iç mekan arasında kalın boşluk (poche)",
    "Eksen vurgulanır ama bir noktada kaydırılır veya kırılır",
    "Üst üste bindirilmiş geometriler: ızgara + daire + diyagonal"
   ],
   "structure": [
    "Taşıyıcı çoğu zaman sıradan: betonarme veya çelik çerçeve, 6-8 m aks",
    "Cephe taşıyıcıdan bağımsız bir kaplama; süs giydirilir",
    "Sütun bazen taşımaz, 1,2-2 m çaplı sembolik kütledir"
   ],
   "massing": [
    "Basit prizma + büyük ölçekli tek jest (yarık alınlık, dev kemer)",
    "Kütle üç bölümle okunur: taban, gövde, tepe",
    "Ön cephe kütleden bağımsız bir kalkan duvar olabilir"
   ],
   "facade": [
    "Simetrik cephe, ortada yarık alınlık veya kemer",
    "Kare, tekrar eden pencereler; araya bant ve desen",
    "Pastel ve doygun renk alanları: terrakota, mavi, krem",
    "Kilit taşı, pilaster, korniş gibi klasik öğeler düzlemsel ve stilize"
   ],
   "materials": [
    "Sıva, boyalı panel, renkli seramik",
    "İnce, şerit desenli taş kaplama",
    "Cam tuğla, metal detay, neon"
   ],
   "roof": [
    "Belirgin çatı silueti: büyük beşik veya alınlık tepeli kule",
    "Düz çatının üstünde sembolik bir taç"
   ],
   "numbers": [
    "Aks: 6-8 m",
    "Cephe kaplaması: taşıyıcının 10-20 cm önünde",
    "Dev alınlık: cephe genişliğinin 1/2-2/3'ü",
    "Kare pencere: 1,2 x 1,2 m, tekrarlı",
    "Renk paleti: 3-5 renk"
   ],
   "in_tool": [
    "Aks: 7 m aralıklı 1-4 ve A-C; Taşıyıcı > yapı öner ile sıradan bir çerçeve kur",
    "Duvar: dış 25 cm, simetrik bir kutu; Mahal ile odaları adlandır",
    "Ofset: ön cephe hattını 1 m dışa ofsetle ve bağımsız kalkan duvarı çiz",
    "Alınlık: Çizgi ile üçgen çiz, Çek-it ile 40 cm; ortasından Dikdörtgen ile Çıkar (yarık alınlık)",
    "Kemer: Silindir'i kalkan duvardan Çıkar ile oy; kilit taşını kutu + Pahla ile yap",
    "Pencere: Kütüphane'den kare pencere, Kopyala x5 ve Eş yap ile ızgara",
    "Süpür: korniş ve kat bandı; sembolik sütun için Silindir",
    "Çatı: beşik, eğim 35 derece, ya da parapetli düz çatı ve üstünde taç",
    "Pafta: renkli cephe, gölgeli maket ve vektörel plan SVG"
   ],
   "checks": [
    "Referans neyi alıntılıyor ve neden; öğrenci açıklayabiliyor mu",
    "Kutunun işlevi temiz mi; süs planı bozuyor mu",
    "Ölçek oyunu bilinçli mi, insan ölçeği korunuyor mu",
    "Renkler bir sisteme bağlı mı",
    "Kalkan duvar ile kütle arasındaki ilişki kesitte okunuyor mu"
   ],
   "avoid": [
    "Rastgele tarihi parça yığmak: kolaj değil karmaşa",
    "İroniyi özensiz detayla karıştırmak",
    "Cepheyi plandan tamamen kopuk tasarlamak",
    "Paletsiz, sayısız renk"
   ]
  },
  "en": {
   "name": "Postmodernism",
   "summary": "Postmodernism answers the abstract, single-meaning language of modernism by bringing back historical reference, irony and colour. A building can be a functional box and a sign at once: the decorated shed. Classical elements are rescaled, cut and collaged.",
   "principles": [
    "Complexity and contradiction: both-and rather than either-or",
    "Decorated shed: a plain box + a facade that communicates",
    "Historical elements as quotation: pediment, arch, column, keystone",
    "Play with scale: a classical part blown up or shrunk",
    "Colour and pattern carry meaning",
    "Reference to context and users; irony"
   ],
   "plan": [
    "The basic layout is often symmetric and classical, with deliberate distortions inside",
    "A core such as a chimney or stair at the centre, rooms squeezed around it",
    "Layered plan: a thick poche between outer shell and inner rooms",
    "The axis is stressed, then shifted or broken at one point",
    "Overlaid geometries: grid + circle + diagonal"
   ],
   "structure": [
    "Structure is often ordinary: concrete or steel frame on a 6-8 m grid",
    "The facade is cladding independent of the structure; ornament is applied",
    "A column may carry nothing: a symbolic mass 1.2-2 m in diameter"
   ],
   "massing": [
    "Simple prism + one large gesture (split pediment, giant arch)",
    "Read the mass in three parts: base, middle, top",
    "The front may be a screen wall standing free of the mass"
   ],
   "facade": [
    "Symmetric front with a split pediment or arch at the centre",
    "Square, repeated windows with bands and patterns between",
    "Pastel and saturated colour fields: terracotta, blue, cream",
    "Keystones, pilasters, cornices as flat, stylised elements"
   ],
   "materials": [
    "Render, painted panels, coloured ceramics",
    "Thin stone cladding in striped patterns",
    "Glass block, metal details, neon"
   ],
   "roof": [
    "A strong roof silhouette: a big gable or a pediment-topped tower",
    "A symbolic crown above a flat roof"
   ],
   "numbers": [
    "Grid: 6-8 m",
    "Cladding: 10-20 cm in front of the structure",
    "Giant pediment: 1/2-2/3 of facade width",
    "Square window: 1.2 x 1.2 m, repeated",
    "Colour palette: 3-5 colours"
   ],
   "in_tool": [
    "Axis: 1-4 and A-C at 7 m; use Structure > suggest a structure for an ordinary frame",
    "Wall: outer 25 cm, a symmetric box; name the rooms with Room",
    "Offset: offset the front line 1 m outward and draw a free-standing screen wall",
    "Pediment: draw a triangle with Line, Push-pull to 40 cm; Difference a Rectangle from its middle (split pediment)",
    "Arch: cut a Cylinder from the screen wall with Difference; keystone from a box + Chamfer",
    "Window: square window from the Library, Copy x5 and Make twins for a grid",
    "Sweep: cornice and string course; a Cylinder for the symbolic column",
    "Roof: gable at 35 degrees, or a flat roof with parapet and a crown on top",
    "Sheet: coloured elevation, maquette with shadows and vector plan SVG"
   ],
   "checks": [
    "What does the reference quote and why; can the student explain it?",
    "Does the box work cleanly; does the ornament damage the plan?",
    "Is the play with scale deliberate, and is human scale kept?",
    "Are the colours tied to a system?",
    "Does the section show the relation between screen wall and mass?"
   ],
   "avoid": [
    "Piling up random historical pieces: chaos, not collage",
    "Confusing irony with sloppy detailing",
    "Designing the facade with no link to the plan",
    "Countless colours with no palette"
   ]
  }
 },
 {
  "id": "ottoman-classical",
  "period": "1500-1600 (Sinan 1539-1588)",
  "examples": [
   "Süleymaniye Mosque",
   "Selimiye Mosque",
   "Şehzade Mosque",
   "Mihrimah Sultan Mosque, Edirnekapı",
   "Rüstem Pasha Mosque"
  ],
  "tr": {
   "name": "Osmanlı Klasik Mimarisi",
   "summary": "16. yüzyılda Mimar Sinan ile olgunlaşan klasik dönem, kare bir mekanın üstüne oturan merkezi kubbeyi yarım kubbeler, ağırlık kuleleri ve payandalarla kademeli bir piramide dönüştürür. Cami, medrese, hamam ve imaret bir külliye içinde avlu ve revaklarla örgütlenir. Kagir taş yapı, saf geometri ve oran bu dilin temelidir.",
   "principles": [
    "Merkezi plan: kubbe altında bölünmeyen tek mekan",
    "Kare - sekizgen - daire geçişi: pandantif, tromp veya Türk üçgeni ile",
    "Yarım kubbe ve eksedralarla mekanı genişletme",
    "Kademeli kütle: küçük kubbelerden ana kubbeye yükselen piramit",
    "Revaklı avlu ve son cemaat yeri: girişte geçiş mekanı",
    "Külliye: yapılar arazinin eğimine göre teraslanır",
    "Kıble yönü tüm planın ana eksenidir"
   ],
   "plan": [
    "Önce kıble ekseni: mihrap duvarı bu eksene dik",
    "Harim: kare modül (örneğin 26 m), ortada kubbe, köşelerde ayaklar",
    "Kıble ekseninde iki veya dört yarım kubbe; yanlarda küçük kubbeli tali mekanlar",
    "Son cemaat yeri ve revaklı avlu harimle aynı genişlikte, ortada şadırvan",
    "Medrese: avlu çevresinde kubbeli hücreler (yaklaşık 3 x 3 m), önlerinde revak; dershane eksende",
    "Hamam: soğukluk - ılıklık - sıcaklık sırası; sıcaklık merkezi kubbeli"
   ],
   "structure": [
    "Ana kubbe çapı 15-31 m; Süleymaniye yaklaşık 26,5 m, Selimiye yaklaşık 31 m",
    "Kubbe 4 veya 8 ayağa ve aralarındaki kemerlere oturur; kasnakta pencere halkası",
    "Ayak kesiti 3-5 m; ağırlık kuleleri kubbe itkisini düşeye çevirir",
    "Duvar kalınlığı 1,5-2,5 m kesme taş; kemerlerde demir gergiler",
    "Revak kubbeleri 4-6 m çaplı, sütun aralığı 4-6 m"
   ],
   "massing": [
    "Kademeli kubbe silueti: revak kubbeleri < yarım kubbeler < ana kubbe",
    "Minareler köşelerde, kütleyi çerçeveler: 1, 2 veya 4 minare",
    "Yapı bir platform veya teras üzerinde, arazi eğimine göre"
   ],
   "facade": [
    "Sıralı pencereler: alt sıra dikdörtgen, üst sıralar kemerli; kasnakta pencere halkası",
    "Sivri veya basık kemerler; almaşık taş ve mermer",
    "Revak sütunlarında mukarnas veya baklavalı başlık",
    "Cephe içi okutur: her kubbe bir mekanı gösterir"
   ],
   "materials": [
    "Kesme küfeki taşı veya kalker, mermer sütun",
    "Kurşun kaplı kubbe, tepede alem",
    "İç mekanda İznik çinisi ve kalem işi",
    "Hamam ve tali yapılarda tuğla kemer ve tonoz"
   ],
   "roof": [
    "Kurşun kaplı kubbeler; kırma veya beşik çatı yok",
    "Yarım kubbeler ve kubbeli revak dizileri kütleyi örter"
   ],
   "numbers": [
    "Ana kubbe çapı: 15-31 m",
    "Kubbe tepe yüksekliği: çapın yaklaşık 1,4-2 katı",
    "Medrese hücresi: yaklaşık 3 x 3 m",
    "Avlu: harimle aynı genişlik",
    "Minare: 40-80 m",
    "Revak aksı: 4-6 m"
   ],
   "in_tool": [
    "İçe aktar: tarihi planın görselini altlık olarak al, ölçeği kubbe çapına göre ayarla",
    "Aks: kıble eksenini B aksı yap; harim karesi için 1-3 ve A-C, 13 m aralık (26 m kubbe)",
    "Kolon: köşe akslarına 3 x 3 m kare ayaklar",
    "Duvar: 25 cm kagir için yetmez; Dikdörtgen + Çek-it ile 2 m kalın taş duvar",
    "Kemer ve pencere: duvara Silindir koyup Çıkar ile kemer açıklığını oy; pencere sırasını Kopyala x5 ve Eş yap ile çoğalt",
    "Kubbe: 26 m çaplı Küre'nin alt yarısını kutu ile Çıkar; kabuk için içten daha küçük küreyi de Çıkar; Silindir kasnağın üstüne oturt",
    "Yarım kubbe: Küre'yi iki kutu ile Çıkar (çeyrek küre), kıble ekseninde iki uca yerleştir",
    "Avlu: Dikdörtgen ile revak hattı, Kolon dizisi Kopyala x5, her bölmeye küçük yarım küre kubbe; Eş yap",
    "Minare: Silindir gövde (çap 3 m, yükseklik 70 m), şerefe için geniş ve ince Silindir, külah için Pahla",
    "Arazi: platformu araziye teraslayarak oturt; Kesit ve Pafta ile enine kesit ve gölgeli maket"
   ],
   "checks": [
    "Kubbe karenin tam üstünde mi, ayaklar ve kemerler kubbeyi taşıyor mu",
    "Kıble ekseni ve mihrap doğru mu, avlu harimle aynı eksende mi",
    "Kütle kademesi kesitte okunuyor mu",
    "Medrese hücreleri ve revak modülü düzenli mi",
    "Kubbe çapı ile tepe yüksekliği oranı makul mü"
   ],
   "avoid": [
    "Kubbeyi doğrudan dört duvara oturtmak; geçiş öğesi yok",
    "Minareyi rastgele bir yere koymak",
    "Kagir duvarı 25 cm bırakmak",
    "Avlu ve revakı atlayıp tek bir kutuya indirmek"
   ]
  },
  "en": {
   "name": "Ottoman Classical Architecture",
   "summary": "Matured by the architect Sinan in the 16th century, the classical period turns a central dome over a square into a stepped pyramid of semi-domes, weight towers and buttresses. Mosque, medrese, hamam and soup kitchen are organised as a külliye with courtyards and porticoes (revak). Cut-stone masonry (kagir), pure geometry and proportion are its basis.",
   "principles": [
    "Central plan: one undivided space under the dome",
    "Square - octagon - circle transition: pendentives, squinches or Turkish triangles",
    "Space extended with semi-domes and exedrae",
    "Stepped mass: a pyramid rising from small domes to the main dome",
    "Arcaded courtyard and portico: a transition space at the entrance",
    "Külliye: buildings terraced to follow the slope of the land",
    "The qibla direction is the main axis of the whole plan"
   ],
   "plan": [
    "Qibla axis first: the mihrab wall is perpendicular to it",
    "Prayer hall: a square module (for example 26 m), dome at the centre, piers at the corners",
    "Two or four semi-domes on the qibla axis; small domed side spaces",
    "Portico and arcaded courtyard as wide as the prayer hall, fountain at the centre",
    "Medrese: domed cells (about 3 x 3 m) around a courtyard behind a portico; lecture hall on the axis",
    "Hamam: cold - warm - hot sequence; the hot room domed and central"
   ],
   "structure": [
    "Main dome 15-31 m; Süleymaniye about 26.5 m, Selimiye about 31 m",
    "The dome sits on 4 or 8 piers and the arches between them; a ring of windows in the drum",
    "Pier section 3-5 m; weight towers turn the dome thrust downward",
    "Walls 1.5-2.5 m of cut stone; iron ties in the arches",
    "Portico domes 4-6 m across, column spacing 4-6 m"
   ],
   "massing": [
    "Stepped dome silhouette: portico domes < semi-domes < main dome",
    "Minarets at the corners frame the mass: 1, 2 or 4 minarets",
    "The building stands on a platform or terrace fitted to the slope"
   ],
   "facade": [
    "Windows in rows: rectangular below, arched above; a ring of windows in the drum",
    "Pointed or flattened arches; alternating stone and marble voussoirs",
    "Muqarnas or lozenge capitals on portico columns",
    "The exterior reads the interior: every dome shows a space"
   ],
   "materials": [
    "Cut limestone (küfeki), marble columns",
    "Lead-covered domes with a finial (alem)",
    "Iznik tiles and painted decoration inside",
    "Brick arches and vaults in hamams and service buildings"
   ],
   "roof": [
    "Lead-covered domes; no hip or gable roofs",
    "Semi-domes and rows of domed porticoes cover the mass"
   ],
   "numbers": [
    "Main dome diameter: 15-31 m",
    "Dome crown height: about 1.4-2 times the diameter",
    "Medrese cell: about 3 x 3 m",
    "Courtyard: same width as the prayer hall",
    "Minaret: 40-80 m",
    "Portico bay: 4-6 m"
   ],
   "in_tool": [
    "Import: bring in a picture of the historic plan as an underlay and scale it to the dome diameter",
    "Axis: make the qibla axis grid line B; 1-3 and A-C at 13 m for the prayer-hall square (26 m dome)",
    "Column: 3 x 3 m square piers on the corner grid points",
    "Wall: 25 cm is not enough for masonry; use Rectangle + Push-pull for 2 m thick stone walls",
    "Arches and windows: place a Cylinder in the wall and cut the opening with Difference; repeat window rows with Copy x5 and Make twins",
    "Dome: Difference the lower half of a 26 m Sphere with a box; Difference a smaller sphere inside for the shell; set it on a Cylinder drum",
    "Semi-dome: cut a Sphere with two boxes (quarter sphere) and place one at each end of the qibla axis",
    "Courtyard: portico line with Rectangle, columns with Copy x5, a small half-sphere dome in each bay; Make twins",
    "Minaret: Cylinder shaft (3 m diameter, 70 m high), a wider thin Cylinder for the balcony, Chamfer for the cone cap",
    "Terrain: terrace the platform into the ground; Section and Sheet for a cross section and maquette with shadows"
   ],
   "checks": [
    "Is the dome exactly over the square, carried by piers and arches?",
    "Are the qibla axis and mihrab right, and is the courtyard on the prayer-hall axis?",
    "Does the stepped mass read in section?",
    "Are medrese cells and the portico module regular?",
    "Is the ratio of dome diameter to crown height reasonable?"
   ],
   "avoid": [
    "Setting the dome straight on four walls with no transition element",
    "Placing minarets at random",
    "Leaving masonry walls at 25 cm",
    "Skipping the courtyard and portico and reducing it to one box"
   ]
  }
 },
 {
  "id": "turkish-vernacular",
  "period": "1700-1900; National Architecture 1930-1960",
  "examples": [
   "Amcazade Hüseyin Pasha Yalı",
   "Kaymakamlar House, Safranbolu",
   "Taşlık Coffee House",
   "SSK Zeyrek Complex",
   "Istanbul University Faculty of Science and Letters"
  ],
  "tr": {
   "name": "Geleneksel Türk Evi ve Sedad Hakkı Eldem Çizgisi",
   "summary": "Geleneksel Türk evi kagir bir zemin katın üstünde ahşap karkas bir üst kattan oluşur; yaşam üst katta, odaları birbirine bağlayan sofa çevresinde geçer. Odalar çıkmalarla sokağa taşar, geniş saçak ve sık dizili uzun pencereler cepheyi belirler. Sedad Hakkı Eldem bu tipolojiyi sofa plan tipleri ve ızgara modülüyle sistemleştirip betonarme çağına taşımıştır.",
   "principles": [
    "Plan sofa üzerinden kurulur: sofa ortak mekan, odalar bağımsız birimler",
    "Her oda kendi içinde tam bir yaşam birimi: oturma, yatma, yüklük",
    "Alt kat kagir ve kapalı, üst kat ahşap ve açık",
    "Çıkma ile oda sokağa, manzaraya ve güneşe yönelir",
    "Pencere düzeni modülü verir: sık, uzun, eşit aralıklı",
    "Geniş saçak güneşi ve yağmuru keser"
   ],
   "plan": [
    "Dış sofa: sofa bir kenarda, avluya açık; odalar tek sıra",
    "İç sofa: sofa iki oda sırası arasında, iki ucunda pencere",
    "Orta sofa: sofa merkezde, odalar dört köşede, aralarda eyvanlar",
    "Odalar yaklaşık 4 x 4 ile 5 x 5 m; köşe odalar iki yöne pencere alır",
    "Merdiven taşlıktan sofaya çıkar; zemin katta taşlık, ahır ve depo",
    "Plan pencere + dikme modülünden türeyen ızgaraya oturur (yaklaşık 1,0-1,2 m)"
   ],
   "structure": [
    "Zemin kat: 50-70 cm kagir taş duvar",
    "Üst kat: ahşap karkas, dikme 10 x 10-12 x 12 cm, aralık 0,6-1,2 m; dolgu bağdadi veya kerpiç",
    "Çıkma: kat kirişleri 60-120 cm konsol, altında eli böğründe payanda",
    "Kat yüksekliği: zemin 2,5-3,5 m, üst kat 2,8-3,2 m",
    "Eldem çizgisinde betonarme çerçeve aynı ızgarayla kurulur, kolonlar pencere aralarında"
   ],
   "massing": [
    "Basit dikdörtgen gövde, üst katta çıkmalarla zenginleşen kütle",
    "Üst kat alt kattan geniş: sokağa taşan oda",
    "Kırma çatı tüm kütleyi tek bir şapka gibi örter"
   ],
   "facade": [
    "Uzun pencereler (yaklaşık 0,7 x 1,6 m), sık aralıklı, odada sürekli bant",
    "Alt sıra pencereler yere yakın (denizlik 40-50 cm), üstte tepe pencereleri",
    "Ahşap kafes ve kepenk",
    "Cephe ızgarası: dikmeler pencere aralarında, ritim sabit"
   ],
   "materials": [
    "Taş veya moloz taş zemin kat, kireç harcı",
    "Ahşap karkas, bağdadi sıva, beyaz badana",
    "Alaturka kiremit, ahşap kaplamalı saçak altı",
    "Eldem çizgisinde betonarme + sıva + ahşap pervaz ve kiremit"
   ],
   "roof": [
    "Kırma çatı, eğim 30-35 derece, alaturka kiremit",
    "Saçak 80-150 cm, altı ahşap kaplamalı"
   ],
   "numbers": [
    "Oda: 4 x 4 ile 5 x 5 m",
    "Sofa genişliği: 3-5 m",
    "Çıkma: 60-120 cm",
    "Saçak: 80-150 cm",
    "Pencere: yaklaşık 0,7 x 1,6 m, denizlik 40-50 cm",
    "Çatı eğimi: 30-35 derece"
   ],
   "in_tool": [
    "Arazi ve Parsel: eğimli bir sokak parseli; ön cephe sokak hattında",
    "Aks: 1,2 m pencere modülünden ızgara; oda aksları 4,8 m (4 modül)",
    "Duvar: zemin kat dış 25 cm (kagir kalınlığı için Dikdörtgen + Çek-it ile 60 cm); taşlık ve depo",
    "Kat ekle: 3 m üst kat; sofa tipini seç, örneğin iç sofa: iki oda sırası arasında 4 m sofa",
    "Duvar: üst kat dış duvarını sokak tarafında 90 cm dışarı al (çıkma); Taşıyıcı ile altına konsol kirişler",
    "Mekan: odaları ve sofayı adlandır; oda net alanları 16-25 m2 aralığında mı bak",
    "Kütüphane: 70 x 160 cm pencere, denizlik 45 cm; Kopyala x5 ve Eş yap ile tek tip dizi",
    "Merdiven: düz merdiven taşlıktan sofaya, kat yüksekliğinden",
    "Çatı: kırma, eğim 33 derece, saçak 120 cm",
    "Pafta: plan, sokak cephesi ve saçak gölgesi görünen maket"
   ],
   "checks": [
    "Sofa tipi okunuyor mu, her oda sofaya açılıyor mu",
    "Çıkma alt kat duvarından taşıyor ve konsolla taşınıyor mu",
    "Pencereler eşit aralıklı mı; hiçbir dikme veya kolon pencerenin içinden geçmiyor mu",
    "Saçak ve çatı eğimi tipik değerlerde mi",
    "Oda ölçüleri modüle oturuyor mu"
   ],
   "avoid": [
    "Odaları koridorla bağlamak: sofa koridor değil yaşam alanıdır",
    "Küçük ve dağınık pencereler",
    "Beşik veya düz çatı, kısa kesilmiş saçak",
    "Çıkmayı taşıyıcısız, havada bırakmak"
   ]
  },
  "en": {
   "name": "Turkish Vernacular House and the Sedad Hakkı Eldem Line",
   "summary": "The traditional Turkish house is a timber-framed upper floor on a masonry ground floor; life happens upstairs, around the sofa (hall) that links the rooms. Rooms project over the street in oriels (çıkma), and wide eaves and rows of tall windows define the facade. Sedad Hakkı Eldem systematised this typology with sofa plan types and a grid module and carried it into the concrete era.",
   "principles": [
    "The plan is built around the sofa: a shared hall with independent rooms",
    "Each room is a complete living unit: sitting, sleeping, built-in cupboards",
    "Ground floor masonry and closed, upper floor timber and open",
    "The oriel turns the room toward the street, the view and the sun",
    "The window rhythm gives the module: dense, tall, evenly spaced",
    "Wide eaves cut sun and rain"
   ],
   "plan": [
    "Outer sofa (dış sofa): hall along one side, open to the yard; one row of rooms",
    "Inner sofa (iç sofa): hall between two rows of rooms, windows at both ends",
    "Central sofa (orta sofa): hall at the centre, rooms at the four corners, eyvans between",
    "Rooms about 4 x 4 to 5 x 5 m; corner rooms get windows on two sides",
    "Stairs rise from the ground-floor hall to the sofa; ground floor holds hall, stable and storage",
    "The plan sits on a grid derived from the window + post module (about 1.0-1.2 m)"
   ],
   "structure": [
    "Ground floor: 50-70 cm stone masonry walls",
    "Upper floor: timber frame, posts 10 x 10-12 x 12 cm at 0.6-1.2 m; lath-and-plaster or mud-brick infill",
    "Oriel: floor joists cantilever 60-120 cm, with diagonal brackets below",
    "Storey height: ground 2.5-3.5 m, upper 2.8-3.2 m",
    "In the Eldem line a concrete frame follows the same grid, columns between windows"
   ],
   "massing": [
    "A simple rectangular body enriched by oriels upstairs",
    "Upper floor wider than the ground floor: rooms that overhang the street",
    "A hip roof covers the whole mass like a single hat"
   ],
   "facade": [
    "Tall windows (about 0.7 x 1.6 m), closely spaced, a continuous band in each room",
    "Lower windows close to the floor (sill 40-50 cm), small clerestory windows above",
    "Timber lattice screens and shutters",
    "Facade grid: posts between windows, a constant rhythm"
   ],
   "materials": [
    "Stone or rubble ground floor, lime mortar",
    "Timber frame, lath-and-plaster, white limewash",
    "Turkish (pan) roof tiles, timber-lined eaves soffit",
    "In the Eldem line: concrete + render + timber window frames and tiles"
   ],
   "roof": [
    "Hip roof, 30-35 degrees, pan tiles",
    "Eaves 80-150 cm, timber-lined underneath"
   ],
   "numbers": [
    "Room: 4 x 4 to 5 x 5 m",
    "Sofa width: 3-5 m",
    "Oriel: 60-120 cm",
    "Eaves: 80-150 cm",
    "Window: about 0.7 x 1.6 m, sill 40-50 cm",
    "Roof pitch: 30-35 degrees"
   ],
   "in_tool": [
    "Terrain and Plot: a sloping street plot; front facade on the street line",
    "Axis: grid from a 1.2 m window module; room axes at 4.8 m (4 modules)",
    "Wall: ground floor outer 25 cm (for masonry thickness use Rectangle + Push-pull to 60 cm); hall and storage",
    "Add storey: 3 m upper floor; choose a sofa type, for example inner sofa: a 4 m hall between two rows of rooms",
    "Wall: push the upper outer wall 90 cm out on the street side (oriel); add cantilever beams below with Structure",
    "Room: name rooms and sofa; check that room net areas are 16-25 m2",
    "Library: 70 x 160 cm windows, sill 45 cm; Copy x5 and Make twins for one window type",
    "Stairs: straight stair from the ground-floor hall to the sofa, from storey height",
    "Roof: hip, 33 degrees, overhang 120 cm",
    "Sheet: plan, street elevation and maquette showing the eaves shadow"
   ],
   "checks": [
    "Does the sofa type read, and does every room open onto the sofa?",
    "Does the oriel project past the ground-floor wall and sit on cantilevers?",
    "Are windows evenly spaced, with no post or column running through a window?",
    "Are eaves and roof pitch in the typical range?",
    "Do room sizes fit the module?"
   ],
   "avoid": [
    "Linking rooms with a corridor: the sofa is a living space, not a corridor",
    "Small, scattered windows",
    "Gable or flat roofs, eaves cut short",
    "Oriels left floating with no structure"
   ]
  }
 }
];
