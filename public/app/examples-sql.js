// Ready-made SQL (SQLite) example projects, in Turkish and English. Each: {id, title, desc, files, active}.
// A setup file (kurulum.sql / setup.sql: its name starts with kurulum, setup, schema, sema or veri/data)
// builds the tables before each Run when the database is temporary (app/sql-ws.js).

const tr = [
  {
    id: "first", title: "İlk sorgular", desc: "SELECT, WHERE, ORDER BY", active: "sorgular.sql",
    files: {
      "kurulum.sql": `-- Bu dosya her Çalıştır'dan önce tabloları kurar (geçici veritabanında).
CREATE TABLE ogrenci (
    id     INTEGER PRIMARY KEY,
    ad     TEXT NOT NULL,
    sehir  TEXT,
    puan   INTEGER
);

INSERT INTO ogrenci (ad, sehir, puan) VALUES
    ('Ayşe',   'İzmir',    92),
    ('Mehmet', 'Ankara',   78),
    ('Zeynep', 'İstanbul', 85),
    ('Can',    'İzmir',    64),
    ('Elif',   'Bursa',    99),
    ('Emre',   'Ankara',   71);
`,
      "sorgular.sql": `-- Çalıştır bu dosyadaki sorguları sırayla çalıştırır; her SELECT bir tablo olarak görünür.
-- Bir kısmını seçip Çalıştır'a basarsanız yalnızca seçtiğiniz kısım çalışır.

-- Bütün öğrenciler
SELECT * FROM ogrenci;

-- Yalnızca İzmir'dekiler
SELECT ad, puan FROM ogrenci WHERE sehir = 'İzmir';

-- En yüksek puandan en düşüğe
SELECT ad, puan FROM ogrenci ORDER BY puan DESC;

-- 80 ve üstü kaç kişi?
SELECT COUNT(*) AS basarili FROM ogrenci WHERE puan >= 80;
`,
    },
  },
  {
    id: "join", title: "Tabloları birleştirme", desc: "JOIN, GROUP BY, HAVING", active: "sorgular.sql",
    files: {
      "kurulum.sql": `CREATE TABLE ogrenci (id INTEGER PRIMARY KEY, ad TEXT NOT NULL);
CREATE TABLE ders    (id INTEGER PRIMARY KEY, ad TEXT NOT NULL, kredi INTEGER);
CREATE TABLE kayit (
    ogrenci_id INTEGER REFERENCES ogrenci(id),
    ders_id    INTEGER REFERENCES ders(id),
    not_degeri INTEGER,
    PRIMARY KEY (ogrenci_id, ders_id)
);

INSERT INTO ogrenci (id, ad) VALUES (1, 'Ayşe'), (2, 'Mehmet'), (3, 'Zeynep'), (4, 'Can');
INSERT INTO ders (id, ad, kredi) VALUES (1, 'Programlama', 6), (2, 'Veri Yapıları', 5), (3, 'Veritabanları', 4);
INSERT INTO kayit VALUES
    (1, 1, 90), (1, 2, 85), (1, 3, 95),
    (2, 1, 60), (2, 3, 72),
    (3, 2, 88), (3, 3, 79);
`,
      "sorgular.sql": `-- Hangi öğrenci hangi derste ne aldı? (iki JOIN)
SELECT o.ad AS ogrenci, d.ad AS ders, k.not_degeri
FROM kayit k
JOIN ogrenci o ON o.id = k.ogrenci_id
JOIN ders d    ON d.id = k.ders_id
ORDER BY o.ad, d.ad;

-- Her öğrencinin ortalaması (hiç dersi olmayan Can da görünsün: LEFT JOIN)
SELECT o.ad, COUNT(k.ders_id) AS ders_sayisi, ROUND(AVG(k.not_degeri), 1) AS ortalama
FROM ogrenci o
LEFT JOIN kayit k ON k.ogrenci_id = o.id
GROUP BY o.id
ORDER BY ortalama DESC;

-- Ortalaması 80'in üstünde olan dersler
SELECT d.ad, AVG(k.not_degeri) AS ortalama
FROM ders d JOIN kayit k ON k.ders_id = d.id
GROUP BY d.id
HAVING AVG(k.not_degeri) > 80;
`,
    },
  },
  {
    id: "index", title: "İndeksler", desc: "EXPLAIN QUERY PLAN ile indeksin etkisi", active: "sorgular.sql",
    files: {
      "kurulum.sql": `-- 50 000 satırlık bir tablo: sayılar özyinelemeli bir sorguyla üretilir
CREATE TABLE siparis (id INTEGER PRIMARY KEY, musteri INTEGER, tutar REAL);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50000)
INSERT INTO siparis (musteri, tutar) SELECT i % 1000, (i * 37) % 500 FROM n;
`,
      "sorgular.sql": `-- İndeks yokken SQLite bütün tabloyu tarar (SCAN)
EXPLAIN QUERY PLAN SELECT SUM(tutar) FROM siparis WHERE musteri = 42;
SELECT SUM(tutar) FROM siparis WHERE musteri = 42;

-- musteri sütununa bir indeks
CREATE INDEX siparis_musteri ON siparis(musteri);

-- Artık yalnızca o müşterinin satırlarına gider (SEARCH ... USING INDEX)
EXPLAIN QUERY PLAN SELECT SUM(tutar) FROM siparis WHERE musteri = 42;
SELECT SUM(tutar) FROM siparis WHERE musteri = 42;
`,
    },
  },
  {
    id: "tx", title: "İşlemler (transaction)", desc: "BEGIN, COMMIT, ROLLBACK", active: "sorgular.sql",
    files: {
      "kurulum.sql": `CREATE TABLE hesap (ad TEXT PRIMARY KEY, bakiye INTEGER NOT NULL CHECK (bakiye >= 0));
INSERT INTO hesap VALUES ('Ayşe', 100), ('Mehmet', 50);
`,
      "sorgular.sql": `-- Ayşe'den Mehmet'e 30 TL: iki değişiklik ya birlikte olur ya hiç olmaz
BEGIN;
UPDATE hesap SET bakiye = bakiye - 30 WHERE ad = 'Ayşe';
UPDATE hesap SET bakiye = bakiye + 30 WHERE ad = 'Mehmet';
COMMIT;
SELECT * FROM hesap;

-- Vazgeçilen bir işlem: ROLLBACK her şeyi geri alır
BEGIN;
DELETE FROM hesap;
SELECT COUNT(*) AS kalan FROM hesap;
ROLLBACK;
SELECT * FROM hesap;
`,
    },
  },
];

