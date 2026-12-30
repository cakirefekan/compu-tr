---
title: What is a pipe?
slug: what-is-a-pipe
summary: Unix's idea of "small tools" and what is behind the | sign.
---
When you type `sort notes.txt | uniq -c`, two separate programs start running at the same time. Between them is a small piece of memory the operating system keeps: a **pipe**.

## Written at one end, read at the other

Every program has a standard output and a standard input. Normally the output goes to the screen and the input comes from the keyboard. When the shell sees `|`, it connects the left program's output to the pipe's writing end and the right program's input to its reading end. Neither program knows: `uniq` cannot tell whether it is reading from the keyboard or from `sort`.

## Why it matters so much

In the 1970s, the people who wrote Unix wanted each program to do one job well and to take text and give text. Pipes made it possible to join these small programs without any of them knowing the others. Many systems that process data are still built on the same idea today: small steps joined together.

## It flows

A pipe does not wait for the whole output to be finished. As `sort` writes, `uniq` reads; if the pipe is full the writer waits, if it is empty the reader waits. So even very large files can go through pipes: no step has to hold all the data in memory at once. (`sort` is the exception: to sort, it has to see everything.)

## The next step

Programs running at the same time, waiting and sending each other signals are the subject of operating systems. The [Operating systems](/bilgisayar-bilimleri/isletim-sistemleri/) course goes into it.
