// Ready-made C example projects, in Turkish and English. Each: {id, title, desc, files, active}.

const tr = [
  {
    id: "hello", title: "Merhaba Dünya", desc: "İlk C programı", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

int main(void) {
    printf("Merhaba Dünya!\\n");

    int yil = 2026;
    printf("C ile ilk programım, %d\\n", yil);

    for (int i = 1; i <= 5; i++) {
        printf("%d x %d = %d\\n", i, i, i * i);
    }
    return 0;
}
`,
    },
  },
  {
    id: "scanf", title: "scanf ile girdi", desc: "Konsoldan sayı ve kelime okuma", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

// Program girdi beklediğinde alttaki konsola yazıp Enter'a basın.
int main(void) {
    char ad[50];
    printf("Adınız: ");
    scanf("%49s", ad);

    int n;
    printf("Kaç not gireceksiniz? ");
    scanf("%d", &n);

    double toplam = 0;
    for (int i = 1; i <= n; i++) {
        double not;
        printf("%d. not: ", i);
        scanf("%lf", &not);
        toplam += not;
    }

    printf("Merhaba %s!\\n", ad);
    if (n > 0) {
        printf("Ortalamanız: %.2f\\n", toplam / n);
    }
    return 0;
}
`,
    },
  },
  {
    id: "arrays", title: "Diziler ve fonksiyonlar", desc: "Dizi, döngü, fonksiyona dizi geçirme", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

#define BOYUT 8

int en_buyuk(const int dizi[], int n) {
    int eb = dizi[0];
    for (int i = 1; i < n; i++) {
        if (dizi[i] > eb) {
            eb = dizi[i];
        }
    }
    return eb;
}

double ortalama(const int dizi[], int n) {
    int toplam = 0;
    for (int i = 0; i < n; i++) {
        toplam += dizi[i];
    }
    return (double) toplam / n;
}

void sirala(int dizi[], int n) {        // kabarcık sıralaması
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (dizi[j] > dizi[j + 1]) {
                int gecici = dizi[j];
                dizi[j] = dizi[j + 1];
                dizi[j + 1] = gecici;
            }
        }
    }
}

void yazdir(const int dizi[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d ", dizi[i]);
    }
    printf("\\n");
}

