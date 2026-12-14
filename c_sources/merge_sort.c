/*
 * Merge Sort (top-down, ricorsivo)
 * ---------------------------------------------------------------
 * Divide: spezza A[lo..hi] a meta' fino a sotto-array di un elemento.
 * Impera: ogni sotto-array di un elemento e' ordinato per definizione.
 * Combina: fonde (merge) due meta' ordinate in un unico array ordinato,
 *          usando un buffer ausiliario tmp[] di n elementi.
 *
 * Tempo:  O(n log n) in tutti i casi
 * Spazio: O(n) ausiliario (buffer) + O(log n) stack di ricorsione
 *         NON in-place, stabile
 *
 * Compilazione:  gcc -std=c99 -Wall -Wextra -o merge_sort merge_sort.c
 * Uso:           ./merge_sort 5 2 9 1 7    (senza argomenti usa un esempio)
 */
#include <stdio.h>
#include <stdlib.h>

/* Fonde le due meta' ordinate A[lo..mid] e A[mid+1..hi]. */
static void merge(int a[], int tmp[], int lo, int mid, int hi)
{
    int i = lo;          /* indice nella meta' sinistra */
    int j = mid + 1;     /* indice nella meta' destra   */
    int k = lo;          /* indice di scrittura in tmp  */

    while (i <= mid && j <= hi) {
        if (a[i] <= a[j]) {               /* <= : a parita' vince la sinistra (stabile) */
            tmp[k++] = a[i++];
        } else {
            tmp[k++] = a[j++];
        }
    }

    /* Copia gli eventuali elementi rimasti (solo uno dei due cicli esegue) */
    while (i <= mid) {
        tmp[k++] = a[i++];
    }
    while (j <= hi) {
        tmp[k++] = a[j++];
    }

    /* Ricopia il risultato fuso nell'array originale */
    for (k = lo; k <= hi; k++) {
        a[k] = tmp[k];
    }
}

static void merge_sort_rec(int a[], int tmp[], int lo, int hi)
{
    if (lo >= hi) {
        return;                           /* 0 o 1 elementi: gia' ordinato */
    }
    int mid = lo + (hi - lo) / 2;         /* evita overflow di (lo + hi) */
    merge_sort_rec(a, tmp, lo, mid);      /* ordina la meta' sinistra */
    merge_sort_rec(a, tmp, mid + 1, hi);  /* ordina la meta' destra   */
    merge(a, tmp, lo, mid, hi);           /* fonde le due meta'       */
}

void merge_sort(int a[], int n)
{
    if (n < 2) {
        return;
    }
    int *tmp = malloc((size_t)n * sizeof *tmp);   /* buffer allocato una sola volta */
    if (tmp == NULL) {
        return;
    }
    merge_sort_rec(a, tmp, 0, n - 1);
    free(tmp);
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
    merge_sort(a, n);
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
