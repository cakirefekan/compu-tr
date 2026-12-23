// Explanations for beginners: every part of Java or C code says what it does, in a tooltip, each time it
// appears. On with createEditor({ explain: "tr" | "en" }) (an embed with data-explain="true"); a
// mouse shows it on hover, a finger or pen on tap. The parser's syntax tree tells which part is
// under the pointer (a keyword, a type, a new variable, a call, an operator, a bracket ...), so the
// text fits the place: "=" in a declaration puts the first value in, in an assignment a new one.
import { hoverTooltip, showTooltip, EditorView } from "@codemirror/view";
import { StateField, StateEffect } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";

const TEXT = {
  tr: {
    kw: {
      public: "herkese açık: başka sınıflar da bunu kullanabilir.",
      private: "gizli: yalnızca bu sınıfın içinden kullanılabilir.",
      static: "sınıfa ait: kullanmak için bir nesne oluşturmak gerekmez.",
      final: "sabit: bir kez değer aldıktan sonra değiştirilemez.",
      void: "bu metot bir değer geri vermez; yalnızca bir iş yapar.",
      class: "bir sınıf tanımı başlar. Java'da her kod bir sınıfın içinde durur.",
      if: "parantezdeki koşul doğruysa ardından gelen blok çalışır.",
      else: "if'in koşulu yanlışsa bu blok çalışır.",
      for: "döngü: blok tekrar tekrar çalışır. Parantezde üç parça var: başlangıç; devam koşulu; her turdan sonra yapılan.",
      while: "döngü: koşul doğru oldukça blok tekrar çalışır.",
      do: "döngü: blok önce bir kez çalışır, sonra koşul doğru oldukça tekrar eder.",
      return: "sonucu metodu çağıran yere geri verir ve metodu bitirir.",
      new: "yeni bir dizi ya da nesne oluşturur.",
      null: "hiçbir nesne yok: bu değişken hiçbir şeyi göstermiyor.",
      break: "içinde bulunduğu döngüyü hemen bitirir.",
      continue: "döngünün bu turunu bırakır, sonraki tura geçer.",
      this: "bu nesnenin kendisi.",
      import: "başka bir paketteki sınıfı bu dosyada kullanılabilir yapar.",
    },
    prim: {
      int: "tam sayı tipi (int): 19, -3, 0 gibi.",
      double: "ondalıklı sayı tipi (double): 1.75 gibi; nokta ile yazılır.",
      boolean: "doğru/yanlış tipi (boolean): yalnızca true ya da false.",
      char: "tek karakter tipi (char): 'A' gibi, tek tırnakla yazılır.",
      long: "büyük tam sayı tipi (long).",
      float: "ondalıklı sayı tipi (float); genellikle double kullanılır.",
    },
    types: {
      String: "metin tipi (String): değeri çift tırnakla yazılır, \"Ada\" gibi.",
      System: "Java'nın hazır sınıfı: programın ekran ve klavye gibi çevresiyle ilgili şeyler.",
      Character: "tek karakterler için hazır yardımcılar sınıfı: Character.isDigit(c) gibi.",
      Math: "hazır matematik metotları sınıfı: Math.max, Math.sqrt gibi.",
      Integer: "tam sayılar için hazır yardımcılar sınıfı: Integer.parseInt gibi.",
      Scanner: "klavyeden ya da bir metinden okuma yapan hazır sınıf.",
    },
    calls: {
      println: "parantezdeki değeri ekrana yazar, sonra alt satıra geçer.",
      print: "parantezdeki değeri ekrana yazar; satırı bitirmez.",
      length: "metnin kaç karakter olduğunu verir.",
      charAt: "verilen konumdaki karakteri verir. Konumlar 0'dan başlar.",
      equals: "iki metin aynı harflerden mi oluşuyor? Cevap true ya da false.",
      equalsIgnoreCase: "iki metin, büyük/küçük harfe bakmadan aynı mı? true ya da false.",
      isEmpty: "metin boş mu (uzunluğu 0 mı)? true ya da false.",
      toLowerCase: { s: "metnin küçük harfli halini verir.", c: "karakterin küçük harfli halini verir." },
      toUpperCase: { s: "metnin büyük harfli halini verir.", c: "karakterin büyük harfli halini verir." },
      isDigit: "karakter bir rakam mı (0-9)? true ya da false.",
      isLetter: "karakter bir harf mi? true ya da false.",
      isLetterOrDigit: "karakter bir harf ya da rakam mı? true ya da false.",
      isWhitespace: "karakter boşluk gibi bir ayırıcı mı? true ya da false.",
      trim: "metnin başındaki ve sonundaki boşlukları atar.",
      substring: "metnin bir parçasını verir: başlangıç konumundan bitişten bir öncekine kadar.",
      indexOf: "aranan şeyin metindeki ilk konumunu verir; yoksa -1.",
      contains: "metin bu parçayı içeriyor mu? true ya da false.",
      startsWith: "metin bununla mı başlıyor? true ya da false.",
      parseInt: "metni tam sayıya çevirir: \"42\" → 42.",
      max: "iki değerden büyüğünü verir.",
      min: "iki değerden küçüğünü verir.",
      abs: "sayının mutlak değerini (eksi işaretsiz halini) verir.",
      sqrt: "sayının karekökünü verir.",
    },
    out: "ekrana yazan çıktı (System.out). Ardından gelen println onu kullanır.",
    arrLength: "dizinin eleman sayısı. Dizilerde parantez yok: words.length.",
    main: "programın başladığı metot. Java programı çalıştırınca önce buraya girer.",
    args: "programa dışarıdan verilen metinler (bir String dizisi). Bu örneklerde kullanılmıyor.",
    className: (n) => `sınıfın adı. Bu sınıf ${n}.java dosyasında durur.`,
    methodDef: (n) => `bir metodun adı. Metot burada tanımlanır; başka yerden ${n}(...) diye çağrılır.`,
    newVar: (n, t) => `yeni bir değişken${t ? `, tipi ${t}` : ""}: bir değeri bu adla saklayan bir kutu.`,
    param: (n, t) => `bir parametre${t ? `, tipi ${t}` : ""}. Metot çağrılınca verilen değer metodun içinde bu adla kullanılır.`,
    useVar: (n, t, line) => `${t ? `${t} tipinde ` : ""}bir değişken (${line}. satırda tanımlandı). Burada içindeki değer kullanılır.`,
    setVar: (n, t, line) => `${t ? `${t} tipinde ` : ""}bir değişken (${line}. satırda tanımlandı). Bu satır içine yeni bir değer koyar.`,
    ownCall: (n, line) => `${line}. satırda tanımlanan ${n} metodunu çağırır. Parantezdeki değerler ona verilir.`,
    otherCall: (n) => `${n} metodunu çağırır. Parantezdeki değerler ona verilir.`,
    someType: (n) => `bir tip (sınıf) adı.`,
    lit: {
      int: "bir tam sayı değeri.", float: "ondalıklı bir sayı değeri (nokta ile).", str: "bir metin değeri: çift tırnakların arasındaki her şey.",
      empty: "boş metin: hiç karakteri yok, uzunluğu 0.", chr: "tek bir karakter değeri, tek tırnakla.", t: "doğru (true).", f: "yanlış (false).",
    },
    op: {
      declare: "ilk değeri koyar: sağdaki değer soldaki yeni kutuya girer.",
      assign: "sağdaki değeri soldaki kutuya koyar (matematikteki eşitlik değil). Önce sağ taraf hesaplanır.",
      "+=": "sağdakini soldakine ekler: x += 2, x = x + 2 demektir.",
      "-=": "sağdakini soldakinden çıkarır: x -= 2, x = x - 2 demektir.",
      "*=": "soldakini sağdakiyle çarpar: x *= 2, x = x * 2 demektir.",
      "+num": "toplama.", "+str": "birleştirme: bir taraf metin olduğu için iki parça yan yana eklenir.",
      "-": "çıkarma.", "*": "çarpma.", "/": "bölme. İki taraf da tam sayıysa sonuç da tam sayıdır (kesir atılır).", "%": "bölmeden kalan: 7 % 2 sonucu 1. x % 2 == 0, \"x çift mi?\" demektir.",
      "==": "eşit mi? Sayılar, karakterler ve null için. Metinleri equals ile karşılaştırın.",
      "!=": "farklı mı?", "<": "küçük mü?", ">": "büyük mü?", "<=": "küçük ya da eşit mi?", ">=": "büyük ya da eşit mi?",
      "&&": "ve: iki koşul da doğruysa sonuç doğru.", "||": "veya: koşullardan biri doğruysa yeter.", "!": "değil: doğruyu yanlış, yanlışı doğru yapar.",
      "++": "değişkeni 1 artırır.", "--": "değişkeni 1 azaltır.",
    },
    p: {
      semi: "komutun sonu: Java'da her komut ; ile biter.",
      forSemi: "for'un üç parçasını birbirinden ayırır.",
      block: "bir blok: { ile } arasındaki komutlar birlikte çalışır.",
      classBody: "sınıfın içi: metotlar ve alanlar { ile } arasında durur.",
      arrInit: "dizinin değerleri, virgülle ayrılarak { ile } arasında.",
      params: "metodun parametreleri. Boşsa metot hiçbir değer almaz.",
      args: "metoda verilen değerler. Boşsa hiçbir değer verilmez.",
      cond: "koşul: sonucu true ya da false olan bir ifade.",
      forSpec: "for'un üç parçası: başlangıç; devam koşulu; her turdan sonra yapılan.",
      group: "parantez: içindeki önce hesaplanır.",
      dot: (l, r) => l && r ? `nokta: sağdaki (${r}), soldakine (${l}) aittir; onun bir parçasını kullanır.` : "nokta: sağdaki, soldakine aittir.",
      comma: "virgül: değerleri birbirinden ayırır.",
      arrType: "[] : dizi, yani bu tipten birçok değer, sırayla.",
      arrNew: "köşeli parantezdeki sayı dizinin kaç yeri olacağıdır.",
      arrAt: "köşeli parantezdeki sayı konumdur: ilk eleman 0, son eleman length - 1.",
    },
    comment: "yorum: // ile başlar, satırın sonuna kadar sürer. Java okumaz; insanlar için yazılır.",
    markNew: "yorum. \"← yeni\": bu satır bir önceki adımın örneğine yeni eklendi.",
    markChg: "yorum. \"← değişti\": bu satır bir önceki adımın örneğinde farklıydı.",
  },
  en: {
    kw: {
      public: "open to all: other classes may use this too.",
      private: "hidden: only code inside this class may use it.",
      static: "belongs to the class: you need no object to use it.",
      final: "fixed: once it has a value, it cannot change.",
      void: "this method gives no value back; it only does a job.",
      class: "a class starts here. In Java all code lives inside a class.",
      if: "if the condition in the brackets is true, the block after it runs.",
      else: "this block runs when the if's condition is false.",
      for: "a loop: the block runs again and again. Three parts in the brackets: start; condition to keep going; what happens after each round.",
      while: "a loop: the block runs again as long as the condition is true.",
      do: "a loop: the block runs once, then again as long as the condition is true.",
      return: "gives the result back to where the method was called, and ends the method.",
      new: "makes a new array or object.",
      null: "no object at all: this variable points to nothing.",
      break: "ends the loop it is in at once.",
      continue: "leaves this round of the loop and goes on with the next.",
      this: "this object itself.",
      import: "makes a class from another package usable in this file.",
    },
    prim: {
      int: "the whole-number type (int): 19, -3, 0 and so on.",
      double: "the decimal-number type (double): like 1.75, written with a point.",
      boolean: "the true/false type (boolean): only true or false.",
      char: "the one-character type (char): like 'A', in single quotes.",
      long: "the big whole-number type (long).",
      float: "a decimal-number type (float); double is the usual one.",
    },
    types: {
      String: "the text type (String): its value is written in double quotes, like \"Ada\".",
      System: "a class that comes with Java: things about the program's surroundings, such as the screen and keyboard.",
      Character: "a class of ready-made helpers for single characters, like Character.isDigit(c).",
      Math: "a class of ready-made maths methods, like Math.max and Math.sqrt.",
      Integer: "a class of ready-made helpers for whole numbers, like Integer.parseInt.",
      Scanner: "a ready-made class that reads from the keyboard or from a text.",
    },
    calls: {
      println: "writes the value in the brackets on the screen, then goes to the next line.",
      print: "writes the value in the brackets on the screen; does not end the line.",
      length: "gives the number of characters in the text.",
      charAt: "gives the character at the given position. Positions start at 0.",
      equals: "are the two texts made of the same letters? The answer is true or false.",
      equalsIgnoreCase: "are the two texts the same, ignoring upper and lower case? true or false.",
      isEmpty: "is the text empty (length 0)? true or false.",
      toLowerCase: { s: "gives the text in lower case.", c: "gives the character in lower case." },
      toUpperCase: { s: "gives the text in upper case.", c: "gives the character in upper case." },
      isDigit: "is the character a digit (0-9)? true or false.",
      isLetter: "is the character a letter? true or false.",
      isLetterOrDigit: "is the character a letter or a digit? true or false.",
      isWhitespace: "is the character a separator such as a space? true or false.",
      trim: "removes the spaces at the start and end of the text.",
      substring: "gives a piece of the text: from the start position up to, not including, the end position.",
      indexOf: "gives the first position of what you look for in the text; -1 if it is not there.",
      contains: "does the text contain this piece? true or false.",
      startsWith: "does the text start with this? true or false.",
      parseInt: "turns a text into a whole number: \"42\" → 42.",
      max: "gives the larger of two values.",
      min: "gives the smaller of two values.",
      abs: "gives the number without its minus sign.",
      sqrt: "gives the square root of the number.",
    },
    out: "the output that writes on the screen (System.out). The println after it uses it.",
    arrLength: "the number of elements in the array. No brackets for arrays: words.length.",
    main: "the method where the program starts. When Java runs the program, it goes in here first.",
    args: "texts given to the program from outside (an array of Strings). Not used in these examples.",
    className: (n) => `the name of the class. This class lives in the file ${n}.java.`,
    methodDef: (n) => `the name of a method. The method is defined here; elsewhere it is called as ${n}(...).`,
    newVar: (n, t) => `a new variable${t ? ` of type ${t}` : ""}: a box that keeps a value under this name.`,
    param: (n, t) => `a parameter${t ? ` of type ${t}` : ""}. When the method is called, the value given is used inside it under this name.`,
    useVar: (n, t, line) => `a variable${t ? ` of type ${t}` : ""} (made on line ${line}). Here the value in it is used.`,
    setVar: (n, t, line) => `a variable${t ? ` of type ${t}` : ""} (made on line ${line}). This line puts a new value into it.`,
    ownCall: (n, line) => `calls the method ${n}, defined on line ${line}. The values in the brackets are given to it.`,
    otherCall: (n) => `calls the method ${n}. The values in the brackets are given to it.`,
    someType: (n) => `the name of a type (a class).`,
    lit: {
      int: "a whole-number value.", float: "a decimal-number value (with a point).", str: "a text value: everything between the double quotes.",
      empty: "the empty text: no characters, length 0.", chr: "one character value, in single quotes.", t: "true.", f: "false.",
    },
    op: {
      declare: "puts in the first value: the value on the right goes into the new box on the left.",
      assign: "puts the value on the right into the box on the left (not the equals of maths). The right side is worked out first.",
      "+=": "adds the right side to the left: x += 2 means x = x + 2.",
      "-=": "takes the right side away from the left: x -= 2 means x = x - 2.",
      "*=": "multiplies the left side by the right: x *= 2 means x = x * 2.",
      "+num": "addition.", "+str": "joining: one side is text, so the two pieces are put side by side.",
      "-": "subtraction.", "*": "multiplication.", "/": "division. If both sides are whole numbers, so is the result (the fraction is dropped).", "%": "the remainder of a division: 7 % 2 is 1. x % 2 == 0 means \"is x even?\".",
      "==": "equal? For numbers, characters and null. Compare texts with equals.",
      "!=": "not equal?", "<": "smaller?", ">": "larger?", "<=": "smaller or equal?", ">=": "larger or equal?",
      "&&": "and: true when both conditions are true.", "||": "or: one true condition is enough.", "!": "not: turns true into false and false into true.",
      "++": "adds 1 to the variable.", "--": "takes 1 away from the variable.",
    },
    p: {
      semi: "the end of an instruction: in Java every instruction ends with ;.",
      forSemi: "separates the three parts of the for.",
      block: "a block: the instructions between { and } run together.",
      classBody: "the inside of the class: methods and fields sit between { and }.",
      arrInit: "the array's values, separated by commas, between { and }.",
      params: "the method's parameters. Empty means the method takes no values.",
      args: "the values given to the method. Empty means none are given.",
      cond: "the condition: an expression whose result is true or false.",
      forSpec: "the three parts of the for: start; condition to keep going; what happens after each round.",
      group: "brackets: what is inside is worked out first.",
      dot: (l, r) => l && r ? `a dot: the right side (${r}) belongs to the left side (${l}); it uses a part of it.` : "a dot: the right side belongs to the left side.",
      comma: "a comma: it separates values.",
      arrType: "[] : an array, many values of this type in a row.",
      arrNew: "the number in the square brackets is how many places the array has.",
      arrAt: "the number in the square brackets is a position: the first element is 0, the last is length - 1.",
    },
    comment: "a comment: starts with // and runs to the end of the line. Java skips it; it is written for people.",
    markNew: "a comment. \"← new\": this line was added to the previous step's example.",
    markChg: "a comment. \"← changed\": this line was different in the previous step's example.",
  },
};

