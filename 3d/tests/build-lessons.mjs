// node 3d/tests/build-lessons.mjs: writes 3d/tests/dersler.html, the first lesson track (8 steps),
// as a site that embeds 3d.compu.tr would show it. Each step's scene is the one the previous step
// ends with, worked out here with the tool's own mesh code (so a step starts where the last ended),
// and its checks are computed the same way (a volume after a boolean, for instance).
import * as M from "../public/core/mesh.js";
import * as SC from "../public/app/scene.js";
import { boolean, splitFace, punchThrough } from "../public/core/boolean.js";
import { writeFileSync } from "node:fs";

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const json = (o) => JSON.stringify(o);
const r3 = (x) => Math.round(x * 1000) / 1000;

const blue = { name: "Kutu", box: [2, 2, 2], color: "#4f7cff" };
const red = { name: "Kırmızı kutu", box: [2, 2, 2], at: [4, 0, 0], color: "#e5533d" };
// step 4's end: red at x = 6, turned 45°, 4 cm tall
const redDone = { name: "Kırmızı kutu", box: [2, 2, 4], at: [6, 0, 0], rot: [0, 0, 45], color: "#e5533d" };
// step 6's start: the blue box pulled to 3 cm; its end: inset 0.3, inner face up 1
const b3 = M.box(2, 2, 3);
const b6 = M.extrude(M.inset(b3, 1, 0.3), 1, 1);
const tiered = { name: "Kutu", color: "#4f7cff", mesh: M.toJSON(b6) };
// step 7: a cylinder through it; the volume after the difference
const hole = { name: "Delik", cylinder: [0.5, 6], at: [0, 0, -1], color: "#f2a516" };
const s7 = SC.parse({ objects: [tiered, hole] });
const cut = await boolean("difference", s7.objects.map(SC.worldMesh));
const v7 = r3(M.volume(cut));

