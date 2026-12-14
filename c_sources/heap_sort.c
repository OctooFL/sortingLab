/*
 * Heap Sort (max-heap, array 0-based)
 * ---------------------------------------------------------------
 * Il nodo i ha figli 2i+1 (sinistro) e 2i+2 (destro), padre (i-1)/2.
 * 1) build_max_heap: chiama max_heapify sui nodi interni, dal basso
 *    verso l'alto, ottenendo un max-heap (A[0] e' il massimo).
 * 2) extract_node: scambia la radice con l'ultima foglia, riduce la
 *    dimensione dell'heap e ripristina la proprieta' con max_heapify.
 *    Il massimo estratto finisce in fondo: la parte finale dell'array
 *    cresce ordinata da destra verso sinistra.
 *
 * Tempo:  O(n log n) in tutti i casi (build_max_heap costa O(n))
 * Spazio: O(1) ausiliario; questa max_heapify ricorsiva usa O(log n)
 *         di stack (la versione iterativa e' O(1))
 *         in-place, NON stabile
 *
 * Compilazione:  gcc -std=c99 -Wall -Wextra -o heap_sort heap_sort.c
 * Uso:           ./heap_sort 5 2 9 1 7    (senza argomenti usa un esempio)
 */
#include <stdio.h>
#include <stdlib.h>

static void swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

/* Ripristina la proprieta' di max-heap nel sottoalbero radicato in i,
   assumendo che i sottoalberi dei figli siano gia' max-heap.
   n = numero di elementi che fanno parte dell'heap. */
void max_heapify(int a[], int n, int i)
{
    int largest = i;
    int l = 2 * i + 1;                    /* figlio sinistro */
    int r = 2 * i + 2;                    /* figlio destro   */

    if (l < n && a[l] > a[largest]) {
        largest = l;
    }
    if (r < n && a[r] > a[largest]) {
        largest = r;
    }

    if (largest != i) {
        swap(&a[i], &a[largest]);         /* il figlio maggiore sale   */
        max_heapify(a, n, largest);       /* il valore scende di livello */
    }
}

/* Trasforma l'intero array in un max-heap. */
void build_max_heap(int a[], int n)
{
    for (int i = n / 2 - 1; i >= 0; i--) {   /* n/2-1 = ultimo nodo interno */
        max_heapify(a, n, i);
    }
}

/* Estrae il massimo (radice) dall'heap di dimensione *heap_size:
   lo sposta in fondo, riduce l'heap e ripristina la proprieta'. */
int extract_node(int a[], int *heap_size)
{
    int max = a[0];
    swap(&a[0], &a[*heap_size - 1]);
    (*heap_size)--;
    max_heapify(a, *heap_size, 0);
    return max;
}

void heap_sort(int a[], int n)
{
    build_max_heap(a, n);
    int heap_size = n;
    while (heap_size > 1) {
        extract_node(a, &heap_size);      /* A[heap_size..n-1] e' ordinato */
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
    heap_sort(a, n);
    printf("Dopo:  ");
    print_array(a, n);

    free(a);
    return 0;
}