int main(void) {
    int notlar[BOYUT] = {72, 45, 90, 61, 88, 33, 79, 54};

    printf("Notlar:   ");
    yazdir(notlar, BOYUT);
    printf("En büyük: %d\\n", en_buyuk(notlar, BOYUT));
    printf("Ortalama: %.2f\\n", ortalama(notlar, BOYUT));

    sirala(notlar, BOYUT);
    printf("Sıralı:   ");
    yazdir(notlar, BOYUT);
    return 0;
}
`,
    },
  },
  {
    id: "pointers", title: "İşaretçiler", desc: "Adres, *, &, takas, dizi ve işaretçi", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

void takas(int *a, int *b) {
    int gecici = *a;
    *a = *b;
    *b = gecici;
}

int main(void) {
    int x = 5, y = 9;
    int *p = &x;

    printf("x = %d, p'nin gösterdiği değer = %d\\n", x, *p);
    *p = 42;                       // x'i işaretçi üzerinden değiştir
    printf("x şimdi %d\\n", x);

    printf("takastan önce:  x = %d, y = %d\\n", x, y);
    takas(&x, &y);
    printf("takastan sonra: x = %d, y = %d\\n", x, y);

    int dizi[] = {10, 20, 30, 40};
    int *q = dizi;                 // dizinin adı ilk elemanın adresidir
    for (int i = 0; i < 4; i++) {
        printf("dizi[%d] = %d = *(q + %d) = %d\\n", i, dizi[i], i, *(q + i));
    }
    return 0;
}
`,
    },
  },
  {
    id: "structs", title: "Yapılar (struct)", desc: "struct, struct dizisi, işaretçiyle erişim", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include <string.h>

struct ogrenci {
    char ad[30];
    int vize;
    int final;
};

double ortalama(const struct ogrenci *o) {
    return o->vize * 0.4 + o->final * 0.6;
}

int main(void) {
    struct ogrenci sinif[3] = {
        {"Ayşe", 85, 92},
        {"Mehmet", 70, 64},
        {"Zeynep", 45, 58},
    };

    for (int i = 0; i < 3; i++) {
        printf("%-8s ortalama %5.1f\\n", sinif[i].ad, ortalama(&sinif[i]));
    }

    struct ogrenci yeni;
    strcpy(yeni.ad, "Can");
    yeni.vize = 100;
    yeni.final = 80;
    printf("%s: %.1f\\n", yeni.ad, ortalama(&yeni));
    return 0;
}
`,
    },
  },
  {
    id: "modules", title: "Birden çok dosya", desc: "Başlık dosyası (.h) ve ayrı .c dosyası", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include "hesap.h"

int main(void) {
    int n;
    printf("Bir sayı girin: ");
    if (scanf("%d", &n) != 1) {
        printf("Bu bir sayı değil.\\n");
        return 1;
    }

    printf("%d! = %lld\\n", n, faktoriyel(n));

    printf("%d sayısına kadar asal sayılar:", n);
    for (int i = 2; i <= n; i++) {
        if (asal_mi(i)) {
            printf(" %d", i);
        }
    }
    printf("\\n");
    return 0;
}
`,
      "hesap.h": `#ifndef HESAP_H
#define HESAP_H

long long faktoriyel(int n);
int asal_mi(int n);

#endif
`,
      "hesap.c": `#include "hesap.h"

long long faktoriyel(int n) {
    long long sonuc = 1;
    for (int i = 2; i <= n; i++) {
        sonuc *= i;
    }
    return sonuc;
}

int asal_mi(int n) {
    if (n < 2) {
        return 0;
    }
    for (int d = 2; d * d <= n; d++) {
        if (n % d == 0) {
            return 0;
        }
    }
    return 1;
}
`,
    },
  },
  {
    id: "strings", title: "Karakter dizileri", desc: "strlen, strcmp, ters çevirme, harf sayma", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include <string.h>
#include <ctype.h>

void ters_cevir(char *s) {
    int n = strlen(s);
    for (int i = 0; i < n / 2; i++) {
        char c = s[i];
        s[i] = s[n - 1 - i];
        s[n - 1 - i] = c;
    }
}

int main(void) {
    char kelime[100];
    printf("Bir kelime yazın (Türkçe karakter kullanmadan): ");
    scanf("%99s", kelime);

    printf("Uzunluk: %zu\\n", strlen(kelime));

    int sesli = 0;
    for (int i = 0; kelime[i] != '\\0'; i++) {
        if (strchr("aeiouAEIOU", kelime[i]) != NULL) {
            sesli++;
        }
    }
    printf("Sesli harf sayısı: %d\\n", sesli);

    char kopya[100];
    strcpy(kopya, kelime);
    ters_cevir(kopya);
    printf("Tersi: %s\\n", kopya);
    printf(strcmp(kelime, kopya) == 0 ? "Bu bir palindrom.\\n" : "Bu bir palindrom değil.\\n");

    for (int i = 0; kelime[i]; i++) {
        kelime[i] = toupper((unsigned char) kelime[i]);
    }
    printf("Büyük harflerle: %s\\n", kelime);
    return 0;
}
`,
    },
  },
  {
    id: "malloc", title: "Dinamik bellek", desc: "malloc, realloc, free", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include <stdlib.h>

// Sayıları 0 girilene kadar okur; dizi doldukça büyütülür.
int main(void) {
    int kapasite = 2, adet = 0;
    int *sayilar = malloc(kapasite * sizeof(int));
    if (sayilar == NULL) {
        return 1;
    }

    printf("Sayıları girin (bitirmek için 0):\\n");
    int x;
    while (scanf("%d", &x) == 1 && x != 0) {
        if (adet == kapasite) {
            kapasite *= 2;
            sayilar = realloc(sayilar, kapasite * sizeof(int));
            printf("(dizi %d elemanlık oldu)\\n", kapasite);
        }
        sayilar[adet++] = x;
    }

    long toplam = 0;
    for (int i = 0; i < adet; i++) {
        toplam += sayilar[i];
    }
    printf("%d sayı girildi, toplamı %ld\\n", adet, toplam);

    free(sayilar);
    return 0;
}
`,
    },
  },
];