const steps = [
  {
    h: "1. Etrafa bakmak", title: "Etrafa bakmak", tools: "select",
    intro: "3B bir sahnede önce bakmayı öğrenirsiniz. Boş bir yere basılı tutup sürükleyince görünüm döner. Sağ tuşla ya da Shift ile sürükleyince kayar. Fare tekerleğiyle ya da iki parmakla yaklaşıp uzaklaşırsınız.",
    scene: { objects: [blue] },
    task: "Görünümü sürükleyerek döndürün. Sonra sağ üstteki Üst, Ön ve Yan düğmeleriyle kutuya üç yönden bakın.",
    check: "views = top, front, right",
    after: ["<b>Üst</b>, <b>Ön</b> ve <b>Yan</b> görünümler ortografiktir: uzaklık hissi yoktur, ölçüler bozulmadan görünür. Bir çizim masasındaki görünüşler gibi düşünün.", "<b>Perspektif</b> göze gerçek gibi görünen görünümdür. Ortografik bir görünümü sürükleyip çevirdiğinizde araç kendiliğinden perspektife döner.", "Blender'da aynı görünümler sayısal tuş takımındadır (1 ön, 3 yan, 7 üst). SketchUp'ta Camera menüsündedir."],
  },
  {
    h: "2. Seçmek", title: "Seçmek", tools: "select",
    intro: "Tek değişiklik: sahneye ikinci bir kutu geldi. Bir araç her zaman seçili olan şeye uygulanır, bu yüzden önce seçmeyi öğrenelim.",
    scene: { objects: [blue, red] },
    task: "Kırmızı kutuya tıklayarak onu seçin.",
    check: "selected = Kırmızı kutu",
    after: ["Seçili nesnenin kenarları turuncu olur; sağdaki panelde adı ve ölçüleri görünür.", "<b>Shift</b> ile tıklarsanız seçime ekler, boş yere tıklarsanız seçimi kaldırırsınız.", "Sol üstteki <b>Nesne, Yüz, Kenar, Nokta</b> düğmeleri neyin seçileceğini belirler. Bu adımda Nesne kipindesiniz."],
  },
  {
    h: "3. Tam değerle taşımak", title: "Taşımak", tools: "move",
    intro: "Tek değişiklik: Taşı aracı açıldı. Gözle sürüklemek kolaydır ama tam ölçü vermez; tam değeri yazarak veririz.",
    scene: { objects: [blue, red] },
    task: "Kırmızı kutuyu x = 6 noktasına taşıyın. Kutuyu seçin, M'ye basın, X'e basarak yönü X eksenine kilitleyin, 2 yazıp Enter'a basın.",
    check: "position(Kırmızı kutu) = 6, 0, 0",
    after: ["Taşırken yazdığınız sayı alttaki <b>Değer</b> kutusuna gider; Enter ile uygulanır.", "Okları sürüklemek de olur: kutu 0,5 cm'lik ızgara adımlarına yakalanır. Sağdaki panelde Konum'a doğrudan 6 yazmak da aynı sonucu verir.", "Blender'da aynı iş G, X, 2, Enter ile yapılır. SketchUp'ta Move (M), yön ve sayı ile."],
  },
  {
    h: "4. Döndürmek ve ölçeklemek", title: "Döndürmek ve ölçeklemek", tools: "move rotate scale",
    intro: "Tek değişiklik: Döndür ve Ölçekle araçları açıldı. Kırmızı kutu bir önceki adımda bıraktığınız yerde, x = 6'da.",
    scene: { objects: [blue, { ...red, at: [6, 0, 0] }] },
    task: "Kırmızı kutuyu Z ekseni etrafında 45° döndürün ve yüksekliğini 4 cm yapın. Tam değerleri sağdaki panele yazabilirsiniz: Dönme Z = 45, Boyut Z = 4.",
    check: "rotation(Kırmızı kutu) = 0, 0, 45\nheight(Kırmızı kutu) = 4",
    after: ["Döndür aracının halkaları 15°'lik adımlarla döner; 45° üç adımdır.", "Boyut alanında X genişlik, Y derinlik, Z yüksekliktir. Bir boyutu değiştirmek nesneyi yalnızca o yönde büyütür.", "Blender'da R döndürür, S ölçekler. SketchUp'ta Rotate (Q) ve Scale (S) araçlarıdır."],
  },
  {
    h: "5. Çek-it (push/pull)", title: "Çek-it", tools: "pushpull",
    intro: "Tek değişiklik: Çek-it aracı açıldı. Bu araç bir yüzü kendi doğrultusunda iter ya da çeker. 3B modellemenin en çok kullanılan hareketlerinden biridir.",
    scene: { objects: [blue, redDone] },
    task: "Çek-it aracıyla mavi kutunun üst yüzünü 1 cm yukarı çekin: kutunun yüksekliği 3 cm olsun.",
    check: "height(Kutu) = 3\nfaces(Kutu) = 6",
    after: ["Kutunun yan yüzleri çekme yönüne paralel olduğu için yeni yüz oluşmaz: kutu sadece uzar ve yine 6 yüzlüdür.", "Yüze tıklayıp bırakırsanız araç farenizi izler; ikinci tıklamada biter. Bu sırada 1 yazıp Enter'a basmak tam 1 cm çeker. Eksi bir sayı yüzü içeri iter.", "SketchUp'ta bu aracın adı Push/Pull (P), Rhino 8'de PushPull'dur. Blender'da en yakını Extrude Manifold aracıdır."],
  },
  {
    h: "6. İçe kopyala ve uzat", title: "Inset ve extrude", tools: "pushpull extrude inset",
    intro: "Tek değişiklik: İçe kopyala (inset) ve Uzat (extrude) araçları açıldı. Mavi kutu artık 3 cm yüksekliğinde. Kırmızı kutuyu bu ve sonraki adımlarda sahneden çıkardık.",
    scene: { objects: [{ name: "Kutu", box: [2, 2, 3], color: "#4f7cff" }] },
    task: "Üst yüze 0,3 cm inset yapın, sonra ortadaki yeni yüzü Uzat ile 1 cm yukarı çıkarın.",
    check: "faces(Kutu) = 14\nheight(Kutu) = 4",
    after: ["Inset yüzün içine, her kenardan aynı uzaklıkta küçük bir kopya çizer ve aralarını 4 yeni yüzle doldurur: 6 + 4 = 10 yüz.", "Uzat, yüzün bir kopyasını dışarı çıkarır ve kenarlarını 4 yeni yan yüzle bağlar: 10 + 4 = 14 yüz.", "Blender'da inset I, extrude E tuşudur; ikisinin adı da aynıdır."],
  },
  {
    h: "7. Boolean: delik açmak", title: "Boolean", tools: "difference union",
    intro: "Tek değişiklik: sahneye kutunun içinden geçen bir silindir geldi. Boolean işlemleri iki gövdeyi birleştirir ya da birinden ötekini oyar.",
    scene: { objects: [tiered, hole] },
    task: "Önce kutuyu, sonra Shift ile tıklayarak silindiri seçin ve Çıkar'a basın: kutunun ortasından bir delik geçsin.",
    check: `count = 1\nmade(Kutu) = difference\nvolume(Kutu) = ${v7} ± 0.05`,
    after: ["Çıkar, ilk seçilen nesneden ötekileri oyar. Seçim sırasını tersine çevirirseniz silindirden kutu oyulur.", "Sonuçtaki üst yüz tek bir delikli yüzdür; delik duvarları silindirin yüzleridir.", "Blender'da bu iş Boolean değiştiricisiyle, SketchUp Pro'da Solid Tools ile, Rhino'da BooleanDifference ile yapılır."],
  },
  {
    h: "8. Küçük proje: telefon standı", title: "Telefon standı", tools: "",
    intro: "Son adımda bütün araçlar açık. Hazır bir taban plakasından bir telefon standı yapacaksınız. Bitince 3B yazıcıda basılabilir bir STL dosyası indireceksiniz.",
    scene: { objects: [{ name: "Taban", box: [8, 7, 1], color: "#2fae6a" }] },
    task: "Tabanın arka kenarına 8 × 1 × 8 cm'lik bir sırt koyun ve onu X ekseni etrafında 15° arkaya yatırın. Ön kenara 8 × 1 × 1,5 cm'lik bir tırnak ekleyin. Üç parçayı Birleştir ile tek gövde yapın ve STL indirin.",
    check: "count = 1\nwidth(*) = 8 ± 0.1\nheight(*) >= 7\nclosed(*) = yes\nexported = stl",
    after: ["Kutu ekleyin, Boyut alanına 8, 1, 8 yazın, Konum ile tabanın arkasına oturtun. Taşırken kutuyu tutup sürüklerseniz tabanın köşelerine yakalanır.", "Parçalar birbirine biraz gömülü olmalı: Birleştir, değen ya da kesişen gövdeleri tek gövde yapar.", "STL dosyası milimetre cinsindendir: 8 cm genişlik dilimleyicide 80 mm görünür."],
  },
];


