---
title: Your first C program
slug: first-c-program
summary: Compile and run a program that greets the screen, then change it.
time: 15 min
---
In this tutorial you will compile and run a C program, then change it to print something else.

## Run the program

The editor above the terminal has `hello.c` open. Press **Run** (or Ctrl+Enter).

:::terminal
Change the program so that it prints exactly Hello, compu!
```c hello.c
#include <stdio.h>

int main(void) {
    printf("Hello, world!\n");
    return 0;
}
```
```expect
Hello, compu!
```
:::

Two things happen in the terminal: first `gcc hello.c -o hello` compiles the program, then `./hello` runs it. You should see `Hello, world!` on the screen.

## Change it

In the editor, write `compu` instead of `world` and press **Run** again. The exercise is done when it prints `Hello, compu!`.

> **Note:** don't delete the `\n` at the end of the line. It means "go to a new line"; without it the next prompt is written on the same line.

## Make a mistake

Now make a mistake on purpose: delete the `;` at the end of the `printf(...)` line and run. The compiler does not run the program; it tells you the line of the error and what it expected. Put the semicolon back.

## What you learned

- A C program starts at the `main` function.
- `printf` writes to the screen; `\n` ends the line.
- Code is first compiled (`gcc`), then run (`./hello`). [What does a compiler do?](~/aciklama/derleyici-ne-yapar) explains what the compiler does.