const en = [
  {
    id: "first", title: "First queries", desc: "SELECT, WHERE, ORDER BY", active: "queries.sql",
    files: {
      "setup.sql": `-- This file builds the tables before each Run (in the temporary database).
CREATE TABLE student (
    id     INTEGER PRIMARY KEY,
    name   TEXT NOT NULL,
    city   TEXT,
    score  INTEGER
);

INSERT INTO student (name, city, score) VALUES
    ('Alice', 'London',     92),
    ('Bob',   'Leeds',      78),
    ('Carol', 'Manchester', 85),
    ('Dan',   'London',     64),
    ('Erin',  'Bristol',    99),
    ('Frank', 'Leeds',      71);
`,
      "queries.sql": `-- Run runs the queries in this file in order; each SELECT shows as a table.
-- Select part of the file and press Run to run only that part.

-- All students
SELECT * FROM student;

-- Only those in London
SELECT name, score FROM student WHERE city = 'London';

-- Highest score first
SELECT name, score FROM student ORDER BY score DESC;

-- How many scored 80 or more?
SELECT COUNT(*) AS passed FROM student WHERE score >= 80;
`,
    },
  },
  {
    id: "join", title: "Joining tables", desc: "JOIN, GROUP BY, HAVING", active: "queries.sql",
    files: {
      "setup.sql": `CREATE TABLE student (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE course  (id INTEGER PRIMARY KEY, name TEXT NOT NULL, credits INTEGER);
CREATE TABLE enrolment (
    student_id INTEGER REFERENCES student(id),
    course_id  INTEGER REFERENCES course(id),
    grade      INTEGER,
    PRIMARY KEY (student_id, course_id)
);

INSERT INTO student (id, name) VALUES (1, 'Alice'), (2, 'Bob'), (3, 'Carol'), (4, 'Dan');
INSERT INTO course (id, name, credits) VALUES (1, 'Programming', 6), (2, 'Data Structures', 5), (3, 'Databases', 4);
INSERT INTO enrolment VALUES
    (1, 1, 90), (1, 2, 85), (1, 3, 95),
    (2, 1, 60), (2, 3, 72),
    (3, 2, 88), (3, 3, 79);
`,
      "queries.sql": `-- Who got what in which course? (two JOINs)
SELECT s.name AS student, c.name AS course, e.grade
FROM enrolment e
JOIN student s ON s.id = e.student_id
JOIN course c  ON c.id = e.course_id
ORDER BY s.name, c.name;

-- Each student's average (Dan, with no courses, shows too: LEFT JOIN)
SELECT s.name, COUNT(e.course_id) AS courses, ROUND(AVG(e.grade), 1) AS average
FROM student s
LEFT JOIN enrolment e ON e.student_id = s.id
GROUP BY s.id
ORDER BY average DESC;

-- Courses with an average above 80
SELECT c.name, AVG(e.grade) AS average
FROM course c JOIN enrolment e ON e.course_id = c.id
GROUP BY c.id
HAVING AVG(e.grade) > 80;
`,
    },
  },
  {
    id: "index", title: "Indexes", desc: "What an index changes, with EXPLAIN QUERY PLAN", active: "queries.sql",
    files: {
      "setup.sql": `-- A table of 50,000 rows: the numbers come from a recursive query
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer INTEGER, amount REAL);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50000)
INSERT INTO orders (customer, amount) SELECT i % 1000, (i * 37) % 500 FROM n;
`,
      "queries.sql": `-- With no index SQLite reads the whole table (SCAN)
EXPLAIN QUERY PLAN SELECT SUM(amount) FROM orders WHERE customer = 42;
SELECT SUM(amount) FROM orders WHERE customer = 42;

-- An index on the customer column
CREATE INDEX orders_customer ON orders(customer);

-- Now it goes straight to that customer's rows (SEARCH ... USING INDEX)
EXPLAIN QUERY PLAN SELECT SUM(amount) FROM orders WHERE customer = 42;
SELECT SUM(amount) FROM orders WHERE customer = 42;
`,
    },
  },
  {
    id: "tx", title: "Transactions", desc: "BEGIN, COMMIT, ROLLBACK", active: "queries.sql",
    files: {
      "setup.sql": `CREATE TABLE account (name TEXT PRIMARY KEY, balance INTEGER NOT NULL CHECK (balance >= 0));
INSERT INTO account VALUES ('Alice', 100), ('Bob', 50);
`,
      "queries.sql": `-- 30 from Alice to Bob: both changes happen, or neither does
BEGIN;
UPDATE account SET balance = balance - 30 WHERE name = 'Alice';
UPDATE account SET balance = balance + 30 WHERE name = 'Bob';
COMMIT;
SELECT * FROM account;

-- A transaction given up: ROLLBACK undoes all of it
BEGIN;
DELETE FROM account;
SELECT COUNT(*) AS left_over FROM account;
ROLLBACK;
SELECT * FROM account;
`,
    },
  },
];

export const SQL_EXAMPLES = { tr, en };

// the files of a new empty SQL project
export function sqlStarter(ui) {
  return ui === "en"
    ? { active: "queries.sql", files: { "setup.sql": "-- The tables, built before each Run in the temporary database\nCREATE TABLE item (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO item (name) VALUES ('first'), ('second');\n", "queries.sql": "SELECT * FROM item;\n" } }
    : { active: "sorgular.sql", files: { "kurulum.sql": "-- Tablolar: geçici veritabanında her Çalıştır'dan önce kurulur\nCREATE TABLE kayit (id INTEGER PRIMARY KEY, ad TEXT);\nINSERT INTO kayit (ad) VALUES ('ilk'), ('ikinci');\n", "sorgular.sql": "SELECT * FROM kayit;\n" } };
}
