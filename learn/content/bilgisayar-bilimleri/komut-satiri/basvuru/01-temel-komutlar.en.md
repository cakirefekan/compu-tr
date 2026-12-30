---
title: Basic commands
slug: basic-commands
summary: The commands used in this course and their most common options.
---
The commands are in alphabetical order. Each is given with its common options only; `command --help` in the terminal shows all of them.

## cat

`cat [file...]`: prints the files one after the other. With no file, prints its input.

## grep

`grep [options] pattern [file...]`: prints the lines that match the pattern.

| Option | Meaning |
|---|---|
| `-i` | Ignore upper and lower case |
| `-v` | Print the lines that do not match |
| `-c` | Print how many lines match, not the lines |
| `-n` | Print line numbers too |

## ls

`ls [options] [folder]`: lists what is in a folder. `-l` in detail, `-a` with hidden files.

## sort

`sort [options] [file...]`: sorts lines.

| Option | Meaning |
|---|---|
| `-n` | Sort as numbers |
| `-r` | Sort in reverse |
| `-u` | Drop repeats |

## uniq

`uniq [options] [file]`: turns identical lines that follow each other into one. `-c` writes in front of each line how many there were. It only looks at neighbouring lines, so it mostly comes after `sort`.

## wc

`wc [options] [file...]`: counts. `-l` lines, `-w` words, `-c` bytes.

## Operators

| Written | Meaning |
|---|---|
| `a \| b` | The output of `a` becomes the input of `b` |
| `a > file` | Writes the output to a file (from the start) |
| `a >> file` | Adds the output to the end of a file |
| `a < file` | Takes the input from a file |
