---
title: Joining commands with pipes
slug: pipes
summary: Give one command's output to another; sort, and count repeats.
time: 15 min
---
In this tutorial you will chain commands with the `|` (pipe) sign. By the end you will have written a command that finds the most frequent words in a file.

## Sort

A class wrote down everyone's favourite fruit in the file `notes.txt`. Press the **Sort** button.

:::terminal
Print how many times each fruit appears in notes.txt, the most frequent first.
```text notes.txt
apple
pear
apple
cherry
apple
pear
```
```step Look at the file
cat notes.txt
```
```step Sort
sort notes.txt
```
```step Count repeats
sort notes.txt | uniq -c
```
```expect
      3 apple
      2 pear
      1 cherry
```
:::

`sort` puts the lines in alphabetical order; the same fruits end up one under the other.

## Count repeats

The **Count repeats** button runs `sort notes.txt | uniq -c`. `|` gives the output of the command on its left to the one on its right as input. `uniq -c` joins identical lines that follow each other and writes how many there were in front of them.

The output shows apple 3, pear 2, cherry 1, but not yet in the order the task asks for.

## Put the most frequent first

Add one more link to the chain: sort by number (`-n`), largest first (`-r`). Type the command yourself:

```sh
sort notes.txt | uniq -c | sort -nr
```

The exercise is done when you see the right order.

## What you learned

- `|` joins commands: each one does one job well, the chain does the whole job.
- `sort`, `uniq -c` and `sort -nr` together answer the question "which are the most frequent?".

If you wonder what is behind pipes: [What is a pipe?](~/aciklama/boru-nedir).