const PRIMS = new Set(["int", "double", "boolean", "char", "long", "float", "short", "byte"]);
const typeText = (state, n) => (n ? state.doc.sliceString(n.from, n.to) : "");

// the declared type next to a Definition (a local variable, a for variable or a parameter)
function declType(state, def) {
  let d = def.parent;
  if (d && d.name === "VariableDeclarator") d = d.parent;
  if (!d) return "";
  for (let ch = d.firstChild; ch; ch = ch.nextSibling) {
    if (ch.name === "PrimitiveType" || ch.name === "TypeName" || ch.name === "ArrayType" || ch.name === "GenericType") return typeText(state, ch);
  }
  return "";
}
// the last definition of a name before pos (good enough for the short programs of a lesson)
function findDef(state, tree, name, pos, kinds) {
  let best = null;
  tree.iterate({
    enter(n) {
      if (n.name !== "Definition" || n.from > pos) return;
      const p = n.node.parent;
      if (!p || !kinds.includes(p.name)) return;
      if (state.doc.sliceString(n.from, n.to) === name) best = n.node;
    },
  });
  return best;
}
const lineOf = (state, n) => state.doc.lineAt(n.from).number;
// "+" joins texts when one side is a text: a "..." literal, or a variable declared as String
function joinsText(state, tree, expr) {
  if (/"/.test(state.doc.sliceString(expr.from, expr.to))) return true;
  let found = false;
  expr.toTree().iterate({
    enter(n) {
      if (found || n.name !== "Identifier") return;
      const id = state.doc.sliceString(expr.from + n.from, expr.from + n.to);
      const def = findDef(state, tree, id, expr.from, ["VariableDeclarator", "FormalParameter"]);
      if (def && declType(state, def) === "String") found = true;
    },
  });
  return found;
}

export function explainAt(state, pos, side, ui) {
  const T = TEXT[ui] || TEXT.en;
  const tree = syntaxTree(state);
  let node = tree.resolveInner(pos, side);
  // a Definition or a keyword can sit inside a wrapper with the same span: take the innermost
  const text = (n) => state.doc.sliceString(n.from, n.to);
  const at = (n, msg) => (msg ? { from: n.from, to: n.to, head: text(n), msg } : null);
  const name = node.name, parent = node.parent, pname = parent ? parent.name : "";
  const s = text(node);

  if (name === "LineComment" || name === "BlockComment") {
    const msg = /← (yeni|new)/.test(s) ? T.markNew : /← (değişti|changed)/.test(s) ? T.markChg : T.comment;
    return { from: node.from, to: node.to, head: "//", msg };
  }
  if (T.kw[name]) return at(node, T.kw[name]);
  if (name === "PrimitiveType") return at(node, T.prim[s] || T.someType(s));
  if (name === "TypeName") return at(node, T.types[s] || T.someType(s));
  if (name === "BooleanLiteral") return at(node, s === "true" ? T.lit.t : T.lit.f);
  if (name === "IntegerLiteral") return at(node, T.lit.int);
  if (name === "FloatingPointLiteral") return at(node, T.lit.float);
  if (name === "StringLiteral") return at(node, s === '""' ? T.lit.empty : T.lit.str);
  if (name === "CharacterLiteral") return at(node, T.lit.chr);

  if (name === "Definition") {
    if (pname === "ClassDeclaration") return at(node, T.className(s));
    if (pname === "MethodDeclaration") return at(node, s === "main" ? T.main : T.methodDef(s));
    if (pname === "FormalParameter") return at(node, s === "args" ? T.args : T.param(s, declType(state, node)));
    if (pname === "VariableDeclarator") return at(node, T.newVar(s, declType(state, node)));
    return null;
  }
  if (name === "Identifier") {
    // a call: println, length(), charAt(i), greet("Ada")
    if (pname === "MethodName") {
      const inv = parent.parent;
      const recv = inv && inv.firstChild && inv.firstChild.from < parent.from ? text(inv.firstChild) : "";
      const c = T.calls[s];
      if (c) return at(node, typeof c === "string" ? c : recv === "Character" ? c.c : c.s);
      const def = findDef(state, tree, s, state.doc.length, ["MethodDeclaration"]);
      return at(node, def ? T.ownCall(s, lineOf(state, def)) : T.otherCall(s));
    }
    if (pname === "FieldAccess") {
      if (s === "out" && text(parent).startsWith("System")) return at(node, T.out);
      if (s === "length" && parent.lastChild && parent.lastChild.from === node.from) return at(node, T.arrLength);
    }
    if (T.types[s]) return at(node, T.types[s]);
    const def = findDef(state, tree, s, pos, ["VariableDeclarator", "FormalParameter"]);
    if (!def) return null;
    // written to: the left side of "=" or "+=", or x++ / x--
    let setting = false;
    if (pname === "AssignmentExpression" && parent.firstChild && parent.firstChild.from === node.from) setting = true;
    if (pname === "UpdateExpression") setting = true;
    return at(node, (setting ? T.setVar : T.useVar)(s, declType(state, def), lineOf(state, def)));
  }
  if (name === "AssignOp") {
    if (pname === "VariableDeclarator") return at(node, T.op.declare);
    return at(node, T.op[s] || T.op.assign);
  }
  if (name === "ArithOp") {
    if (s === "+") return at(node, joinsText(state, tree, parent) ? T.op["+str"] : T.op["+num"]);
    return at(node, T.op[s]);
  }
  if (name === "CompareOp" || name === "LogicOp" || name === "UpdateOp") return at(node, T.op[s]);
  if (name === ";") return at(node, pname === "ForSpec" || (parent && parent.parent && parent.parent.name === "ForSpec") ? T.p.forSemi : T.p.semi);
  if (name === "{" || name === "}") {
    if (pname === "ClassBody") return at(node, T.p.classBody);
    if (pname === "ArrayInitializer") return at(node, T.p.arrInit);
    return at(node, T.p.block);
  }
  if (name === "(" || name === ")") {
    if (pname === "FormalParameters") return at(node, T.p.params);
    if (pname === "ArgumentList") return at(node, T.p.args);
    if (pname === "ForSpec") return at(node, T.p.forSpec);
    if (pname === "ParenthesizedExpression") {
      const g = parent.parent ? parent.parent.name : "";
      return at(node, g === "IfStatement" || g === "WhileStatement" ? T.p.cond : T.p.group);
    }
    return null;
  }
  if (name === "[" || name === "]") {
    const g = parent && parent.name === "Dimension" ? (parent.parent ? parent.parent.name : "") : pname;
    if (g === "ArrayType") return at(node, T.p.arrType);
    if (g === "ArrayCreationExpression") return at(node, T.p.arrNew);
    if (pname === "ArrayAccess") return at(node, T.p.arrAt);
    return null;
  }
  if (name === ".") {
    const prev = node.prevSibling, next = node.nextSibling;
    const right = next ? (next.name === "MethodName" ? text(next) : next.name === "Identifier" ? text(next) : "") : "";
    const left = prev ? text(prev) : "";
    return at(node, T.p.dot(left.length <= 24 ? left : "", right));
  }
  if (name === ",") return at(node, T.p.comma);
  return null;
}

// ---------- C (the lezer cpp tree; the "Temel Programlama" page in C) ----------
const TEXT_C = {
  tr: {
    include: "başka bir dosyadaki hazır fonksiyonları ve tanımları bu programa katar.",
    headers: {
      "<stdio.h>": "giriş ve çıkış: printf, puts, putchar gibi yazdırma fonksiyonları.",
      "<string.h>": "metin fonksiyonları: strlen, strcmp, strcpy.",
      "<ctype.h>": "tek karakter yardımcıları: isdigit, isalpha, toupper, tolower.",
      "<stdbool.h>": "bool tipi ve true, false değerleri.",
      "<stdlib.h>": "genel yardımcılar: abs, malloc, exit.",
      "<math.h>": "matematik fonksiyonları: sqrt, pow.",
    },
    header: "başka bir dosya; içindeki hazır fonksiyonlar bu programda kullanılabilir.",
    prim: {
      int: "tam sayı tipi (int): 19, -3, 0 gibi.",
      double: "ondalıklı sayı tipi (double): 1.75 gibi; nokta ile yazılır.",
      float: "ondalıklı sayı tipi (float); genellikle double kullanılır.",
      char: "tek karakter tipi (char): 'A' gibi. Bir char dizisi bir metin tutar.",
      bool: "doğru/yanlış tipi (bool, stdbool.h'den): true ya da false.",
      long: "büyük tam sayı tipi (long).",
      size_t: "uzunluk ve boyut için kullanılan, eksi olamayan tam sayı tipi (strlen bunu döndürür).",
      voidRet: "bu fonksiyon bir değer geri vermez; yalnızca bir iş yapar.",
      voidParam: "(void): bu fonksiyon hiçbir değer almaz.",
    },
    const: "sabit: bu değer burada değiştirilmeyecek demektir.",
    calls: {
      printf: "ekrana yazar. İlk değer biçim metnidir; içindeki %d gibi yer tutucuların yerine sonraki değerler yazılır.",
      puts: "metni ekrana yazar ve alt satıra geçer.",
      putchar: "tek bir karakteri ekrana yazar.",
      strlen: "metnin kaç karakter olduğunu verir; sondaki gizli '\\0' sayılmaz.",
      strcmp: "iki metni harf harf karşılaştırır: aynıysa 0 verir.",
      strcpy: "bir metni başka bir char dizisine kopyalar (yer yetmeli).",
      strcat: "bir metni başka bir metnin sonuna ekler (yer yetmeli).",
      isdigit: "karakter bir rakam mı (0-9)? Rakamsa sıfır olmayan bir değer verir.",
      isalpha: "karakter bir harf mi?",
      isalnum: "karakter bir harf ya da rakam mı?",
      isspace: "karakter boşluk gibi bir ayırıcı mı?",
      toupper: "karakterin büyük harfli halini verir.",
      tolower: "karakterin küçük harfli halini verir.",
      abs: "sayının eksi işaretsiz halini verir.",
      sqrt: "sayının karekökünü verir.",
    },
    main: "programın başladığı fonksiyon. Program çalışınca önce buraya girer; return 0 her şeyin yolunda gittiğini söyler.",
    funcDef: (n) => `bir fonksiyonun adı. Fonksiyon burada tanımlanır; başka yerden ${n}(...) diye çağrılır. Kullanıldığı yerden yukarıda yazılmalıdır.`,
    ownCall: (n, line) => `${line}. satırda tanımlanan ${n} fonksiyonunu çağırır. Parantezdeki değerler ona verilir.`,
    otherCall: (n) => `${n} fonksiyonunu çağırır. Parantezdeki değerler ona verilir.`,
    newArr: (t) => `yeni bir dizi${t ? `, elemanlarının tipi ${t}` : ""}: birçok değer, sırayla.`,
    newPtr: "yeni bir işaretçi: bir değerin kendisini değil, bellekteki yerini tutar. const char * burada 'değiştirmeyeceğiniz bir metin' demektir.",
    star: "* işaretçi demektir: değişken bir değerin kendisini değil, bellekteki yerini tutar.",
    nullC: "hiçbir yeri göstermeyen işaretçi: 'burada metin yok' demektir. Kullanmadan önce != NULL diye sorun.",
    sizeof: "bir şeyin bellekte kaç bayt tuttuğunu verir. sizeof dizi / sizeof dizi[0] dizinin eleman sayısını verir.",
    fmt: "printf'in biçim metni. %d tam sayı, %f ondalıklı sayı (%.2f: noktadan sonra 2 basamak), %c karakter, %s metin yerine geçer; \\n alt satıra geçirir.",
    str: "bir metin değeri. C'de metin bir char dizisidir ve sonuna gizli bir '\\0' eklenir.",
    nul: "'\\0': her metnin sonunu gösteren gizli karakter. Döngüler bunu görünce durur.",
    esc: { "\\n": "\\n: alt satıra geç.", "\\0": "\\0: metnin sonunu gösteren gizli karakter.", "\\t": "\\t: sekme (tab).", "\\\\": "\\\\: ters bölü işaretinin kendisi.", "\\\"": "\\\": metnin içinde bir tırnak işareti." },
    retMain: "programı bitirir. 0, programın sorunsuz bittiğini söyler.",
    arrDecl: "köşeli parantez dizi demektir. İçindeki sayı kaç yer olduğu; boşsa yer sayısı başlangıç değerlerinden sayılır.",
    arrInitC: "dizinin başlangıç değerleri, virgülle ayrılarak { ile } arasında.",
    paramsVoid: "(void): bu fonksiyon hiçbir değer almaz.",
    params: "fonksiyonun parametreleri: çağıran ne verirse fonksiyonun içinde bu adlarla kullanılır.",
    args: "fonksiyona verilen değerler. Boşsa hiçbir değer verilmez.",
    param: (n, t) => `bir parametre${t ? `, tipi ${t}` : ""}. Fonksiyon çağrılınca verilen değer fonksiyonun içinde bu adla kullanılır.`,
    ret: "sonucu fonksiyonu çağıran yere geri verir ve fonksiyonu bitirir.",
    eq: "eşit mi? Sayılar ve karakterler için. Metinleri strcmp ile karşılaştırın: == metinlerde harfleri değil, bellekteki yerlerini karşılaştırır.",
    arrAt: "köşeli parantezdeki sayı konumdur: ilk eleman 0, son eleman (eleman sayısı - 1).",
    textArr: " Bir char dizisi bir metin tutar.",
  },
  en: {
    include: "brings ready-made functions and definitions from another file into this program.",
    headers: {
      "<stdio.h>": "input and output: printing functions such as printf, puts, putchar.",
      "<string.h>": "text functions: strlen, strcmp, strcpy.",
      "<ctype.h>": "helpers for one character: isdigit, isalpha, toupper, tolower.",
      "<stdbool.h>": "the bool type and the values true and false.",
      "<stdlib.h>": "general helpers: abs, malloc, exit.",
      "<math.h>": "maths functions: sqrt, pow.",
    },
    header: "another file; its ready-made functions can be used in this program.",
    prim: {
      int: "the whole-number type (int): 19, -3, 0 and so on.",
      double: "the decimal-number type (double): like 1.75, written with a point.",
      float: "a decimal-number type (float); double is the usual one.",
      char: "the one-character type (char): like 'A'. An array of char holds a text.",
      bool: "the true/false type (bool, from stdbool.h): true or false.",
      long: "the big whole-number type (long).",
      size_t: "a whole-number type for lengths and sizes that cannot be negative (strlen returns it).",
      voidRet: "this function gives no value back; it only does a job.",
      voidParam: "(void): this function takes no values.",
    },
    const: "constant: this value is not changed here.",
    calls: {
      printf: "writes on the screen. The first value is the format text; placeholders such as %d in it are replaced by the values after it.",
      puts: "writes the text on the screen and goes to the next line.",
      putchar: "writes one character on the screen.",
      strlen: "gives the number of characters in the text; the hidden '\\0' at the end is not counted.",
      strcmp: "compares two texts letter by letter: gives 0 when they are the same.",
      strcpy: "copies a text into another char array (there must be room).",
      strcat: "adds a text to the end of another (there must be room).",
      isdigit: "is the character a digit (0-9)? Gives a non-zero value if it is.",
      isalpha: "is the character a letter?",
      isalnum: "is the character a letter or a digit?",
      isspace: "is the character a separator such as a space?",
      toupper: "gives the character in upper case.",
      tolower: "gives the character in lower case.",
      abs: "gives the number without its minus sign.",
      sqrt: "gives the square root of the number.",
    },
    main: "the function where the program starts. When the program runs, it goes in here first; return 0 says that all went well.",
    funcDef: (n) => `the name of a function. It is defined here; elsewhere it is called as ${n}(...). It must be written above the place where it is used.`,
    ownCall: (n, line) => `calls the function ${n}, defined on line ${line}. The values in the brackets are given to it.`,
    otherCall: (n) => `calls the function ${n}. The values in the brackets are given to it.`,
    newArr: (t) => `a new array${t ? ` of ${t} elements` : ""}: many values in a row.`,
    newPtr: "a new pointer: it holds not a value but the place of a value in memory. const char * here means 'a text you do not change'.",
    star: "* means pointer: the variable holds not a value but its place in memory.",
    nullC: "a pointer that points nowhere: 'there is no text here'. Ask != NULL before using it.",
    sizeof: "gives how many bytes something takes in memory. sizeof array / sizeof array[0] gives the number of elements.",
    fmt: "printf's format text. %d stands for a whole number, %f a decimal number (%.2f: 2 digits after the point), %c a character, %s a text; \\n goes to the next line.",
    str: "a text value. In C a text is an array of char with a hidden '\\0' added at its end.",
    nul: "'\\0': the hidden character that marks the end of every text. Loops stop when they see it.",
    esc: { "\\n": "\\n: go to the next line.", "\\0": "\\0: the hidden character that ends a text.", "\\t": "\\t: a tab.", "\\\\": "\\\\: the backslash itself.", "\\\"": "\\\": a quote inside the text." },
    retMain: "ends the program. 0 says the program finished without a problem.",
    arrDecl: "square brackets mean an array. The number inside is how many places it has; if it is empty, the places are counted from the starting values.",
    arrInitC: "the array's starting values, separated by commas, between { and }.",
    paramsVoid: "(void): this function takes no values.",
    params: "the function's parameters: whatever the caller gives is used inside the function under these names.",
    args: "the values given to the function. Empty means none are given.",
    param: (n, t) => `a parameter${t ? ` of type ${t}` : ""}. When the function is called, the value given is used inside it under this name.`,
    ret: "gives the result back to where the function was called, and ends the function.",
    eq: "equal? For numbers and characters. Compare texts with strcmp: on texts == compares their places in memory, not their letters.",
    arrAt: "the number in the square brackets is a position: the first element is 0, the last is (number of elements - 1).",
    textArr: " An array of char holds a text.",
  },
};

// the declaration of a C name: {node, type, kind: "var" | "array" | "pointer" | "param"}
function cDecl(state, tree, name, pos) {
  let best = null;
  tree.iterate({
    enter(n) {
      if (n.name !== "Identifier" || n.from > pos) return;
      const p = n.node.parent;
      if (!p || !["InitDeclarator", "ArrayDeclarator", "PointerDeclarator", "ParameterDeclaration", "Declaration"].includes(p.name)) return;
      if (state.doc.sliceString(n.from, n.to) !== name) return;
      // the Identifier is the declared name only right after the type or a * / [ declarator
      let kind = p.name === "ArrayDeclarator" ? "array" : p.name === "PointerDeclarator" ? "pointer" : "var";
      let d = p;
      while (d && d.name !== "Declaration" && d.name !== "ParameterDeclaration") d = d.parent;
      if (!d) return;
      if (p.name === "InitDeclarator" && p.firstChild && p.firstChild.from !== n.from) return;   // the value, not the name
      if (d.name === "ParameterDeclaration") kind = kind === "array" ? "array" : kind === "pointer" ? "pointer" : "param";
      let type = "";
      for (let ch = d.firstChild; ch; ch = ch.nextSibling) if (ch.name === "PrimitiveType" || ch.name === "TypeIdentifier") { type = state.doc.sliceString(ch.from, ch.to); break; }
      best = { node: n.node, type, kind, param: d.name === "ParameterDeclaration" };
    },
  });
  return best;
}
function cFunc(state, tree, name) {
  let found = null;
  tree.iterate({
    enter(n) {
      if (found || n.name !== "Identifier") return;
      const p = n.node.parent;
      if (p && p.name === "FunctionDeclarator" && p.firstChild && p.firstChild.from === n.from && state.doc.sliceString(n.from, n.to) === name) found = n.node;
    },
  });
  return found;
}
const cTypeWord = (d, ui) => {
  if (!d) return "";
  const t = d.type + (d.kind === "array" ? "[]" : d.kind === "pointer" ? " *" : "");
  return t;
};

export function explainAtC(state, pos, side, ui) {
  const T = TEXT[ui] || TEXT.en, C = TEXT_C[ui] || TEXT_C.en;
  const tree = syntaxTree(state);
  const node = tree.resolveInner(pos, side);
  const text = (n) => state.doc.sliceString(n.from, n.to);
  const at = (n, msg) => (msg ? { from: n.from, to: n.to, head: text(n), msg } : null);
  const name = node.name, parent = node.parent, pname = parent ? parent.name : "";
  const s = text(node);

  if (name === "LineComment" || name === "BlockComment") {
    const msg = /← (yeni|new)/.test(s) ? T.markNew : /← (değişti|changed)/.test(s) ? T.markChg : T.comment;
    return { from: node.from, to: node.to, head: "//", msg };
  }
  if (name === "#include") return at(node, C.include);
  if (name === "SystemLibString" || (name === "String" && pname === "PreprocDirective")) return at(node, C.headers[s] || C.header);
  if (name === "PrimitiveType") {
    if (s === "void") return at(node, pname === "ParameterDeclaration" ? C.prim.voidParam : C.prim.voidRet);
    return at(node, C.prim[s] || T.someType(s));
  }
  if (name === "const") return at(node, C.const);
  if (name === "sizeof") return at(node, C.sizeof);
  if (name === "NULL") return at(node, C.nullC);
  if (name === "True" || name === "False") return at(node, name === "True" ? T.lit.t : T.lit.f);
  if (name === "return") {
    let f = node; while (f && f.name !== "FunctionDefinition") f = f.parent;
    const fn = f && f.getChild("FunctionDeclarator");
    const fname = fn && fn.firstChild ? text(fn.firstChild) : "";
    return at(node, fname === "main" ? C.retMain : C.ret);
  }
  if (T.kw[name] && name !== "new" && name !== "this" && name !== "import") return at(node, T.kw[name]);
  if (name === "Number") return at(node, /[.eE]/.test(s) && !/^0x/i.test(s) ? T.lit.float : T.lit.int);
  if (name === "EscapeSequence") return at(node, C.esc[s] || C.str);
  if (name === "CharLiteral") return at(node, s === "'\\0'" ? C.nul : T.lit.chr);
  if (name === "String") {
    let call = parent; while (call && call.name === "ArgumentList") call = call.parent;
    const fn = call && call.name === "CallExpression" && call.firstChild ? text(call.firstChild) : "";
    if (/%/.test(s) && (fn === "printf" || fn === "scanf")) return at(node, C.fmt);
    return at(node, s === '""' ? T.lit.empty : C.str);
  }
  if (name === "Identifier") {
    // a function's name where it is defined
    if (pname === "FunctionDeclarator" && parent.firstChild && parent.firstChild.from === node.from) return at(node, s === "main" ? C.main : C.funcDef(s));
    // a call
    if (pname === "CallExpression" && parent.firstChild && parent.firstChild.from === node.from) {
      if (C.calls[s]) return at(node, C.calls[s]);
      const def = cFunc(state, tree, s);
      return at(node, def ? C.ownCall(s, lineOf(state, def)) : C.otherCall(s));
    }
    const d = cDecl(state, tree, s, pos);
    if (!d) return null;
    const type = cTypeWord(d, ui);
    if (d.node.from === node.from) {
      if (d.param) return at(node, C.param(s, type));
      if (d.kind === "array") return at(node, C.newArr(d.type) + (d.type === "char" ? C.textArr : ""));
      if (d.kind === "pointer") return at(node, C.newPtr);
      return at(node, T.newVar(s, type));
    }
    let setting = false;
    if (pname === "AssignmentExpression" && parent.firstChild && parent.firstChild.from === node.from) setting = true;
    if (pname === "UpdateExpression") setting = true;
    return at(node, (setting ? T.setVar : T.useVar)(s, type, lineOf(state, d.node)));
  }
  if (name === "=" || name === "AssignOp") {
    if (pname === "InitDeclarator") return at(node, T.op.declare);
    return at(node, T.op.assign);
  }
  if (name === "UpdateOp") return at(node, T.op[s] || T.op.assign);
  if (name === "ArithOp") {
    if (s === "*" && pname === "PointerDeclarator") return at(node, C.star);
    return at(node, s === "+" ? T.op["+num"] : T.op[s]);
  }
  if (name === "*" && pname === "PointerDeclarator") return at(node, C.star);
  if (name === "CompareOp" || name === "LogicOp") return at(node, s === "==" ? C.eq : T.op[s]);
  if (name === ";") return at(node, pname === "ForStatement" || (parent && parent.parent && parent.parent.name === "ForStatement" && pname === "Declaration") ? T.p.forSemi : T.p.semi);
  if (name === "{" || name === "}") {
    if (pname === "InitializerList") return at(node, C.arrInitC);
    return at(node, T.p.block);
  }
  if (name === "(" || name === ")") {
    if (pname === "ParameterList") return at(node, text(parent) === "(void)" ? C.paramsVoid : C.params);
    if (pname === "ArgumentList") return at(node, C.args);
    if (pname === "ConditionClause") return at(node, T.p.cond);
    if (pname === "ForStatement") return at(node, T.p.forSpec);
    if (pname === "ParenthesizedExpression") return at(node, T.p.group);
    return null;
  }
  if (name === "[" || name === "]") {
    if (pname === "ArrayDeclarator") return at(node, C.arrDecl);
    if (pname === "SubscriptExpression") return at(node, C.arrAt);
    return null;
  }
  if (name === ",") return at(node, T.p.comma);
  return null;
}

function render(info) {
  const dom = document.createElement("div");
  dom.className = "cm-explain";
  const head = document.createElement("code");
  head.textContent = info.head.length > 40 ? info.head.slice(0, 40) + "…" : info.head;
  dom.append(head, document.createTextNode(" " + info.msg));
  return { dom };
}

export function explainTooltips(ui, kind = "java") {
  const explain = kind === "c" ? explainAtC : explainAt;
  // hover, for a mouse
  const hover = hoverTooltip((view, pos, side) => {
    const info = explain(view.state, pos, side, ui);
    return info ? { pos: info.from, end: info.to, above: true, create: () => render(info) } : null;
  }, { hoverTime: 250 });
  // tap, for a finger or a pen: the part under the tap, until the next edit or selection
  let touch = false;
  const setTap = StateEffect.define();
  const tap = StateField.define({
    create: () => null,
    update(value, tr) {
      for (const e of tr.effects) if (e.is(setTap)) return e.value;
      if (tr.docChanged || tr.selection) return null;
      return value;
    },
    provide: (f) => showTooltip.from(f, (info) => (info ? { pos: info.from, end: info.to, above: true, create: () => render(info) } : null)),
  });
  const events = EditorView.domEventHandlers({
    pointerdown(e) { touch = e.pointerType === "touch" || e.pointerType === "pen"; return false; },
  });
  const listener = EditorView.updateListener.of((u) => {
    if (!touch || !u.selectionSet || u.docChanged) return;
    if (!u.transactions.some((tr) => tr.isUserEvent("select.pointer"))) return;
    const sel = u.state.selection.main;
    if (!sel.empty) return;
    const info = explain(u.state, sel.head, 1, ui) || explain(u.state, sel.head, -1, ui);
    if (info) u.view.dispatch({ effects: setTap.of(info) });
  });
  const style = EditorView.theme({
    ".cm-tooltip .cm-explain": { maxWidth: "22rem", padding: "6px 9px", font: "12.5px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif", whiteSpace: "normal" },
    ".cm-tooltip .cm-explain code": { fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace", fontWeight: "600", color: "var(--ed-accent, inherit)" },
  });
  return [hover, tap, events, listener, style];
}
