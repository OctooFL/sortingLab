/*
 * Quick Sort (pivot = A[(l+r)/2], partizione a due indici i e j)
 * ---------------------------------------------------------------
 * Strategia del pivot: il pivot e' il VALORE dell'elemento centrale
 * A[(l+r)/2]. L'indice i parte da l e avanza finche' trova un elemento
 * >= pivot; l'indice j parte da r e arretra finche' trova un elemento
 * <= pivot. Se i <= j i due elementi sono "dalla parte sbagliata":
 * si scambiano e si prosegue. Quando i e j si incrociano:
 *   A[l..j] <= pivot <= A[i..r]
 * e si ordinano ricorsivamente le due parti (se hanno almeno 2 elementi).
 * Gli eventuali elementi tra j e i sono uguali al pivot e gia' al loro posto.
 *
 * Tempo:  O(n log n) caso migliore e medio, O(n^2) caso peggiore
 *         (pivot sempre vicino al minimo o al massimo del segmento)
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

/* Ordina A[l..r] (estremi inclusi). */
void quick_sort(int a[], int l, int r)
{
    int i = l;
    int j = r;
    int pivot = a[(l + r) / 2];           /* valore dell'elemento centrale */

    while (i <= j) {
        while (a[i] < pivot) {            /* cerca da sinistra un elemento >= pivot */
            i++;
        }
        while (a[j] > pivot) {            /* cerca da destra un elemento <= pivot */
            j--;
        }
        if (i <= j) {
            swap(&a[i], &a[j]);           /* se i == j lo scambio non ha effetto */
            i++;
            j--;
        }
    }
    /* Ora i > j:  A[l..j] <= pivot <= A[i..r] */

    if (l < j) {
        quick_sort(a, l, j);              /* parte sinistra */
    }
    if (i < r) {
        quick_sort(a, i, r);              /* parte destra */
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
    if (n > 1) {
        quick_sort(a, 0, n - 1);
    }
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
