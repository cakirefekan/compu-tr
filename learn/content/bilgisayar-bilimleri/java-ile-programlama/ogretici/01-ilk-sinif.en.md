---
title: Your first class
slug: first-class
summary: Write a Student class, make objects from it, call its method.
time: 20 min
---
In this tutorial you will write a `Student` class and make two objects from it.

## Run the program

Run the program in the editor with **Run**.

```java computr data-title="Student"
public class Main {
    static class Student {
        String name;
        int grade;

        Student(String name, int grade) {
            this.name = name;
            this.grade = grade;
        }

        boolean passed() {
            return grade >= 50;
        }
    }

    public static void main(String[] args) {
        Student ada = new Student("Ada", 82);
        Student can = new Student("Can", 45);
        System.out.println(ada.name + " passed? " + ada.passed());
        System.out.println(can.name + " passed? " + can.passed());
    }
}
```

You should see two lines in the console: `true` for Ada, `false` for Can.

## What happened

- `class Student` is a template: it says every student will have a name and a grade.
- `new Student("Ada", 82)` makes an **object** from this template. The values in brackets go to the **constructor** (`Student(String name, int grade)`).
- `ada.passed()` calls that object's method; the method looks at its own object's `grade`.

## Add one yourself

Add a third student: `Student deniz = new Student("Deniz", 50);` and print a line for them too. What does it print when the grade is exactly 50? Why?

A closer look at the difference between a class and an object: [Classes and objects](~/aciklama/sinif-ve-nesne).