// ---------- the architecture track (metres) ----------
// a scene in metres from objects made in centimetres (the tool's inside unit)
const inM = (objs) => SC.toJSON({ unit: "m", objects: objs.map((o, i) => ({ id: "x" + i, rot: [0, 0, 0], made: "", type: "t" + i, parent: "", kind: "shape", color: "#9aa1ad", ...o })) });
const faceWhere = (m, n, coord, val) => m.f.findIndex((f, i) => M.dot(M.faceNormal(m, i), n) > 0.99 && Math.abs(m.v[f[0][0]][coord] - val) < 1e-6);
// the room: 5 x 4 m, 2,8 m high, walls 0,2 m (local: centred on x and y, standing on z = 0)
const box = M.box(500, 400, 280);
let walls = M.pushPull(M.inset(box, 1, 20), 1, -280).mesh;
walls = await punchThrough(walls, 1);
const vWalls = r3(M.volume(walls) / 1e6);
// the door: 0,9 x 2,1 m in the front wall (y = -200), from x = 1 m (world), on the floor
let r = await splitFace(walls, faceWhere(walls, [0, -1, 0], 1, -200), [[-150, -200, 0], [-60, -200, 0], [-60, -200, 210], [-150, -200, 210]]);
let withDoor = await punchThrough(M.pushPull(r.mesh, r.inside[0], -20).mesh, r.inside[0]);
const vDoor = r3(M.volume(withDoor) / 1e6);
// the window: 1,2 x 1,2 m in the right wall (x = 250), 0,9 m above the floor
r = await splitFace(withDoor, faceWhere(withDoor, [1, 0, 0], 0, 250), [[250, -60, 90], [250, 60, 90], [250, 60, 210], [250, -60, 210]]);
const withWindow = await punchThrough(M.pushPull(r.mesh, r.inside[0], -20).mesh, r.inside[0]);
const vWindow = r3(M.volume(withWindow) / 1e6);
const room = (mesh) => ({ name: "Oda", kind: "wall", color: "#d9cbb5", pos: [250, 200, 0], mesh });
const plane = { name: "Zemin", color: "#d9cbb5", pos: [250, 200, 0], mesh: M.plane(500, 400) };
const column = { name: "Kolon", color: "#8a8f99", pos: [100, -100, 0], mesh: M.cylinder(15, 280, 24) };
// a broken piece of wall: no top, and its front split in two (as a model from elsewhere often is)
let piece = M.deleteFaces(M.box(200, 20, 280), [1]);
piece = (await splitFace(piece, faceWhere(piece, [0, -1, 0], 1, -10), [[-100, -10, 0], [0, -10, 0], [0, -10, 280], [-100, -10, 280]])).mesh;

