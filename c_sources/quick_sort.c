/*
 * Quick Sort (pivot = elemento mediano, partizione di Lomuto)
 * ---------------------------------------------------------------
 * Strategia del pivot: si sceglie l'elemento in posizione centrale
 * mid = lo + (hi - lo) / 2 e lo si sposta in fondo (A[hi]). Poi la
 * partizione di Lomuto porta a sinistra tutti gli elementi < pivot;
 * infine il pivot viene collocato nella sua posizione definitiva i+1.
 * Scegliere l'elemento centrale evita il caso peggiore su array gia'
 * ordinati o in ordine inverso (che col pivot "ultimo" sarebbe O(n^2)).
 *
 * Tempo:  O(n log n) caso migliore e medio, O(n^2) caso peggiore
 *         (es. molti elementi uguali o input costruiti ad hoc)
 * Spazio: O(log n) medio di stack di ricorsione (O(n) nel caso peggiore)
 *         in-place, NON stabile
 *
 * Compilazione:  gcc -std=c99 -Wall -Wextra -o quick_sort quick_sort.c
 * Uso:           ./quick_sort 5 2 9 1 7    (senza argomenti usa un esempio)
 */
#include <stdio.h>
#include <stdlib.h>

static void swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

/* Partiziona A[lo..hi] e restituisce la posizione finale del pivot. */
static int partition(int a[], int lo, int hi)
{
    int mid = lo + (hi - lo) / 2;
    swap(&a[mid], &a[hi]);                /* pivot mediano spostato in fondo */
    int pivot = a[hi];

    int i = lo - 1;                       /* A[lo..i] contiene elementi < pivot */
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) {
            i++;
            if (i != j) {
                swap(&a[i], &a[j]);
            }
        }
    }

    swap(&a[i + 1], &a[hi]);              /* pivot nella posizione definitiva */
    return i + 1;
}

static void quick_sort_rec(int a[], int lo, int hi)
{
    if (lo < hi) {
        int p = partition(a, lo, hi);
        quick_sort_rec(a, lo, p - 1);     /* elementi minori del pivot */
        quick_sort_rec(a, p + 1, hi);     /* elementi >= pivot         */
    }
}

void quick_sort(int a[], int n)
{
    quick_sort_rec(a, 0, n - 1);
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
    quick_sort(a, n);
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
