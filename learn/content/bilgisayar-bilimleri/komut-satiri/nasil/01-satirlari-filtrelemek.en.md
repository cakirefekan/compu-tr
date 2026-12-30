---
title: Finding the lines that contain a word
slug: find-lines
summary: Filtering with grep, ignoring case, counting matches.
---
This recipe shows how to find the lines of a file that contain a given word. It assumes you know how to type a command; if not, finish the [First commands](~/ogretici/ilk-komutlar) tutorial first.

## Find the lines

```sh
grep error app.log
```

## Ignore upper and lower case

```sh
grep -i error app.log
```

## Only find out how many there are

```sh
grep -c error app.log
```

## Find the lines without the word

```sh
grep -v error app.log
```

Try it:

:::terminal data-cmd="grep -i error app.log"
```text app.log
10:02 started
10:03 ERROR: disk full
10:04 still running
10:05 error: connection lost
10:06 finished
```
:::

All the options: [Basic commands](~/basvuru/temel-komutlar#grep).