const arch = [
  {
    h: "1. Zemini çizmek", title: "Zemin", tools: "rect",
    intro: "Bir mimari model çoğu zaman bir planla başlar. Birim bu sayfada metre: yazdığınız her sayı metredir, isterseniz birimini de yazabilirsiniz (\"450 cm\").",
    scene: inM([]),
    task: "Dikdörtgen aracıyla yere 5 m × 4 m'lik bir zemin çizin. İlk köşeye tıklayın, sonra 5x4 yazıp Enter'a basın.",
    check: "count = 1\nwidth(*) = 5\ndepth(*) = 4\nfaces(*) = 1",
    after: ["Dikdörtgen aracı yere çizince tek yüzlü bir nesne yapar. Boyutları fareyle çizerken pencerenin altındaki <b>Değer</b> kutusu gösterir.", "SketchUp'ta aynı araç Rectangle (R), Rhino'da Rectangle komutudur. Burada da kısayolu R'dir."],
  },
  {
    h: "2. Duvar yüksekliği", title: "Hacim", tools: "pushpull",
    intro: "Tek değişiklik: Çek-it aracı açıldı. Yerdeki zemin yukarı çekilince bir hacim olur.",
    scene: inM([plane]),
    task: "Zemini Çek-it ile 2,8 m yukarı çekin: zemine tıklayın, 2,8 yazıp Enter'a basın.",
    check: "height(*) = 2.8\nfaces(*) = 6\nclosed(*) = yes",
    after: ["Tek başına duran bir yüz çekilince altı da kapanır: sonuç kapalı bir gövdedir.", "SketchUp'ta Push/Pull, Rhino 8'de PushPull, Blender'da Extrude Manifold aynı işi yapar."],
  },
  {
    h: "3. Duvar kalınlığı", title: "Duvarlar", tools: "inset pushpull",
    intro: "Tek değişiklik: İçe kopyala (inset) açıldı. Duvarlar bir hacmin içi boşaltılarak yapılır.",
    scene: inM([room(M.box(500, 400, 280))]),
    task: "Üst yüze 0,2 m inset yapın; sonra ortadaki iç yüzü Çek-it ile 2,8 m aşağı itin. Yüz zeminden çıkınca içi boşalır, geriye 20 cm'lik duvarlar kalır.",
    check: `volume(Oda) = ${vWalls}\nclosed(Oda) = yes\nheight(Oda) = 2.8`,
    after: ["Bir yüzü öbür tarafa kadar itmek orada bir açıklık açar: iç yüz ile alt yüz buluşur ve ikisi de kalkar.", "Fareyle iterken yüz arka tarafa yaklaşınca <b>Arka yüz: delip geç</b> yazısı çıkar ve oraya yakalanır.", "SketchUp'ta duvar kalınlığı için Offset (F) aracı kullanılır; inset aynı işi yapar."],
  },
  {
    h: "4. Kapı açmak", title: "Kapı", tools: "rect pushpull measure",
    intro: "Tek değişiklik: duvarlar hazır. Açıklıklar duvarın yüzüne çizilip içeri itilerek açılır.",
    scene: inM([room(walls)]),
    task: "Ön duvara, yere değen 0,9 m × 2,1 m'lik bir kapı dikdörtgeni çizin ve 0,2 m içeri iterek duvardan geçirin.",
    check: `volume(Oda) = ${vDoor}\nclosed(Oda) = yes`,
    after: ["Bir yüzün üzerine çizilen dikdörtgen o yüzü böler: duvarın yüzü ikiye ayrılır.", "Kapı duvarın alt kenarına değdiğinde araç alt yüzü de doğru böler; gövde kapalı kalır.", "SketchUp'ta bu iş için Eneroth Openings gibi eklentiler kurulur; burada yerleşiktir."],
  },
  {
    h: "5. Pencere açmak", title: "Pencere", tools: "rect pushpull measure",
    intro: "Tek değişiklik: kapı açıldı. Pencere de aynı yolla açılır, yalnızca yerden yüksektedir.",
    scene: inM([room(withDoor)]),
    task: "Sağ duvara 1,2 m × 1,2 m'lik bir pencere çizin (alt kenarı yerden 0,9 m yukarıda) ve duvardan geçirin. Yüksekliği Ölç aracıyla kontrol edebilirsiniz.",
    check: `volume(Oda) = ${vWindow}\nclosed(Oda) = yes`,
    after: ["Dikdörtgenin ilk köşesini duvarın alt kenarından 0,9 m yukarı koymak için önce bir kenar noktasına yakalayıp sonra sayı yazabilirsiniz; ya da çizip Taşı ile yerine götürebilirsiniz.", "Kontrol, odanın hacmine bakar: pencere tam 1,2 × 1,2 m ise hacim tutar."],
  },
  {
    h: "6. Kolonlar: eşler ve dizi", title: "Kolonlar", tools: "select move duplicate",
    intro: "Tek değişiklik: odanın önüne bir kolon geldi. Bir şeyin kopyası her zaman onun eşidir: biçimi birinde değişince araç sorar, hepsi mi değişsin, yalnız bu mu?",
    scene: inM([room(withWindow), { ...column, kind: "column" }]),
    task: "Kolonu seçip Kopyala'ya basın, kopyayı X yönünde 1,2 m taşıyın (M, X, 1,2, Enter) ve x3 yazıp Enter'a basın: toplam 4 kolon.",
    check: "twins(Kolon) = 4\ncount(Kolon) = 4",
    after: ["Kopya taşındıktan sonra \"x3\" aynı aralıkla iki kopya daha yapar, \"/3\" ise aradaki mesafeyi üçe böler.", "Kolonlardan birinin üst yüzünü çekerseniz panel sorar: Hepsi ya da Yalnız bu. Kolon gibi yerleştirilen şeylerde Hepsi önce seçilidir; dördü birden uzar.", "SketchUp'taki grup ve bileşen ayrımı burada yok: her kopya eştir, karar biçim değiştiği anda verilir."],
  },
  {
    h: "7. Gövde denetimi ve temizlik", title: "Onarım", tools: "select repair cleanup",
    intro: "Başka programlardan gelen ya da hızlı çizilen modellerde delikler ve gereksiz bölünmüş yüzler olur. Kapalı olmayan bir gövde 3B baskıya ve boolean'a girmez.",
    scene: inM([{ name: "Parça", color: "#d9cbb5", pos: [0, 0, 0], mesh: piece }]),
    task: "Duvar parçasını seçin: açık kenarları kırmızı görünür. Gövdeyi onar ile üstünü kapatın, sonra Temizle ile ön yüzdeki gereksiz bölmeyi kaldırın.",
    check: "closed(Parça) = yes\nfaces(Parça) = 6",
    after: ["SketchUp kullanıcıları bu işler için Solid Inspector ve CleanUp eklentilerini kurar; burada ikisi de yerleşiktir.", "Sağdaki panel her nesnenin kapalı gövde olup olmadığını ve kaç açık kenarı olduğunu söyler."],
  },
];

