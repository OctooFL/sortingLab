/*
 * Insertion Sort
 * ---------------------------------------------------------------
 * Mantiene ordinata la sottolista sinistra A[0..i-1]. A ogni passo
 * estrae key = A[i], sposta di una posizione a destra gli elementi
 * maggiori di key e inserisce key nel "buco" rimasto libero.
 *
 * Tempo:  O(n) caso migliore (array gia' ordinato),
 *         O(n^2) caso medio e peggiore (array in ordine inverso)
 * Spazio: O(1) ausiliario  -  in-place, stabile
 *
 * Compilazione:  gcc -std=c99 -Wall -Wextra -o insertion_sort insertion_sort.c
 * Uso:           ./insertion_sort 5 2 9 1 7    (senza argomenti usa un esempio)
 */
#include <stdio.h>
#include <stdlib.h>

void insertion_sort(int a[], int n)
{
    for (int i = 1; i < n; i++) {
        int key = a[i];                   /* elemento da inserire */
        int j = i - 1;

        /* Sposta a destra gli elementi della parte ordinata maggiori di key.
           Il confronto stretto (>) rende l'algoritmo stabile. */
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }

        a[j + 1] = key;                   /* inserimento nella posizione corretta */
        /* Invariante: A[0..i] e' ordinato */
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
    insertion_sort(a, n);
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
