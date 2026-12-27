---
title: Classes and objects
slug: classes-and-objects
summary: The difference between a template and what is made from it, and why they are kept apart.
---
An architectural project describes what a building will be like, but nobody lives in it. Many buildings can be built from the same project; each has its own people, its own painted walls. The class is the project, the objects are the buildings.

## State and behaviour

An object has two sides. Its **state** is in its fields (`name`, `grade`) and is separate in each object. Its **behaviour** is its methods (`passed`), and all objects share the same code; but while the code runs, it always looks at its own object's state. `this` is that object.

## Why like this?

In large programs the difficulty is keeping a lot of connected data consistent. Classes put the data and the code that may change it together: if only `Student`'s methods change a student's grade, keeping the grade between 0 and 100 is checked in one place. This idea is called **encapsulation**.

## In memory

Each time `new` is called, a new space is set aside in memory (on the heap). The variable `ada` holds not the object itself but where that space is. That is why `Student b = ada;` does not make a new student: both variables point to the same object.
