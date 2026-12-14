/*
 * Selection Sort
 * ---------------------------------------------------------------
 * A ogni iterazione i cerca il minimo nella parte non ordinata
 * A[i..n-1] e lo scambia con A[i]. Dopo l'iterazione i, il prefisso
 * A[0..i] contiene gli i+1 elementi piu' piccoli, gia' in ordine.
 *
 * Tempo:  O(n^2) in tutti i casi (i confronti non dipendono dall'input)
 * Spazio: O(1) ausiliario  -  in-place, NON stabile
 *
 * Compilazione:  gcc -std=c99 -Wall -Wextra -o selection_sort selection_sort.c
 * Uso:           ./selection_sort 5 2 9 1 7    (senza argomenti usa un esempio)
 */
#include <stdio.h>
#include <stdlib.h>

/* Scambia il contenuto di due celle di memoria. */
static void swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

void selection_sort(int a[], int n)
{
    for (int i = 0; i < n - 1; i++) {
        int min = i;                      /* indice del minimo provvisorio */

        /* Scansione della parte non ordinata A[i+1..n-1] */
        for (int j = i + 1; j < n; j++) {
            if (a[j] < a[min]) {
                min = j;                  /* trovato un nuovo minimo */
            }
        }

        /* Porta il minimo in posizione i (solo se serve) */
        if (min != i) {
            swap(&a[i], &a[min]);
        }
        /* Invariante: A[0..i] e' ordinato e definitivo */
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
    selection_sort(a, n);
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
