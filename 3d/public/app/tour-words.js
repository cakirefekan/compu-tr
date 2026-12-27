// 3d.compu.tr: the words of the first-visit tour (tour.js), one table per language, keyed by its code (the
// <html lang> of the page: "tr", "en"). Every table has the same keys (tests/tour.test.mjs checks it).
// A table is shown only in a language the tool itself speaks (strings.js S, main.js's choice of <html lang>, the
// settings' list): a new language of the tool brings one table here too, and tests/tour.test.mjs checks that the
// tour has exactly the tool's languages. A table: its code, _meta {name, dir}, and every key below.
//   _meta.name   the language's own name, for the language list on the first card
//   _meta.dir    "ltr" or "rtl": the card lays out right to left with "rtl" (CSS logical properties)
//   {x}          a placeholder, filled as everywhere in the tool ("{i} / {n}", "{key}")
//   {one, other} a plural, chosen with Intl.PluralRules of that language (few, many, two, zero may be added)
//   **x**        the name of a control, shown in bold (Yeni bina kur), so it does not read as an instruction
// A key missing in a table is taken from en, then from tr. Text may be longer in another language: the card
// wraps and grows (tests/bench/tourcheck.mjs: every string 60 % longer).
// Words of the tool's own controls are written as the tool writes them (Yeni bina kur, Özellikler, Denetim).
export const TOUR = {
  tr: {
    _meta: { name: "Türkçe", dir: "ltr" },
    label: "Tanıtım turu", dialog: "Tanıtım turu: {t}", next: "İleri", back: "Geri", skip: "Atla", done: "Bitti", close: "Turu kapat",
    count: "{i} / {n}", step_of: "Adım {i} / {n}", length: { other: "{n} adım, bir dakika kadar" }, lang: "Dil",
    more: "tur tanıtım tanitim tutorial tour rehber başlangıç ilk kez yardım nasıl kullanılır",
    welcome_t: "3d.compu.tr'ye hoş geldiniz",
    welcome_b: "Binayı 3B modelleyin; plan, pafta (PDF), imar denetimi, listeler ve yapım videosu modelden çıksın. Hesap yok: işiniz bu tarayıcıda kalır.",
    start_t: "Buradan başlayın",
    start_b: "**Yeni bina kur** bir form açar: kat sayısını, aksları ve kolonları yazarsınız, hepsi tek adımda kurulur. **Boş çizim**, **Çizimden başla** ve **Örnek ev** de burada.",
    file_t: "Projenin dosyası",
    file_b: "**Yeni proje**, **Aç**, **Dosyaya indir** ve **Bağlantıyı kopyala** proje adının yanındaki bu menüde.",
    tools_t: "Araçlar",
    tools_b: "**Duvar**, **Kapı**, **Pencere**, **Çatı**, **Merdiven**… Bir araç seçin: ne yapacağınızı alttaki durum satırı söyler.",
    tools_phone_b: "**Duvar**, **Kapı**, **Pencere**, **Çatı**… bu sekmeden açılır. Ne yapacağınızı alttaki satır söyler.",
    views_t: "Plan ve 3B",
    views_b: "**Plan** ile **Perspektif** arasında buradan geçin. Plandaki kat düğmeleri o kata girer.",
    views_plain_b: "**Plan** ile **Perspektif** arasında buradan geçin. Katlar varsa **Plan**'da her kat için bir düğme çıkar: o kata girer.",
    panel_t: "Seçin, değiştirin",
    panel_b: "Bir nesneye tıklayın: ölçüsü, tipi ve malzemesi sağdaki **Özellikler**'de değişir. Üstteki **Ağaç** katları ve nesneleri listeler.",
    panel_phone_b: "Bir nesneye dokunun, sonra **Özellikler**'i açın: ölçüsü ve tipi orada değişir.",
    route_t: "Proje'den Teslim'e",
    route_b: "İşin sırası bu adımlardır; her biri çizimin yanında bir panel açar. **Denetim** imarı ve kuralları ölçer. Planların PDF'i **Pafta**'dadır (önce **Takımı oluştur**); **Teslim** DXF, IFC, klasör ve video verir.",
    route_menu_b: "İşin sırası bu menüdeki adımlardır; her biri çizimin yanında bir panel açar. **Denetim** imarı ve kuralları ölçer. Planların PDF'i **Pafta**'dadır (önce **Takımı oluştur**); **Teslim** DXF, IFC, klasör ve video verir.",
    route_phone_b: "İşin sırası **Adımlar** sekmesindedir: Proje'den Teslim'e. **Denetim** imarı ölçer. Planların PDF'i **Pafta**'dadır (önce **Takımı oluştur**); **Teslim** DXF, IFC ve video verir.",
    help_t: "Yardım burada",
    help_b: "**Kısayollar**, **Komut ara** ({key}) ve bu tur **?** menüsünde. İsterseniz şimdi başlayın:",
    help_alone_b: "**Kısayollar**, **Komut ara** ({key}) ve bu tur **Yardım** menüsünde. İsterseniz şimdi başlayın:",
    help_touch_b: "**Komut ara** ve bu tur **?** menüsünde. İsterseniz şimdi başlayın:",
    skipped: "Tanıtım turu istediğiniz zaman ? menüsünde.", skipped_alone: "Tanıtım turu istediğiniz zaman Yardım menüsünde.",
    go_example: "Örnek evi aç", go_setup: "Yeni bina kur",
    chip: "Tanıtım turu", chip_tip: "Aracı bir dakikada tanıyın", chip_close: "Tanıtım turu önerisini kapat",
  },
  en: {
    _meta: { name: "English", dir: "ltr" },
    label: "Guided tour", dialog: "Guided tour: {t}", next: "Next", back: "Back", skip: "Skip", done: "Done", close: "Close the tour",
    count: "{i} / {n}", step_of: "Step {i} of {n}", length: { one: "{n} step, about a minute", other: "{n} steps, about a minute" }, lang: "Language",
    more: "tour tutorial guide onboarding intro start first time help how to tur tanıtım",
    welcome_t: "Welcome to 3d.compu.tr",
    welcome_b: "Model a building in 3D and get its plans, sheets (PDF), zoning check, lists and construction video from the model. No account: your work stays in this browser.",
    start_t: "Start here",
    start_b: "**Set up a building** opens a form: you enter the number of storeys, the grid and the columns, and they are built in one step. **Empty drawing**, **Start from a drawing** and the **Example house** are here too.",
    file_t: "The project's file",
    file_b: "**New project**, **Open**, **Download file** and **Copy the link** are in this menu next to the project's name.",
    tools_t: "Tools",
    tools_b: "**Wall**, **Door**, **Window**, **Roof**, **Stairs**… Pick a tool: the status line at the bottom says what to do next.",
    tools_phone_b: "**Wall**, **Door**, **Window**, **Roof**… open from this tab. The line at the bottom says what to do next.",
    views_t: "Plan and 3D",
    views_b: "Switch between **Plan** and **Perspective** here. In the plan, a storey's button takes you into that storey.",
    views_plain_b: "Switch between **Plan** and **Perspective** here. When there are storeys, **Plan** shows a button for each: it takes you into that storey.",
    panel_t: "Select, then change",
    panel_b: "Click a thing: its size, type and material change in **Properties** on the right. The **Outline** above lists the storeys and everything in them.",
    panel_phone_b: "Tap a thing, then open **Properties**: its size and type change there.",
    route_t: "From Project to Hand in",
    route_b: "These steps are the order of the work; each opens a panel beside the drawing. **Check** measures zoning and the rules. The plans' PDF is in **Sheets** (first **Make the set**); **Hand in** gives DXF, IFC, the folder and the video.",
    route_menu_b: "The order of the work is the steps in this menu; each opens a panel beside the drawing. **Check** measures zoning and the rules. The plans' PDF is in **Sheets** (first **Make the set**); **Hand in** gives DXF, IFC, the folder and the video.",
    route_phone_b: "The order of the work is in the **Steps** tab, from Project to Hand in. **Check** measures zoning. The plans' PDF is in **Sheets** (first **Make the set**); **Hand in** gives DXF, IFC and the video.",
    help_t: "Help is here",
    help_b: "**Keyboard shortcuts**, **Search commands** ({key}) and this tour are in the **?** menu. Start now if you like:",
    help_alone_b: "**Keyboard shortcuts**, **Search commands** ({key}) and this tour are in the **Help** menu. Start now if you like:",
    help_touch_b: "**Search commands** and this tour are in the **?** menu. Start now if you like:",
    skipped: "The guided tour is in the ? menu whenever you want it.", skipped_alone: "The guided tour is in the Help menu whenever you want it.",
    go_example: "Open the example house", go_setup: "Set up a building",
    chip: "Guided tour", chip_tip: "Get to know the tool in a minute", chip_close: "Dismiss the guided tour",
  },
};
