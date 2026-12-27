// Ready-made Python example projects, in Turkish and English. Each: {id, title, desc, files, active}.

const tr = [
  {
    id: "hello", title: "Merhaba Dünya", desc: "İlk Python programı", active: "main.py",
    files: {
      "main.py": `print("Merhaba Dünya!")

dil = "Python"
yil = 2026
print(f"{dil} ile ilk programım, {yil}")

for i in range(1, 6):
    print(f"{i} x {i} = {i * i}")
`,
    },
  },
  {
    id: "input", title: "input ile girdi", desc: "Konsoldan okuma, hatalı girdiyi yakalama", active: "main.py",
    files: {
      "main.py": `# Program girdi beklediğinde alttaki konsola yazıp Enter'a basın.
ad = input("Adınız: ")


def sayi_oku(soru):
    """Geçerli bir sayı yazılana kadar sorar."""
    while True:
        try:
            return float(input(soru))
        except ValueError:
            print("Lütfen bir sayı yazın.")


adet = int(sayi_oku("Kaç not gireceksiniz? "))
notlar = [sayi_oku(f"{i}. not: ") for i in range(1, adet + 1)]

print(f"Merhaba {ad}!")
if notlar:
    print(f"Ortalamanız: {sum(notlar) / len(notlar):.2f}")
`,
    },
  },
  {
    id: "collections", title: "Listeler ve sözlükler", desc: "Liste, sözlük, küme, sıralama", active: "main.py",
    files: {
      "main.py": `notlar = {
    "Ayşe": [90, 85, 100],
    "Mehmet": [60, 75, 70],
    "Zeynep": [95, 80, 88],
}

ortalamalar = {ad: sum(n) / len(n) for ad, n in notlar.items()}

# ortalaması en yüksek olan önce
for ad, ort in sorted(ortalamalar.items(), key=lambda x: x[1], reverse=True):
    print(f"{ad:<8} {ort:6.2f}")

gecenler = [ad for ad, ort in ortalamalar.items() if ort >= 70]
print("Geçenler:", ", ".join(gecenler))

farkli = {n for liste in notlar.values() for n in liste}
print("Farklı not sayısı:", len(farkli))
`,
    },
  },
  {
    id: "classes", title: "Sınıflar ve modüller", desc: "İki dosya, kalıtım, import", active: "main.py",
    files: {
      "main.py": `from sekiller import Daire, Dikdortgen

sekiller = [Daire(2), Dikdortgen(3, 4), Daire(1)]

for s in sekiller:
    print(f"{s}: alan {s.alan():.2f}")

print(f"Toplam alan: {sum(s.alan() for s in sekiller):.2f}")
`,
      "sekiller.py": `import math


class Sekil:
    """Bütün şekillerin ortak yanı: bir alanları vardır."""

    def alan(self):
        raise NotImplementedError


class Daire(Sekil):
    def __init__(self, yaricap):
        self.yaricap = yaricap

    def alan(self):
        return math.pi * self.yaricap ** 2

    def __str__(self):
        return f"Daire (r={self.yaricap})"


class Dikdortgen(Sekil):
    def __init__(self, en, boy):
        self.en = en
        self.boy = boy

    def alan(self):
        return self.en * self.boy

    def __str__(self):
        return f"Dikdörtgen ({self.en} x {self.boy})"
`,
    },
  },
  {
    id: "files", title: "Dosya okuma ve yazma", desc: "CSV okuma, sonuç dosyası yazma", active: "main.py",
    files: {
      "main.py": `import csv

# Projedeki dosyalar programın klasöründedir.
with open("ogrenciler.csv", encoding="utf-8") as dosya:
    ogrenciler = list(csv.DictReader(dosya))

for o in ogrenciler:
    o["ortalama"] = (int(o["vize"]) + int(o["final"])) / 2
    print(f"{o['ad']:<8} {o['ortalama']:.1f}")

# Yazılan dosya, program bitince soldaki listede görünür.
with open("sonuc.txt", "w", encoding="utf-8") as dosya:
    for o in ogrenciler:
        durum = "geçti" if o["ortalama"] >= 60 else "kaldı"
        dosya.write(f"{o['ad']}: {durum}\\n")

print("sonuc.txt yazıldı.")
`,
      "ogrenciler.csv": `ad,vize,final
Ayşe,80,90
Mehmet,45,60
Zeynep,70,85
`,
    },
  },
  {
    id: "plot", title: "numpy ve matplotlib", desc: "Dizilerle hesap, grafik çizme", active: "main.py",
    files: {
      "main.py": `# Pyodide'in paketleri (numpy, pandas, scipy, matplotlib...) ilk import edildiklerinde yüklenir.
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 2 * np.pi, 200)
print("Ortalama sin(x):", round(np.sin(x).mean(), 4))

notlar = np.array([72, 85, 90, 64, 78, 95, 58, 88])
print("Ortalama:", notlar.mean(), " Standart sapma:", round(notlar.std(), 2))

fig, (sol, sag) = plt.subplots(1, 2, figsize=(9, 3.5))
sol.plot(x, np.sin(x), label="sin(x)")
sol.plot(x, np.cos(x), label="cos(x)")
sol.set_title("Fonksiyonlar")
sol.legend()
sag.bar(range(1, len(notlar) + 1), notlar, color="#6b4fa0")
sag.set_title("Notlar")
sag.set_xlabel("Öğrenci")
fig.tight_layout()

# plt.show() grafiği konsolda resim olarak gösterir.
plt.show()
`,
    },
  },
];

