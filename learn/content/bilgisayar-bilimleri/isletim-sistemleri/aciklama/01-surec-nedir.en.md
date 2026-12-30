---
title: What is a process?
slug: what-is-a-process
summary: The difference between a program and a process, sharing the processor, and signals.
---
A **program** is a file on the disk. When you run it, the operating system creates a **process**: the program's code, a piece of memory of its own, its open files and the knowledge of "which instruction am I at now". Many processes of the same program can run at the same time.

## Sharing the processor

As there are more processes than cores, the operating system gives each of them a very short time in turn. When a process starts waiting for something (data from the disk, input from the user, the end of `sleep`'s time), it leaves the processor to another. These switches, thousands of times a second, make everything look as if it runs at the same time.

## Signals

A signal is a short notice sent to a process from outside. Ctrl+C sends `INT`, `kill` sends `TERM` by default. A process can catch most signals and tidy up (close its files, for instance); `KILL` cannot be caught and ends the process at once.

## In the terminal on the page

compu.tr's terminal runs a small kernel in the browser: processes, pipes, jobs and signals really exist there. Programs run in separate Web Workers, and the kernel manages their waiting and their signals.
