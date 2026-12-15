"""Contenuti didattici dei sei algoritmi: unica fonte di verita'.

I dati vengono usati dai template Jinja2 (teoria, codice, confronto,
dashboard) e serializzati in JSON per il JavaScript (simulatore e
training). Gli indici delle righe di `pseudocode` sono referenziati
dagli eventi generati in static/js/engine.js: se si modifica uno
pseudocodice, aggiornare anche i numeri di riga in quel file.
"""

ALGORITHMS = [
    {
        "id": "selection",
        "name": "Selection Sort",
        "file": "selection_sort.c",
        "tagline": "Seleziona il minimo e lo porta in testa.",
        "description": (
            "A ogni iterazione cerca il minimo nella parte non ancora ordinata "
            "e lo scambia con il primo elemento disordinato."
        ),
        "difficulty": 1,
        "difficulty_label": "Base",
        "time": {"best": "O(n²)", "average": "O(n²)", "worst": "O(n²)"},
        "space": "O(1)",
        "stable": False,
        "in_place": True,
        "steps": [
            "Considera la parte non ordinata A[i..n−1] (all'inizio i = 0, cioè tutto l'array).",
            "Scorri A[i+1..n−1] tenendo traccia dell'indice del minimo trovato finora.",
            "Al termine della scansione scambia A[i] con il minimo (se non è già in posizione).",
            "Ora A[0..i] contiene i più piccoli i+1 elementi, in ordine e in posizione definitiva.",
            "Incrementa i e ripeti fino a i = n−2: l'ultimo elemento è automaticamente al suo posto.",
        ],
        "pseudocode": [
            "for i ← 0 to n−2",
            "    min ← i",
            "    for j ← i+1 to n−1",
            "        if A[j] < A[min]",
            "            min ← j",
            "    if min ≠ i",
            "        swap(A[i], A[min])",
            "    // A[0..i] ordinato e definitivo",
        ],
        "cases": {
            "best": "Anche su un array già ordinato esegue tutti gli n(n−1)/2 confronti: la scansione del minimo non può terminare prima.",
            "average": "Sempre n(n−1)/2 confronti; il numero di scambi è al massimo n−1.",
            "worst": "n(n−1)/2 confronti e n−1 scambi: il costo dominante sono i confronti, quindi Θ(n²).",
        },
        "stability_note": (
            "Non è stabile: lo scambio a distanza può scavalcare un elemento uguale. "
            "Es. [4a, 4b, 1] → il minimo 1 viene scambiato con 4a e si ottiene [1, 4b, 4a]."
        ),
        "features": [
            "Numero di scambi minimo: al più n−1. Utile quando scrivere in memoria è costoso (es. memorie flash).",
            "Comportamento non adattivo: il tempo non migliora se l'input è già (quasi) ordinato.",
            "Implementazione molto semplice, nessuna memoria aggiuntiva.",
        ],
        "differences": (
            "Rispetto a Insertion Sort fa sempre Θ(n²) confronti anche su input ordinati, ma esegue molti meno spostamenti. "
            "Heap Sort è di fatto un Selection Sort che usa un max-heap per trovare il massimo in O(log n) invece che in O(n)."
        ),
        "code_notes": [
            ["int min = i;", "Il minimo provvisorio è il primo elemento della parte non ordinata."],
            ["for (int j = i + 1; j < n; j++)", "Scansione lineare della parte non ordinata: è questo ciclo a rendere il costo quadratico."],
            ["if (a[j] < a[min])", "Confronto stretto: a parità di valore si mantiene il primo minimo trovato."],
            ["if (min != i)", "Evita uno scambio inutile quando il minimo è già in posizione."],
            ["swap(&a[i], &a[min]);", "Scambio tramite puntatori: un'unica operazione porta il minimo nella posizione definitiva."],
        ],
    },
    {
        "id": "insertion",
        "name": "Insertion Sort",
        "file": "insertion_sort.c",
        "tagline": "Inserisce ogni elemento al suo posto nella parte ordinata.",
        "description": (
            "Inserisce ciascun elemento nella posizione corretta all'interno della "
            "sottolista sinistra già ordinata, spostando a destra gli elementi maggiori."
        ),
        "difficulty": 1,
        "difficulty_label": "Base",
        "time": {"best": "O(n)", "average": "O(n²)", "worst": "O(n²)"},
        "space": "O(1)",
        "stable": True,
        "in_place": True,
        "steps": [
            "Il prefisso A[0..0] è banalmente ordinato; si parte da i = 1.",
            "Salva key = A[i]: la sua cella può essere sovrascritta.",
            "Con j che va da i−1 verso sinistra, finché A[j] > key sposta A[j] in A[j+1].",
            "Quando trovi A[j] ≤ key (o j < 0) inserisci key in A[j+1].",
            "Ora A[0..i] è ordinato. Incrementa i e ripeti fino alla fine dell'array.",
        ],
        "pseudocode": [
            "for i ← 1 to n−1",
            "    key ← A[i]",
            "    j ← i − 1",
            "    while j ≥ 0 and A[j] > key",
            "        A[j+1] ← A[j]",
            "        j ← j − 1",
            "    A[j+1] ← key",
        ],
        "cases": {
            "best": "Array già ordinato: per ogni i il while fa un solo confronto e si ferma → n−1 confronti, Θ(n).",
            "average": "In media ogni elemento scavalca metà della parte ordinata: circa n²/4 confronti e spostamenti → Θ(n²).",
            "worst": "Array in ordine inverso: ogni key arriva fino in testa → n(n−1)/2 confronti e spostamenti, Θ(n²).",
        },
        "stability_note": (
            "È stabile: il while si ferma su A[j] ≤ key (confronto stretto A[j] > key), "
            "quindi un elemento non scavalca mai un elemento uguale che lo precede."
        ),
        "features": [
            "Adattivo: il costo è Θ(n + inversioni). Ottimo per array quasi ordinati.",
            "Online: può ordinare gli elementi man mano che arrivano.",
            "Usato come caso base nei sort ibridi (Timsort, introsort) per sotto-array piccoli.",
        ],
        "differences": (
            "A differenza di Selection Sort è adattivo e stabile. Rispetto a Bubble Sort esegue in media la metà delle scritture, "
            "perché usa spostamenti (una scrittura) invece di scambi (tre assegnamenti)."
        ),
        "code_notes": [
            ["int key = a[i];", "Copia l'elemento da inserire: la sua cella verrà sovrascritta dagli spostamenti."],
            ["while (j >= 0 && a[j] > key)", "Valutazione in corto circuito: se j < 0 non si accede mai ad a[-1]."],
            ["a[j + 1] = a[j];", "Spostamento a destra di una posizione (una sola scrittura, non uno scambio)."],
            ["a[j + 1] = key;", "Il ciclo si è fermato su un elemento ≤ key: key va subito dopo."],
        ],
    },
    {
        "id": "bubble",
        "name": "Bubble Sort",
        "file": "bubble_sort.c",
        "tagline": "Il massimo affiora in fondo a ogni passata.",
        "description": (
            "Confronta coppie di elementi adiacenti e li scambia se fuori ordine: "
            "a ogni passata l'elemento massimo arriva in fondo."
        ),
        "difficulty": 1,
        "difficulty_label": "Base",
        "time": {"best": "O(n)", "average": "O(n²)", "worst": "O(n²)"},
        "space": "O(1)",
        "stable": True,
        "in_place": True,
        "steps": [
            "Passata i: scorri j da 0 a n−2−i confrontando A[j] e A[j+1].",
            "Se A[j] > A[j+1] scambiali: l'elemento più grande avanza verso destra.",
            "A fine passata il massimo della parte non ordinata è in posizione n−1−i (definitiva).",
            "Se durante la passata non è avvenuto alcuno scambio l'array è ordinato: termina subito.",
            "Altrimenti ripeti con la passata successiva su una parte non ordinata più corta.",
        ],
        "pseudocode": [
            "for i ← 0 to n−2",
            "    swapped ← false",
            "    for j ← 0 to n−2−i",
            "        if A[j] > A[j+1]",
            "            swap(A[j], A[j+1])",
            "            swapped ← true",
            "    if not swapped: break",
        ],
        "cases": {
            "best": "Array già ordinato: una sola passata di n−1 confronti senza scambi, poi il flag fa terminare → Θ(n).",
            "average": "Θ(n²) confronti e circa n²/4 scambi (uno per ogni inversione).",
            "worst": "Array in ordine inverso: n(n−1)/2 confronti e altrettanti scambi → Θ(n²).",
        },
        "stability_note": (
            "È stabile: scambia solo coppie adiacenti strettamente fuori ordine (A[j] > A[j+1]), "
            "quindi due elementi uguali non si scavalcano mai."
        ),
        "features": [
            "Il numero di scambi è esattamente il numero di inversioni dell'array.",
            "Con il flag swapped diventa adattivo sul caso migliore.",
            "Didatticamente semplice ma lento in pratica: molti scambi rispetto a Insertion Sort.",
        ],
        "differences": (
            "Come Insertion Sort è stabile e in-place, ma esegue scambi (3 assegnamenti) invece di spostamenti. "
            "Rispetto a Selection Sort fissa il massimo in fondo invece del minimo in testa, e può terminare prima."
        ),
        "code_notes": [
            ["int swapped = 0;", "Flag che registra se nella passata è avvenuto almeno uno scambio."],
            ["for (int j = 0; j < n - 1 - i; j++)", "Gli ultimi i elementi sono già definitivi: la passata si accorcia di uno ogni volta."],
            ["if (a[j] > a[j + 1])", "Confronto stretto tra vicini: garantisce la stabilità."],
            ["if (!swapped)", "Terminazione anticipata: nessuno scambio significa array già ordinato."],
        ],
    },
    {
        "id": "merge",
        "name": "Merge Sort",
        "file": "merge_sort.c",
        "tagline": "Divide a metà, ordina, fonde.",
        "description": (
            "Divide ricorsivamente l'array a metà fino a sotto-array di un elemento, "
            "poi li fonde (merge) in ordine usando un buffer ausiliario."
        ),
        "difficulty": 2,
        "difficulty_label": "Intermedio",
        "time": {"best": "O(n log n)", "average": "O(n log n)", "worst": "O(n log n)"},
        "space": "O(n)",
        "stable": True,
        "in_place": False,
        "steps": [
            "Divide: calcola mid = ⌊(lo+hi)/2⌋ e separa A[lo..mid] e A[mid+1..hi].",
            "Ricorsione: ordina separatamente le due metà fino ad arrivare a sotto-array di un elemento.",
            "Merge: con due indici i (sinistra) e j (destra) copia in T il minore tra A[i] e A[j].",
            "Quando una metà si esaurisce copia in T i residui dell'altra.",
            "Ricopia T[lo..hi] in A[lo..hi]: il segmento è ora ordinato. Risalendo la ricorsione si fondono segmenti sempre più grandi.",
        ],
        "pseudocode": [
            "mergeSort(A, lo, hi):",
            "    if lo ≥ hi: return",
            "    mid ← ⌊(lo + hi) / 2⌋",
            "    mergeSort(A, lo, mid)",
            "    mergeSort(A, mid+1, hi)",
            "    merge(A, lo, mid, hi)",
            "merge(A, lo, mid, hi):",
            "    i ← lo; j ← mid+1; k ← lo",
            "    while i ≤ mid and j ≤ hi",
            "        if A[i] ≤ A[j]: T[k++] ← A[i++]",
            "        else: T[k++] ← A[j++]",
            "    copia in T i residui di A[i..mid] o A[j..hi]",
            "    A[lo..hi] ← T[lo..hi]",
        ],
        "cases": {
            "best": "La struttura delle chiamate non dipende dai dati: log₂n livelli, ciascuno con lavoro Θ(n) → Θ(n log n).",
            "average": "Θ(n log n): ricorrenza T(n) = 2T(n/2) + Θ(n), risolta con il Master Theorem (caso 2).",
            "worst": "Θ(n log n) anche sull'input peggiore: le divisioni sono sempre bilanciate.",
        },
        "stability_note": (
            "È stabile: nel merge, a parità di valore, si prende prima l'elemento della metà sinistra (A[i] ≤ A[j])."
        ),
        "features": [
            "Prestazioni garantite O(n log n), indipendenti dall'input.",
            "Richiede Θ(n) memoria ausiliaria per il buffer di fusione.",
            "Adatto a liste concatenate e all'ordinamento esterno (dati su disco), dove l'accesso è sequenziale.",
        ],
        "differences": (
            "Rispetto a Quick Sort ha caso peggiore O(n log n) ed è stabile, ma non è in-place. "
            "Rispetto a Heap Sort usa più memoria ma accede ai dati in modo sequenziale (migliore località di cache) ed è stabile."
        ),
        "code_notes": [
            ["int mid = lo + (hi - lo) / 2;", "Punto di divisione; la forma lo + (hi−lo)/2 evita overflow su indici grandi."],
            ["if (a[i] <= a[j])", "Il ≤ privilegia la metà sinistra a parità di valore: è ciò che rende l'algoritmo stabile."],
            ["tmp[k++] = a[i++];", "Copia nel buffer e avanza entrambi gli indici in un'unica istruzione."],
            ["while (i <= mid) {", "Copia dei residui: al massimo uno dei due cicli finali esegue iterazioni."],
            ["a[k] = tmp[k];", "Ricopia nel vettore originale il segmento fuso."],
            ["int *tmp = malloc(", "Il buffer è allocato una volta sola e riutilizzato da tutte le chiamate: spazio Θ(n)."],
        ],
    },
    {
        "id": "quick",
        "name": "Quick Sort",
        "file": "quick_sort.c",
        "tagline": "Partiziona attorno a un pivot, poi ricorre.",
        "description": (
            "Sceglie come pivot il valore centrale A[(l+r)/2], partiziona l'array con due indici i e j "
            "che si vengono incontro (minori a sinistra, maggiori a destra) e ordina ricorsivamente le due parti."
        ),
        "difficulty": 3,
        "difficulty_label": "Avanzato",
        "time": {"best": "O(n log n)", "average": "O(n log n)", "worst": "O(n²)"},
        "space": "O(log n)",
        "stable": False,
        "in_place": True,
        "steps": [
            "Scelta del pivot: il valore dell'elemento centrale, pivot = A[(l+r)/2]. Si usa il valore, non l'indice: durante gli scambi l'elemento può spostarsi.",
            "Si parte con i = l e j = r. L'indice i avanza finché A[i] < pivot: si ferma sul primo elemento ≥ pivot.",
            "L'indice j arretra finché A[j] > pivot: si ferma sul primo elemento ≤ pivot.",
            "Se i ≤ j, A[i] e A[j] sono dalla parte sbagliata: si scambiano, poi i avanza e j arretra di una posizione. Si ripete finché i e j si incrociano (i > j).",
            "Ora A[l..j] ≤ pivot ≤ A[i..r]: si chiama quickSort(A, l, j) se l < j e quickSort(A, i, r) se i < r. Gli eventuali elementi tra j e i sono uguali al pivot e già al loro posto.",
        ],
        "pseudocode": [
            "quickSort(A, l, r):",
            "    pivot ← A[(l + r) / 2]",
            "    i ← l; j ← r",
            "    while i ≤ j",
            "        while A[i] < pivot: i ← i + 1",
            "        while A[j] > pivot: j ← j − 1",
            "        if i ≤ j",
            "            swap(A[i], A[j])",
            "            i ← i + 1; j ← j − 1",
            "    if l < j: quickSort(A, l, j)",
            "    if i < r: quickSort(A, i, r)",
        ],
        "cases": {
            "best": "Il pivot divide ogni segmento a metà: T(n) = 2T(n/2) + Θ(n) → Θ(n log n). Con il pivot centrale gli array già ordinati, in ordine inverso o con tutti valori uguali sono casi favorevoli.",
            "average": "Su input casuali le partizioni sono mediamente bilanciate: la partizione costa Θ(n) per livello e i livelli sono O(log n) → Θ(n log n).",
            "worst": "Se il pivot è sempre vicino al minimo o al massimo del segmento, una parte ha quasi tutti gli elementi: T(n) = T(n−1) + Θ(n) → Θ(n²). Con il pivot centrale succede solo con input costruiti apposta.",
        },
        "stability_note": (
            "Non è stabile: lo scambio tra A[i] e A[j] sposta elementi a distanza e può invertire "
            "l'ordine relativo di chiavi uguali."
        ),
        "features": [
            "In pratica spesso il più veloce: ciclo interno semplice e ottima località di cache.",
            "In-place: usa solo lo stack della ricorsione, O(log n) in media.",
            "Gli elementi uguali al pivot fermano sia i che j e vengono scambiati: anche con molti duplicati le partizioni restano bilanciate.",
            "Il pivot non finisce necessariamente nella sua posizione definitiva: la ricorsione è su A[l..j] e A[i..r].",
        ],
        "differences": (
            "Come Merge Sort è divide et impera, ma il lavoro si fa prima della ricorsione (partizione) invece che dopo (merge). "
            "Non richiede buffer ausiliario, però non è stabile e ha caso peggiore O(n²), a differenza di Merge Sort e Heap Sort."
        ),
        "code_notes": [
            ["int pivot = a[(l + r) / 2];", "Strategia del pivot: il valore dell'elemento centrale del segmento."],
            ["while (a[i] < pivot) {", "i salta gli elementi già a sinistra giusti; si ferma su un elemento ≥ pivot (il pivot stesso fa da sentinella)."],
            ["while (a[j] > pivot) {", "j salta gli elementi già a destra giusti; si ferma su un elemento ≤ pivot."],
            ["swap(&a[i], &a[j]);", "A[i] e A[j] erano dalla parte sbagliata: lo scambio li sistema entrambi."],
            ["while (i <= j) {", "Il ciclo termina quando gli indici si incrociano: allora A[l..j] ≤ pivot ≤ A[i..r]."],
            ["if (l < j) {", "Si ricorre solo sulle parti con almeno due elementi."],
        ],
    },
    {
        "id": "heap",
        "name": "Heap Sort",
        "file": "heap_sort.c",
        "tagline": "Costruisce un max-heap ed estrae il massimo.",
        "description": (
            "Trasforma l'array in un max-heap con max_heapify ed estrae ripetutamente "
            "il massimo (extract_node), costruendo la sequenza ordinata da destra."
        ),
        "difficulty": 3,
        "difficulty_label": "Avanzato",
        "time": {"best": "O(n log n)", "average": "O(n log n)", "worst": "O(n log n)"},
        "space": "O(1)",
        "stable": False,
        "in_place": True,
        "steps": [
            "Vedi l'array come un albero binario completo: il nodo i ha figli 2i+1 e 2i+2.",
            "build_max_heap: per i da ⌊n/2⌋−1 fino a 0 chiama max_heapify(A, n, i). Ora A[0] è il massimo.",
            "max_heapify confronta un nodo con i figli; se un figlio è maggiore lo scambia e prosegue verso il basso.",
            "extract_node: scambia la radice A[0] con l'ultimo elemento dell'heap e riduce la dimensione dell'heap di 1.",
            "Chiama max_heapify sulla radice per ripristinare la proprietà; ripeti finché l'heap ha un solo elemento.",
        ],
        "pseudocode": [
            "heapSort(A, n):",
            "    for i ← ⌊n/2⌋−1 downto 0",
            "        max_heapify(A, n, i)",
            "    size ← n",
            "    while size > 1",
            "        extract_node(A, size)",
            "max_heapify(A, n, i):",
            "    largest ← i; l ← 2i+1; r ← 2i+2",
            "    if l < n and A[l] > A[largest]: largest ← l",
            "    if r < n and A[r] > A[largest]: largest ← r",
            "    if largest ≠ i",
            "        swap(A[i], A[largest]); max_heapify(A, n, largest)",
            "extract_node(A, size):",
            "    swap(A[0], A[size−1]); size ← size − 1",
            "    max_heapify(A, size, 0)",
        ],
        "cases": {
            "best": "Θ(n log n): ogni estrazione richiede comunque una discesa di max_heapify fino a O(log n) livelli (salvo casi degeneri con tutte chiavi uguali).",
            "average": "build_max_heap costa Θ(n), le n−1 estrazioni costano O(log n) ciascuna → Θ(n log n).",
            "worst": "Θ(n log n) garantito: l'altezza dell'heap è sempre ⌊log₂n⌋.",
        },
        "stability_note": (
            "Non è stabile: lo scambio tra radice e ultima foglia sposta elementi a grande distanza "
            "senza rispettare l'ordine relativo di chiavi uguali."
        ),
        "features": [
            "Unico tra i sei a garantire O(n log n) nel caso peggiore con memoria ausiliaria O(1).",
            "build_max_heap è lineare: la somma delle altezze dei nodi è O(n).",
            "Accessi sparsi in memoria (padre/figli lontani): in pratica più lento di Quick Sort.",
        ],
        "differences": (
            "È un Selection Sort in cui il massimo si trova in O(log n) grazie all'heap. "
            "Rispetto a Merge Sort è in-place ma non stabile; rispetto a Quick Sort non ha un caso peggiore quadratico."
        ),
        "code_notes": [
            ["int l = 2 * i + 1;", "Indici dei figli nella rappresentazione dell'albero come array 0-based."],
            ["if (l < n && a[l] > a[largest])", "Il controllo l < n esclude i nodi già estratti (fuori dall'heap)."],
            ["max_heapify(a, n, largest);", "Il valore scambiato può violare la proprietà più in basso: si prosegue nel sottoalbero."],
            ["for (int i = n / 2 - 1; i >= 0; i--)", "Le foglie (indici ≥ n/2) sono già heap: si parte dall'ultimo nodo interno."],
            ["swap(&a[0], &a[*heap_size - 1]);", "extract_node: il massimo va in fondo, nella zona ordinata."],
            ["(*heap_size)--;", "L'heap si accorcia: l'elemento appena estratto non viene più toccato."],
        ],
    },
]

ALGO_BY_ID = {a["id"]: a for a in ALGORITHMS}
