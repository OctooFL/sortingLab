/*
 * Bubble Sort (con terminazione anticipata)
 * ---------------------------------------------------------------
 * Confronta coppie adiacenti e le scambia se fuori ordine. Alla fine
 * della passata i il massimo della parte non ordinata "affiora" in
 * posizione n-1-i. Se in una passata non avviene alcuno scambio,
 * l'array e' gia' ordinato e l'algoritmo termina.
 *
 * Tempo:  O(n) caso migliore (grazie al flag swapped),
 *         O(n^2) caso medio e peggiore
 * Spazio: O(1) ausiliario  -  in-place, stabile
 *
 * Compilazione:  gcc -std=c99 -Wall -Wextra -o bubble_sort bubble_sort.c
 * Uso:           ./bubble_sort 5 2 9 1 7    (senza argomenti usa un esempio)
 */
#include <stdio.h>
#include <stdlib.h>

static void swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

void bubble_sort(int a[], int n)
{
    for (int i = 0; i < n - 1; i++) {
        int swapped = 0;

        /* Gli ultimi i elementi sono gia' nella posizione finale */
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {        /* > stretto: stabile */
                swap(&a[j], &a[j + 1]);
                swapped = 1;
            }
        }

        if (!swapped) {
            break;                        /* nessuno scambio: array ordinato */
        }
    }
}

static void print_array(const int a[], int n)
{
    for (int i = 0; i < n; i++) {
        printf("%d%s", a[i], (i < n - 1) ? " " : "\n");
    }
}

int main(int argc, char *argv[])
{
    int sample[] = {29, 10, 14, 37, 13, 5, 42, 21};
    int n = (argc > 1) ? argc - 1 : (int)(sizeof sample / sizeof sample[0]);
    int *a = malloc((size_t)n * sizeof *a);
    if (a == NULL) {
        return 1;
    }
    for (int i = 0; i < n; i++) {
        a[i] = (argc > 1) ? atoi(argv[i + 1]) : sample[i];
    }

    printf("Prima: ");
    print_array(a, n);
    bubble_sort(a, n);
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
