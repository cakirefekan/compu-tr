#include <stdio.h>

/* Sums the numbers on stdin (tests/embed-host-programs.html): ./topla < sayilar.txt */
int main(int argc, char **argv) {
    long n, sum = 0;
    int count = 0;
    while (scanf("%ld", &n) == 1) { sum += n; count++; }
    printf("%s: %d sayı, toplam %ld\n", argc > 1 ? argv[1] : "topla", count, sum);
    return count ? 0 : 1;
}