const en = [
  {
    id: "hello", title: "Hello World", desc: "A first C program", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

int main(void) {
    printf("Hello World!\\n");

    int year = 2026;
    printf("My first C program, %d\\n", year);

    for (int i = 1; i <= 5; i++) {
        printf("%d x %d = %d\\n", i, i, i * i);
    }
    return 0;
}
`,
    },
  },
  {
    id: "scanf", title: "Input with scanf", desc: "Reading numbers and words from the console", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

// When the program waits for input, type in the console below and press Enter.
int main(void) {
    char name[50];
    printf("Your name: ");
    scanf("%49s", name);

    int n;
    printf("How many grades? ");
    scanf("%d", &n);

    double sum = 0;
    for (int i = 1; i <= n; i++) {
        double grade;
        printf("Grade %d: ", i);
        scanf("%lf", &grade);
        sum += grade;
    }

    printf("Hello %s!\\n", name);
    if (n > 0) {
        printf("Your average: %.2f\\n", sum / n);
    }
    return 0;
}
`,
    },
  },
  {
    id: "arrays", title: "Arrays and functions", desc: "Arrays, loops, passing an array to a function", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

#define SIZE 8

int largest(const int a[], int n) {
    int max = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] > max) {
            max = a[i];
        }
    }
    return max;
}

double average(const int a[], int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) {
        sum += a[i];
    }
    return (double) sum / n;
}

void sort(int a[], int n) {             // bubble sort
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                int tmp = a[j];
                a[j] = a[j + 1];
                a[j + 1] = tmp;
            }
        }
    }
}

void print(const int a[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }
    printf("\\n");
}

