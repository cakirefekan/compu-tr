---
title: printf biçimleri
summary: Biçim belirteçleri, genişlik, duyarlık ve kaçış dizileri.
---
`printf(biçim, değerler...)` biçim metnini yazar; her `%` ile başlayan belirtecin yerine sıradaki değeri koyar.

## Belirteçler

| Belirteç | Tür | Örnek | Çıktı |
|---|---|---|---|
| `%d` | `int` | `printf("%d", 42)` | `42` |
| `%ld` | `long` | `printf("%ld", 5L)` | `5` |
| `%u` | `unsigned int` | `printf("%u", 7u)` | `7` |
| `%f` | `double` | `printf("%f", 2.5)` | `2.500000` |
| `%c` | `char` | `printf("%c", 'A')` | `A` |
| `%s` | `char *` | `printf("%s", "elma")` | `elma` |
| `%x` | `int`, onaltılık | `printf("%x", 255)` | `ff` |
| `%p` | işaretçi | `printf("%p", &x)` | adres |
| `%%` | | `printf("%%")` | `%` |

## Genişlik ve duyarlık

| Yazılış | Anlamı | Örnek | Çıktı |
|---|---|---|---|
| `%5d` | En az 5 karakter, sağa yaslı | `printf("[%5d]", 42)` | `[   42]` |
| `%-5d` | Sola yaslı | `printf("[%-5d]", 42)` | `[42   ]` |
| `%05d` | Sıfırla doldur | `printf("%05d", 42)` | `00042` |
| `%.2f` | Virgülden sonra 2 basamak | `printf("%.2f", 3.14159)` | `3.14` |
| `%8.3f` | 8 genişlik, 3 basamak | `printf("[%8.3f]", 3.14159)` | `[   3.142]` |

## Kaçış dizileri

| Yazılış | Anlamı |
|---|---|
| `\n` | Yeni satır |
| `\t` | Sekme |
| `\\` | Ters bölü |
| `\"` | Çift tırnak |
