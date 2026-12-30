---
title: First commands
slug: first-commands
summary: See what is in a folder, look inside a file, count its lines.
time: 10 min
---
In this tutorial you will type your first commands into a terminal. By the end you will be able to find out how many lines a file has with a single command.

## Look at the folder

In the terminal below, `ls` is already typed at the prompt. Press **Enter**.

:::terminal data-cmd="ls"
List the files in the folder with ls.
```text shopping.txt
bread
milk
eggs
cheese
tomatoes
```
```text notes.txt
Going to the market on Friday.
```
```expect
notes.txt  shopping.txt
```
:::

`ls` lists the files in the folder you are in. You should see two files, `notes.txt` and `shopping.txt`, and the terminal says "✓ Correct!".

## Look inside a file

Now type this into the same terminal and press Enter:

```sh
cat shopping.txt
```

`cat` writes a file's contents to the screen. You should see five lines, from bread to tomatoes.

## Count the lines

Finally, let the terminal count how many items are on the shopping list. Find the right command in the exercise below.

:::terminal
Print how many lines the file shopping.txt has.
```text shopping.txt
bread
milk
eggs
cheese
tomatoes
```
```step Look at the file
cat shopping.txt
```
```expect
5 shopping.txt
```
:::

> **Tip:** the command for counting is `wc` (word count), with the `-l` option for lines: `wc -l shopping.txt`.

When you see the right output the terminal says "✓ Correct!" again. Once both exercises are solved, this tutorial counts as done.

## What you learned

- `ls` lists what is in a folder, `cat` prints a file, `wc -l` counts its lines.
- A command is its name followed by options (`-l`) and file names.

In the next tutorial you will join these small commands together.
