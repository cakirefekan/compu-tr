---
title: printf formats
slug: printf-formats
summary: Format specifiers, width, precision and escape sequences.
---
`printf(format, values...)` writes the format text, putting the next value in place of each specifier that starts with `%`.

## Specifiers

| Specifier | Type | Example | Output |
|---|---|---|---|
| `%d` | `int` | `printf("%d", 42)` | `42` |
| `%ld` | `long` | `printf("%ld", 5L)` | `5` |
| `%u` | `unsigned int` | `printf("%u", 7u)` | `7` |
| `%f` | `double` | `printf("%f", 2.5)` | `2.500000` |
| `%c` | `char` | `printf("%c", 'A')` | `A` |
| `%s` | `char *` | `printf("%s", "apple")` | `apple` |
| `%x` | `int`, hexadecimal | `printf("%x", 255)` | `ff` |
| `%p` | pointer | `printf("%p", &x)` | an address |
| `%%` | | `printf("%%")` | `%` |

## Width and precision

| Written | Meaning | Example | Output |
|---|---|---|---|
| `%5d` | At least 5 characters, right-aligned | `printf("[%5d]", 42)` | `[   42]` |
| `%-5d` | Left-aligned | `printf("[%-5d]", 42)` | `[42   ]` |
| `%05d` | Padded with zeros | `printf("%05d", 42)` | `00042` |
| `%.2f` | 2 digits after the point | `printf("%.2f", 3.14159)` | `3.14` |
| `%8.3f` | Width 8, 3 digits | `printf("[%8.3f]", 3.14159)` | `[   3.142]` |

## Escape sequences

| Written | Meaning |
|---|---|
| `\n` | New line |
| `\t` | Tab |
| `\\` | Backslash |
| `\"` | Double quote |
