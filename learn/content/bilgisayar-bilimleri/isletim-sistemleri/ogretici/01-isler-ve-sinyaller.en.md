---
title: Jobs and signals
slug: jobs-and-signals
summary: Run a program in the background, list it, stop it.
time: 15 min
---
In this tutorial you will send a program to the background, list the running jobs and stop one with a signal.

## Run it in the background

A `&` at the end of a command tells the shell "don't wait for it to finish". Press the **Start** button.

:::terminal data-editor="false" data-files="false"
```step Start
sleep 300 &
```
```step List jobs
jobs
```
```step Stop
kill %1
```
:::

The shell writes the job's number (`[1]`) and the process's number, then waits for a new command at once. `sleep 300` goes on sleeping in the background for five minutes.

## List them

**List jobs**: `jobs` shows this shell's jobs in the background. `sleep 300` appears as "Running".

## Stop it

**Stop**: `kill %1` sends a **signal** to job number 1 (`TERM` by default, "terminate"). Press **List jobs** once more: the shell reports once that the job ended (`Terminated`); after that it no longer appears in the list.

## What you learned

- `&` starts a command in the background; `jobs` lists the jobs in the background.
- `kill` sends a signal to a process. The program may catch the signal, or end by the default behaviour.

What processes and signals are: [What is a process?](~/aciklama/surec-nedir).
