// 3d.compu.tr: what a thing is ("Nedir? / What is it?"). Every object has a kind; the kind gives it
// a default name, says what can attach to it and how its copies behave when one is changed.
//   guest:     sits in a host (a wall) and opens it
//   container: holds other objects (an assembly, a storey)
//   together:  a change to one copy changes all of them by default (placed things: a window, a chair)
//   host:      may take guests (windows, doors, openings)
export const KINDS = {
  shape:     { tr: "Genel", en: "Shape", host: true },
  wall:      { tr: "Duvar", en: "Wall", host: true },
  slab:      { tr: "Döşeme", en: "Slab", host: true },
  roof:      { tr: "Çatı", en: "Roof", host: true },
  column:    { tr: "Kolon", en: "Column", together: true },
  beam:      { tr: "Kiriş", en: "Beam", together: true },
  foundation: { tr: "Temel", en: "Foundation" },
  rebar:     { tr: "Filiz", en: "Starter bars", together: true },
  lintel:    { tr: "Lento / hatıl", en: "Lintel / tie band" },
  layer:     { tr: "Döşeme katmanı", en: "Floor layer", together: true },
  roofpart:  { tr: "Çatı elemanı", en: "Roof member", together: true },
  railing:   { tr: "Korkuluk", en: "Railing", together: true },
  stairs:    { tr: "Merdiven", en: "Stairs", together: true },
  window:    { tr: "Pencere", en: "Window", guest: true, together: true },
  door:      { tr: "Kapı", en: "Door", guest: true, together: true },
  opening:   { tr: "Açıklık", en: "Opening", guest: true, together: true },
  room:      { tr: "Mahal", en: "Room" },
  furniture: { tr: "Mobilya", en: "Furniture", together: true },
  plant:     { tr: "Bitki", en: "Plant", together: true },
  terrain:   { tr: "Arazi yüzeyi", en: "Terrain", host: true },
  guide:     { tr: "Çizgi", en: "Line" },
  parcel:    { tr: "Parsel", en: "Plot" },
  underlay:  { tr: "Altlık", en: "Underlay" },
  assembly:  { tr: "Grup", en: "Group", container: true, together: true },
  storey:    { tr: "Kat", en: "Storey", container: true },
  building:  { tr: "Bina", en: "Building", container: true },
};
export const kindOf = (k) => (k in KINDS ? k : "shape");
export const label = (k, ui) => KINDS[kindOf(k)][ui === "en" ? "en" : "tr"];
// the kinds a reader may pick for a thing (containers come from their own commands)
export const PICKABLE = ["shape", "wall", "slab", "roof", "column", "beam", "stairs", "room", "furniture", "plant", "terrain", "guide"];
// a kind named in a check, in English or Turkish ("Pencere", "window", "KAPI")
export function kindByName(name) {
  const n = String(name).trim().toLocaleLowerCase("tr");
  for (const [k, v] of Object.entries(KINDS)) {
    if (k === n || v.tr.toLocaleLowerCase("tr") === n || v.en.toLowerCase() === n.toLowerCase()) return k;
  }
  // older names (of kinds before the words were settled, of library items)
  return { mekan: "room", biçim: "shape", "boşluk": "opening", "takım": "assembly", assembly: "assembly", "kılavuz": "guide", guide: "guide",
    table: "furniture", chair: "furniture", sofa: "furniture", bed: "furniture", wardrobe: "furniture", shelf: "furniture", counter: "furniture", table: "furniture", chair: "furniture", sofa: "furniture", bed: "furniture", wardrobe: "furniture", shelf: "furniture", counter: "furniture",
    masa: "furniture", sandalye: "furniture", koltuk: "furniture", yatak: "furniture", dolap: "furniture", kitaplık: "furniture", tezgah: "furniture" }[n] || null;
}
// the kind a library item is
export const LIB_KIND = { window: "window", door: "door", table: "furniture", chair: "furniture", sofa: "furniture", bed: "furniture", wardrobe: "furniture",
  shelf: "furniture", counter: "furniture", stairs: "stairs", plant: "plant", tree: "plant", shrub: "plant",
  wc: "furniture", basin: "furniture", shower: "furniture", bath: "furniture", sink: "furniture", hob: "furniture" };
