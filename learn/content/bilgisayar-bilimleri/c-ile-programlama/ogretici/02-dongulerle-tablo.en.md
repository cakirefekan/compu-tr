---
title: A times table with loops
slug: times-table
summary: Print a neatly aligned table with a for loop and printf's formats.
time: 20 min
---
In this tutorial you will print the times table of 7 with a `for` loop.

## Complete the loop

At the moment the program prints only the first line. Change the loop's condition so that it prints all the lines of the table, from 1 to 10.

:::terminal
Print the times table of 7, from 1 to 10.
```c table.c
#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 1; i++) {
        printf("7 x %2d = %2d\n", i, 7 * i);
    }
    return 0;
}
```
```expect
7 x  1 =  7
7 x  2 = 14
7 x  3 = 21
7 x  4 = 28
7 x  5 = 35
7 x  6 = 42
7 x  7 = 49
7 x  8 = 56
7 x  9 = 63
7 x 10 = 70
```
:::

## How the loop works

`for (int i = 1; i <= 10; i++)` has three parts: the start (`i = 1`), the condition (`i <= 10`) and what is done after each round (`i++`, add one to i). As long as the condition is true, what is inside the braces runs again and again.

## Alignment

`%2d` writes a number at least two characters wide; it puts a space in front of one-digit numbers. That keeps the table in a straight column. All the formats: [printf formats](~/basvuru/printf-bicimleri).
