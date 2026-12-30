---
title: What does a compiler do?
slug: what-does-a-compiler-do
summary: The way from the text you write to the instructions a processor runs.
---
A processor does not know C. It only runs its own machine instructions: "add these two numbers", "read the value at that address", "if equal, jump there". A compiler turns the text you write into these instructions.

## The stages

1. The **preprocessor** handles the `#include` and `#define` lines; in place of `#include <stdio.h>` it puts the declaration of `printf`.
2. The **compiler** parses the text, checks that it follows the rules (a missing `;` is caught here) and turns it into machine code.
3. The **linker** joins your code with the code of ready-made functions such as `printf` into a single executable file.

`gcc hello.c -o hello` does all three stages and writes the result to a file called `hello`.

## How it happens in the browser

The terminal on the page compiles not for a real processor but for your browser's WebAssembly virtual machine. Your program is not imitated: it is turned into WebAssembly instructions instead of machine code, and the browser really runs them. The rules and error messages are very close to those of a C compiler on a desktop.

## Compiling and interpreting

Languages such as Python are mostly **interpreted**: the program is read and run line by line. C is first compiled as a whole, then run. Compiling means waiting once, but it catches some errors before the program runs, and the program it makes runs fast. Java is in between: it is first compiled to an intermediate code, which is turned into machine code while it runs.