function render({ file, title, h1, lead, steps: list }) {
  const blocks = list.map((st, i) => `
<section class="step" id="adim-${i + 1}">
  <h2>${esc(st.h)} <span class="state" data-for="${i + 1}" aria-live="polite"></span></h2>
  <p>${esc(st.intro)}</p>
  <div class="compu3d" data-ui="tr" data-title="${esc(st.title)}"${st.tools ? ` data-tools="${esc(st.tools)}"` : ""} data-task="${esc(st.task)}" data-step="${i + 1}">
    <script type="application/json" data-scene>${json(st.scene)}</script>
    <pre data-check>${esc(st.check)}</pre>
  </div>
  <ul>${st.after.map(a => `<li>${a}</li>`).join("")}</ul>
</section>`).join("\n");
  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
body { margin: 0; font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1b1f27; background: #fff; }
main { max-width: 860px; margin: 0 auto; padding: 24px 20px 80px; }
h1 { font-size: 30px; margin: 10px 0 6px; }
h2 { font-size: 21px; margin: 40px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #e3e6eb; display: flex; align-items: center; gap: 10px; }
.state { font-size: 13px; font-weight: 600; padding: 1px 9px; border-radius: 99px; }
.state.ok { background: #e5f6ea; color: #157f3b; }
.lead { color: #475467; }
.progress { display: flex; gap: 6px; flex-wrap: wrap; margin: 14px 0; padding: 0; list-style: none; }
.progress li a { display: inline-block; padding: 2px 10px; border: 1px solid #d0d5dd; border-radius: 99px; color: inherit; text-decoration: none; font-size: 14px; }
.progress li.ok a { background: #e5f6ea; border-color: #7fcf9a; color: #157f3b; }
ul { padding-left: 22px; } li { margin: 4px 0; }
.note { background: #f4f8fb; border: 1px solid #9db4c8; border-radius: 6px; padding: 10px 14px; }
</style>
</head>
<body>
<main>
<h1>${esc(h1)}</h1>
<p class="lead">${lead}</p>
<div class="note">Araçların ne yaptığını görmek için düğmelerin üzerine gelin ya da dokunun: her düğme kendini bir ipucuyla anlatır. Takıldığınızda sahneyi <b>3d.compu.tr'de aç</b> bağlantısıyla tam ekranda açabilirsiniz.</div>
<ol class="progress">${list.map((st, i) => `<li data-for="${i + 1}"><a href="#adim-${i + 1}">${i + 1}. ${esc(st.title)}</a></li>`).join("")}</ol>
${blocks}
</main>
<script>
// the step's state from the frame's checks (compu3d:check on the block)
document.addEventListener("compu3d:check", function (e) {
  var n = e.target.getAttribute("data-step"), ok = e.detail.ok;
  document.querySelectorAll('[data-for="' + n + '"]').forEach(function (el) {
    el.classList.toggle("ok", ok);
    if (el.classList.contains("state")) el.textContent = ok ? "✓ Tamamlandı" : "";
  });
});
</script>
<script>
// the tool: 3d.compu.tr, or the local one (?origin=http://localhost:8095)
(function () {
  var o = new URLSearchParams(location.search).get("origin") || (location.hostname === "localhost" ? "http://localhost:8095" : "https://3d.compu.tr");
  var s = document.createElement("script");
  s.src = o + "/embed.js"; s.async = true; s.crossOrigin = "anonymous";
  document.head.appendChild(s);
})();
</script>
</body>
</html>
`;
  writeFileSync(new URL("./" + file, import.meta.url), html);
}
render({ file: "dersler.html", title: "3B modellemenin temelleri · deneme sayfası", h1: "3B modellemenin temelleri", steps,
  lead: "Hiç 3B modelleme yapmamış olanlar için sekiz kısa adım. Her adımın sahnesi sayfanın içinde çalışır ve bir önceki adımın bittiği yerden başlar. Görevi bitirdiğinizde sahnenin üstündeki şerit yeşile döner; <b>Kontrol et</b> düğmesi neyin eksik olduğunu söyler." });
render({ file: "mimari.html", title: "Mimari modellemeye giriş · deneme sayfası", h1: "Mimari modellemeye giriş", steps: arch,
  lead: "Bir zemin planından duvarları, kapı ve pencere açıklıklarını, tekrar eden kolonları kuran yedi adım. Birim metredir. Her adım bir öncekinin bittiği yerden başlar; görev bitince sahnenin üstündeki şerit yeşile döner." });
console.log("dersler.html: " + steps.length + " steps; step 7 volume " + v7);
console.log("mimari.html: " + arch.length + " steps; volumes " + [vWalls, vDoor, vWindow].join(", "));