int main(void) {
    int grades[SIZE] = {72, 45, 90, 61, 88, 33, 79, 54};

    printf("Grades:  ");
    print(grades, SIZE);
    printf("Largest: %d\\n", largest(grades, SIZE));
    printf("Average: %.2f\\n", average(grades, SIZE));

    sort(grades, SIZE);
    printf("Sorted:  ");
    print(grades, SIZE);
    return 0;
}
`,
    },
  },
  {
    id: "pointers", title: "Pointers", desc: "Addresses, *, &, swap, arrays and pointers", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>

void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void) {
    int x = 5, y = 9;
    int *p = &x;

    printf("x = %d, the value p points to = %d\\n", x, *p);
    *p = 42;                       // change x through the pointer
    printf("x is now %d\\n", x);

    printf("before swap: x = %d, y = %d\\n", x, y);
    swap(&x, &y);
    printf("after swap:  x = %d, y = %d\\n", x, y);

    int a[] = {10, 20, 30, 40};
    int *q = a;                    // an array's name is the address of its first element
    for (int i = 0; i < 4; i++) {
        printf("a[%d] = %d = *(q + %d) = %d\\n", i, a[i], i, *(q + i));
    }
    return 0;
}
`,
    },
  },
  {
    id: "structs", title: "Structures (struct)", desc: "struct, arrays of structs, access through a pointer", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include <string.h>

struct student {
    char name[30];
    int midterm;
    int final;
};

double average(const struct student *s) {
    return s->midterm * 0.4 + s->final * 0.6;
}

int main(void) {
    struct student group[3] = {
        {"Alice", 85, 92},
        {"Bob", 70, 64},
        {"Carol", 45, 58},
    };

    for (int i = 0; i < 3; i++) {
        printf("%-6s average %5.1f\\n", group[i].name, average(&group[i]));
    }

    struct student s;
    strcpy(s.name, "Dave");
    s.midterm = 100;
    s.final = 80;
    printf("%s: %.1f\\n", s.name, average(&s));
    return 0;
}
`,
    },
  },
  {
    id: "modules", title: "Several files", desc: "A header file (.h) and a separate .c file", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include "mathutil.h"

int main(void) {
    int n;
    printf("Enter a number: ");
    if (scanf("%d", &n) != 1) {
        printf("That is not a number.\\n");
        return 1;
    }

    printf("%d! = %lld\\n", n, factorial(n));

    printf("Primes up to %d:", n);
    for (int i = 2; i <= n; i++) {
        if (is_prime(i)) {
            printf(" %d", i);
        }
    }
    printf("\\n");
    return 0;
}
`,
      "mathutil.h": `#ifndef MATHUTIL_H
#define MATHUTIL_H

long long factorial(int n);
int is_prime(int n);

#endif
`,
      "mathutil.c": `#include "mathutil.h"

long long factorial(int n) {
    long long result = 1;
    for (int i = 2; i <= n; i++) {
        result *= i;
    }
    return result;
}

int is_prime(int n) {
    if (n < 2) {
        return 0;
    }
    for (int d = 2; d * d <= n; d++) {
        if (n % d == 0) {
            return 0;
        }
    }
    return 1;
}
`,
    },
  },
  {
    id: "strings", title: "Strings", desc: "strlen, strcmp, reversing, counting letters", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include <string.h>
#include <ctype.h>

void reverse(char *s) {
    int n = strlen(s);
    for (int i = 0; i < n / 2; i++) {
        char c = s[i];
        s[i] = s[n - 1 - i];
        s[n - 1 - i] = c;
    }
}

int main(void) {
    char word[100];
    printf("Type a word: ");
    scanf("%99s", word);

    printf("Length: %zu\\n", strlen(word));

    int vowels = 0;
    for (int i = 0; word[i] != '\\0'; i++) {
        if (strchr("aeiouAEIOU", word[i]) != NULL) {
            vowels++;
        }
    }
    printf("Vowels: %d\\n", vowels);

    char copy[100];
    strcpy(copy, word);
    reverse(copy);
    printf("Reversed: %s\\n", copy);
    printf(strcmp(word, copy) == 0 ? "It is a palindrome.\\n" : "It is not a palindrome.\\n");

    for (int i = 0; word[i]; i++) {
        word[i] = toupper((unsigned char) word[i]);
    }
    printf("In capitals: %s\\n", word);
    return 0;
}
`,
    },
  },
  {
    id: "malloc", title: "Dynamic memory", desc: "malloc, realloc, free", active: "main.c",
    files: {
      "main.c": `#include <stdio.h>
#include <stdlib.h>

// Reads numbers until 0; the array grows as it fills up.
int main(void) {
    int capacity = 2, count = 0;
    int *numbers = malloc(capacity * sizeof(int));
    if (numbers == NULL) {
        return 1;
    }

    printf("Enter numbers (0 to finish):\\n");
    int x;
    while (scanf("%d", &x) == 1 && x != 0) {
        if (count == capacity) {
            capacity *= 2;
            numbers = realloc(numbers, capacity * sizeof(int));
            printf("(the array now holds %d)\\n", capacity);
        }
        numbers[count++] = x;
    }

    long sum = 0;
    for (int i = 0; i < count; i++) {
        sum += numbers[i];
    }
    printf("%d numbers entered, their sum is %ld\\n", count, sum);

    free(numbers);
    return 0;
}
`,
    },
  },
];

export const C_EXAMPLES = { tr, en };