const en = [
  {
    id: "hello", title: "Hello World", desc: "A first Python program", active: "main.py",
    files: {
      "main.py": `print("Hello World!")

language = "Python"
year = 2026
print(f"My first program in {language}, {year}")

for i in range(1, 6):
    print(f"{i} x {i} = {i * i}")
`,
    },
  },
  {
    id: "input", title: "Reading input", desc: "Reading the console, catching bad input", active: "main.py",
    files: {
      "main.py": `# When the program waits for input, type in the console below and press Enter.
name = input("Your name: ")


def read_number(question):
    """Asks until a valid number is typed."""
    while True:
        try:
            return float(input(question))
        except ValueError:
            print("Please type a number.")


count = int(read_number("How many grades? "))
grades = [read_number(f"Grade {i}: ") for i in range(1, count + 1)]

print(f"Hello {name}!")
if grades:
    print(f"Your average: {sum(grades) / len(grades):.2f}")
`,
    },
  },
  {
    id: "collections", title: "Lists and dictionaries", desc: "List, dictionary, set, sorting", active: "main.py",
    files: {
      "main.py": `grades = {
    "Alice": [90, 85, 100],
    "Bob": [60, 75, 70],
    "Carol": [95, 80, 88],
}

averages = {name: sum(g) / len(g) for name, g in grades.items()}

# the highest average first
for name, avg in sorted(averages.items(), key=lambda x: x[1], reverse=True):
    print(f"{name:<8} {avg:6.2f}")

passed = [name for name, avg in averages.items() if avg >= 70]
print("Passed:", ", ".join(passed))

different = {g for row in grades.values() for g in row}
print("Different grades:", len(different))
`,
    },
  },
  {
    id: "classes", title: "Classes and modules", desc: "Two files, inheritance, import", active: "main.py",
    files: {
      "main.py": `from shapes import Circle, Rectangle

shapes = [Circle(2), Rectangle(3, 4), Circle(1)]

for s in shapes:
    print(f"{s}: area {s.area():.2f}")

print(f"Total area: {sum(s.area() for s in shapes):.2f}")
`,
      "shapes.py": `import math


class Shape:
    """What every shape has in common: an area."""

    def area(self):
        raise NotImplementedError


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return math.pi * self.radius ** 2

    def __str__(self):
        return f"Circle (r={self.radius})"


class Rectangle(Shape):
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

    def __str__(self):
        return f"Rectangle ({self.width} x {self.height})"
`,
    },
  },
  {
    id: "files", title: "Reading and writing files", desc: "Read a CSV, write a result file", active: "main.py",
    files: {
      "main.py": `import csv

# The project's files are in the program's folder.
with open("students.csv", encoding="utf-8") as file:
    students = list(csv.DictReader(file))

for s in students:
    s["average"] = (int(s["midterm"]) + int(s["final"])) / 2
    print(f"{s['name']:<8} {s['average']:.1f}")

# The file written here shows in the list on the left when the program ends.
with open("result.txt", "w", encoding="utf-8") as file:
    for s in students:
        outcome = "passed" if s["average"] >= 60 else "failed"
        file.write(f"{s['name']}: {outcome}\\n")

print("result.txt is written.")
`,
      "students.csv": `name,midterm,final
Alice,80,90
Bob,45,60
Carol,70,85
`,
    },
  },
  {
    id: "plot", title: "numpy and matplotlib", desc: "Computing with arrays, drawing a chart", active: "main.py",
    files: {
      "main.py": `# Pyodide's packages (numpy, pandas, scipy, matplotlib...) load the first time they are imported.
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 2 * np.pi, 200)
print("Mean of sin(x):", round(np.sin(x).mean(), 4))

grades = np.array([72, 85, 90, 64, 78, 95, 58, 88])
print("Mean:", grades.mean(), " Standard deviation:", round(grades.std(), 2))

fig, (left, right) = plt.subplots(1, 2, figsize=(9, 3.5))
left.plot(x, np.sin(x), label="sin(x)")
left.plot(x, np.cos(x), label="cos(x)")
left.set_title("Functions")
left.legend()
right.bar(range(1, len(grades) + 1), grades, color="#6b4fa0")
right.set_title("Grades")
right.set_xlabel("Student")
fig.tight_layout()

# plt.show() shows the chart in the console as a picture.
plt.show()
`,
    },
  },
];

export const PY_EXAMPLES = { tr, en };
export const pyStarter = (ui) => ({ active: "main.py", files: { "main.py": `print("${ui === "en" ? "Hello World!" : "Merhaba Dünya!"}")\n` } });
