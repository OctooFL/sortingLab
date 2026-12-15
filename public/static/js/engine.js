/* ==========================================================================
   Sorting Lab - motore degli algoritmi
   --------------------------------------------------------------------------
   Ogni algoritmo e' una trascrizione fedele del codice C in c_sources/.
   Durante l'esecuzione emette EVENTI (confronto, scambio, scrittura, ...);
   dopo ogni evento il Recorder salva un'istantanea completa dello stato.
   Il simulatore puo' quindi andare avanti e indietro tra i passaggi
   semplicemente spostando un indice nell'array `states`.

   Tipi di evento "azione" (operazioni reali sulla memoria):
     compare, swap, shift (A[j+1]=A[j]), insert (A[j+1]=key),
     toAux (T[k]=A[x]), copyBack (A[k]=T[k])
   Tipi di evento "informativi" (cambiano solo il contesto visivo):
     init, key, min, pass, sorted, call, split, merge, pivot, partitioned,
     heapify, buildDone, extract, done

   Il campo `line` di ogni evento e' l'indice della riga di pseudocodice
   (vedi `pseudocode` in algorithms_data.py).
   Funziona sia nel browser (window.SortEngine) sia in Node (module.exports).
   ========================================================================== */
(function (root) {
  "use strict";

  const ACTION_TYPES = new Set(["compare", "swap", "shift", "insert", "toAux", "copyBack"]);

  /* ----------------------------------------------------------------------
     Recorder: stato mutabile + elenco di istantanee
     ---------------------------------------------------------------------- */
  class Recorder {
    constructor(input, opts = {}) {
      this.record = opts.record !== false; // false = solo conteggi (pagina Confronto)
      const n = input.length;
      this.a = input.slice();
      this.n = n;
      this.stats = { cmp: 0, swp: 0, wr: 0 };
      // Stato persistente (resta tra un evento e l'altro)
      this.sorted = new Array(n).fill(false);
      this.range = null;      // [lo, hi] segmento attivo
      this.pivot = null;      // indice del pivot (Quick)
      this.key = null;        // {value} registro key (Insertion)
      this.aux = null;        // buffer T (Merge)
      this.heapSize = null;   // dimensione heap (Heap)
      this.heapNode = null;   // nodo su cui lavora max_heapify
      this.ptr = {};          // puntatori nominati: {i: 3, j: 5, ...}
      this.tree = null;       // stato dei nodi dell'albero di ricorsione (Merge)
      this.phase = "";
      this.states = [];
      this.events = [];
      this.emit({ t: "init", line: -1, msg: "Array iniziale: premi Avvia o Passo successivo." });
    }

    /* Registra un evento e salva l'istantanea dello stato risultante. */
    emit(ev, transient = {}) {
      if (!this.record) return;
      this.events.push(ev);
      this.states.push({
        arr: this.a.slice(),
        sorted: this.sorted.slice(),
        range: this.range ? this.range.slice() : null,
        pivot: this.pivot,
        key: this.key ? { ...this.key } : null,
        aux: this.aux ? this.aux.slice() : null,
        heapSize: this.heapSize,
        heapNode: this.heapNode,
        ptr: { ...this.ptr },
        tree: this.tree ? { ...this.tree } : null,
        phase: this.phase,
        stats: { ...this.stats },
        cmp: transient.cmp || [],
        swp: transient.swp || [],
        wr: transient.wr || [],
        auxMark: transient.auxMark || [],
        line: ev.line,
        msg: ev.msg,
        type: ev.t,
      });
    }

    /* --- Operazioni primitive: aggiornano memoria, contatori ed eventi --- */
    compare(i, j, line, msg, extra = {}) {
      this.stats.cmp++;
      if (this.record) {
        this.emit({ t: "compare", i, j, vi: this.a[i], vj: this.a[j], line, msg, ...extra }, { cmp: [i, j] });
      }
    }
    // Confronto tra A[i] e un valore che non sta nell'array (key, pivot salvato)
    compareValue(i, value, line, msg, extra = {}) {
      this.stats.cmp++;
      if (this.record) {
        this.emit({ t: "compare", i, j: null, vi: this.a[i], vj: value, line, msg, ...extra }, { cmp: [i] });
      }
    }
    swap(i, j, line, msg) {
      const vi = this.a[i], vj = this.a[j];
      this.a[i] = vj;
      this.a[j] = vi;
      this.stats.swp++;
      this.stats.wr += 2;
      if (this.record) this.emit({ t: "swap", i, j, vi, vj, line, msg }, { swp: [i, j] });
    }
    write(t, idx, value, line, msg, extra = {}) {
      const old = this.a[idx];
      this.a[idx] = value;
      this.stats.wr++;
      if (this.record) this.emit({ t, i: idx, v: value, old, line, msg, ...extra }, { wr: [idx], ...(extra.transient || {}) });
    }
    info(t, line, msg, extra = {}, transient = {}) {
      if (this.record) this.emit({ t, line, msg, ...extra }, transient);
    }
    markSorted(idxs) {
      for (const i of idxs) this.sorted[i] = true;
    }
    finish(line) {
      this.sorted.fill(true);
      this.range = null;
      this.pivot = null;
      this.key = null;
      this.ptr = {};
      this.heapNode = null;
      this.phase = "Completato";
      this.info("done", line, "Array ordinato!");
    }
    result() {
      return { states: this.states, events: this.events, stats: this.stats, output: this.a };
    }
  }

  const fmt = (i, v) => `A[${i}]=${v}`;

  /* ----------------------------------------------------------------------
     1. Selection Sort  (c_sources/selection_sort.c)
     ---------------------------------------------------------------------- */
  function selection(R) {
    const a = R.a, n = R.n;
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      R.ptr = { i, min };
      R.range = [i, n - 1];
      R.phase = `Iterazione i = ${i}`;
      R.info("min", 1, `Nuova iterazione: il minimo provvisorio è ${fmt(i, a[i])}.`, { i });
      for (let j = i + 1; j < n; j++) {
        R.ptr = { i, min, j };
        R.compare(j, min, 3, `Confronta ${fmt(j, a[j])} con il minimo ${fmt(min, a[min])}.`);
        if (a[j] < a[min]) {
          min = j;
          R.ptr = { i, min, j };
          R.info("min", 4, `${a[j]} < minimo precedente: nuovo minimo ${fmt(j, a[j])}.`, { i: j });
        }
      }
      if (min !== i) {
        R.swap(i, min, 6, `Scambia ${fmt(i, a[i])} con il minimo ${fmt(min, a[min])}.`);
      } else {
        R.info("pass", 5, `Il minimo ${fmt(i, a[i])} è già in posizione: nessuno scambio.`);
      }
      R.markSorted([i]);
      R.ptr = {};
      R.info("sorted", 7, `A[0..${i}] è ordinato e definitivo.`);
    }
    R.finish(7);
  }

  /* ----------------------------------------------------------------------
     2. Insertion Sort  (c_sources/insertion_sort.c)
     ---------------------------------------------------------------------- */
  function insertion(R) {
    const a = R.a, n = R.n;
    if (n > 0) R.markSorted([0]);
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      R.key = { value: key, from: i };
      R.range = [0, i];
      R.ptr = { i, j };
      R.phase = `Inserimento di A[${i}]`;
      R.info("key", 1, `key ← ${fmt(i, key)}: va inserito nella parte ordinata A[0..${i - 1}].`, { i, v: key });
      while (j >= 0) {
        R.ptr = { i, j };
        R.compareValue(j, key, 3, `Confronta ${fmt(j, a[j])} con key=${key}.`);
        if (!(a[j] > key)) break;
        R.write("shift", j + 1, a[j], 4, `${a[j]} > ${key}: sposta ${fmt(j, a[j])} in A[${j + 1}].`, { from: j });
        j--;
      }
      R.ptr = { i, j: j };
      R.write("insert", j + 1, key, 6, `Inserisce key=${key} in A[${j + 1}].`);
      R.key = null;
      for (let k = 0; k <= i; k++) R.sorted[k] = true;
      R.ptr = {};
      R.info("sorted", 0, `A[0..${i}] è ordinato (non ancora definitivo).`);
    }
    R.finish(0);
  }

  /* ----------------------------------------------------------------------
     3. Bubble Sort con flag swapped  (c_sources/bubble_sort.c)
     ---------------------------------------------------------------------- */
  function bubble(R) {
    const a = R.a, n = R.n;
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      R.range = [0, n - 1 - i];
      R.phase = `Passata ${i + 1}`;
      R.ptr = {};
      R.info("pass", 1, `Passata ${i + 1}: scorre A[0..${n - 1 - i}].`);
      for (let j = 0; j < n - 1 - i; j++) {
        R.ptr = { j, "j+1": j + 1 };
        R.compare(j, j + 1, 3, `Confronta ${fmt(j, a[j])} con ${fmt(j + 1, a[j + 1])}.`);
        if (a[j] > a[j + 1]) {
          R.swap(j, j + 1, 4, `${a[j]} > ${a[j + 1]}: scambia A[${j}] e A[${j + 1}].`);
          swapped = true;
        }
      }
      R.markSorted([n - 1 - i]);
      R.ptr = {};
      if (!swapped) {
        R.info("pass", 6, `Nessuno scambio nella passata ${i + 1}: l'array è già ordinato, terminazione anticipata.`);
        break;
      }
      R.info("sorted", 2, `Il massimo ${fmt(n - 1 - i, a[n - 1 - i])} è nella posizione definitiva.`);
    }
    R.finish(6);
  }

  /* ----------------------------------------------------------------------
     4. Merge Sort top-down  (c_sources/merge_sort.c)
     ---------------------------------------------------------------------- */
  function merge(R) {
    const a = R.a, n = R.n;
    if (n < 2) { R.finish(1); return; }
    R.aux = new Array(n).fill(null);
    R.tree = {};
    (function build(lo, hi) { // albero completo delle chiamate (per il pannello)
      R.tree[`${lo}-${hi}`] = "idle";
      if (lo >= hi) return;
      const mid = lo + ((hi - lo) >> 1);
      build(lo, mid);
      build(mid + 1, hi);
    })(0, n - 1);

    function doMerge(lo, mid, hi) {
      let i = lo, j = mid + 1, k = lo;
      R.range = [lo, hi];
      R.tree[`${lo}-${hi}`] = "merging";
      R.phase = `merge A[${lo}..${mid}] + A[${mid + 1}..${hi}]`;
      R.ptr = { i, j };
      R.info("merge", 7, `Fusione di A[${lo}..${mid}] e A[${mid + 1}..${hi}] (entrambe ordinate).`, { lo, mid, hi });
      while (i <= mid && j <= hi) {
        R.ptr = { i, j, k };
        R.compare(i, j, 8, `Confronta ${fmt(i, a[i])} (sinistra) con ${fmt(j, a[j])} (destra).`);
        if (a[i] <= a[j]) {
          R.aux[k] = a[i];
          R.stats.wr++;
          R.info("toAux", 9, `${a[i]} ≤ ${a[j]}: copia ${fmt(i, a[i])} in T[${k}].`, { i, k, v: a[i] }, { auxMark: [k], cmp: [i] });
          k++; i++;
        } else {
          R.aux[k] = a[j];
          R.stats.wr++;
          R.info("toAux", 10, `${a[i]} > ${a[j]}: copia ${fmt(j, a[j])} in T[${k}].`, { i: j, k, v: a[j] }, { auxMark: [k], cmp: [j] });
          k++; j++;
        }
      }
      while (i <= mid) {
        R.ptr = { i, k };
        R.aux[k] = a[i];
        R.stats.wr++;
        R.info("toAux", 11, `Residuo sinistro: copia ${fmt(i, a[i])} in T[${k}].`, { i, k, v: a[i] }, { auxMark: [k], cmp: [i] });
        k++; i++;
      }
      while (j <= hi) {
        R.ptr = { j, k };
        R.aux[k] = a[j];
        R.stats.wr++;
        R.info("toAux", 11, `Residuo destro: copia ${fmt(j, a[j])} in T[${k}].`, { i: j, k, v: a[j] }, { auxMark: [k], cmp: [j] });
        k++; j++;
      }
      for (k = lo; k <= hi; k++) {
        R.ptr = { k };
        R.write("copyBack", k, R.aux[k], 12, `Ricopia T[${k}]=${R.aux[k]} in A[${k}].`, { transient: { auxMark: [k] } });
      }
      for (k = lo; k <= hi; k++) R.aux[k] = null;
      R.tree[`${lo}-${hi}`] = "merged";
      R.ptr = {};
      R.info("merged", 12, `A[${lo}..${hi}] ora è ordinato.`, { lo, hi });
    }

    function rec(lo, hi) {
      R.range = [lo, hi];
      R.ptr = {};
      if (lo >= hi) {
        R.tree[`${lo}-${hi}`] = "merged";
        R.info("call", 1, `mergeSort(${lo}, ${hi}): un solo elemento, già ordinato.`, { lo, hi });
        return;
      }
      const mid = lo + ((hi - lo) >> 1);
      R.tree[`${lo}-${hi}`] = "split";
      R.phase = `Divisione A[${lo}..${hi}]`;
      R.info("split", 2, `Divide A[${lo}..${hi}] in A[${lo}..${mid}] e A[${mid + 1}..${hi}] (mid = ${mid}).`, { lo, mid, hi });
      rec(lo, mid);
      rec(mid + 1, hi);
      doMerge(lo, mid, hi);
    }

    rec(0, n - 1);
    R.aux = null;
    R.finish(0);
  }

  /* ----------------------------------------------------------------------
     5. Quick Sort, pivot = A[(l+r)/2] e partizione a due indici i, j
        (c_sources/quick_sort.c)
     ---------------------------------------------------------------------- */
  function quick(R) {
    const a = R.a, n = R.n;

    function rec(l, r) {
      R.range = [l, r];
      R.ptr = {};
      R.key = null;
      R.pivot = null;
      R.phase = `quickSort(${l}, ${r})`;
      R.info("call", 0, `quickSort(${l}, ${r}): segmento di ${r - l + 1} elementi.`, { lo: l, hi: r });

      const m = Math.floor((l + r) / 2);
      const pivot = a[m];
      R.pivot = m;                                   // indice in cui si trova il valore pivot
      R.key = { value: pivot, label: "pivot" };
      R.ptr = { m };
      R.info("pivot", 1, `pivot ← A[(${l}+${r})/2] = A[${m}] = ${pivot}.`, { i: m }, { cmp: [m] });

      let i = l, j = r;
      R.ptr = { i, j };
      R.info("pass", 2, `i ← ${l}, j ← ${r}.`);
      while (i <= j) {
        for (;;) {
          R.ptr = { i, j };
          R.compareValue(i, pivot, 4, `Confronta A[${i}]=${a[i]} con pivot=${pivot}` +
            (a[i] < pivot ? `: è minore, i avanza.` : `: è ≥ pivot, i si ferma.`), { label: "pivot" });
          if (!(a[i] < pivot)) break;
          i++;
        }
        for (;;) {
          R.ptr = { i, j };
          R.compareValue(j, pivot, 5, `Confronta A[${j}]=${a[j]} con pivot=${pivot}` +
            (a[j] > pivot ? `: è maggiore, j arretra.` : `: è ≤ pivot, j si ferma.`), { label: "pivot" });
          if (!(a[j] > pivot)) break;
          j--;
        }
        if (i <= j) {
          if (i !== j) {
            R.swap(i, j, 7, `i ≤ j: scambia A[${i}]=${a[i]} e A[${j}]=${a[j]}.`);
            if (R.pivot === i) R.pivot = j; else if (R.pivot === j) R.pivot = i;
          } else {
            R.info("pass", 7, `i = j = ${i}: lo scambio di A[${i}] con se stesso non ha effetto.`);
          }
          i++;
          j--;
          R.ptr = { i, j };
          R.info("pass", 8, `i ← ${i}, j ← ${j}.`);
        }
      }

      // Elementi gia' nella posizione definitiva: quelli tra j e i (uguali al
      // pivot) e le parti di un solo elemento, che non vengono ricorse.
      for (let k = Math.max(j + 1, l); k <= Math.min(i - 1, r); k++) R.sorted[k] = true;
      if (j === l) R.sorted[l] = true;
      if (i === r) R.sorted[r] = true;
      R.pivot = null;
      R.key = null;
      R.ptr = { j, i };
      const left = j >= l ? `A[${l}..${j}] ≤ ${pivot}` : `parte sinistra vuota`;
      const right = i <= r ? `A[${i}..${r}] ≥ ${pivot}` : `parte destra vuota`;
      R.info("partitioned", 9, `i e j si sono incrociati (i=${i}, j=${j}): ${left}, ${right}.`, { lo: l, hi: r, i, j, pivot });

      if (l < j) rec(l, j);
      if (i < r) rec(i, r);
    }

    if (n > 1) rec(0, n - 1);
    R.finish(0);
  }

  /* ----------------------------------------------------------------------
     6. Heap Sort con max_heapify ricorsiva ed extract_node  (c_sources/heap_sort.c)
     ---------------------------------------------------------------------- */
  function heap(R) {
    const a = R.a, n = R.n;
    R.heapSize = n;

    function maxHeapify(size, i) {
      let largest = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      R.heapNode = i;
      R.ptr = { i };
      R.info("heapify", 7, `max_heapify(nodo ${i}): confronta ${fmt(i, a[i])} con i figli.`, { i });
      if (l < size) {
        R.compare(l, largest, 8, `Figlio sinistro ${fmt(l, a[l])} vs ${fmt(largest, a[largest])}.`);
        if (a[l] > a[largest]) largest = l;
      }
      if (r < size) {
        R.compare(r, largest, 9, `Figlio destro ${fmt(r, a[r])} vs ${fmt(largest, a[largest])}.`);
        if (a[r] > a[largest]) largest = r;
      }
      if (largest !== i) {
        R.swap(i, largest, 11, `Il figlio ${fmt(largest, a[largest])} è maggiore: scambia con il padre A[${i}].`);
        maxHeapify(size, largest);
      } else {
        R.info("pass", 10, `${fmt(i, a[i])} è ≥ dei suoi figli: proprietà di max-heap rispettata nel sottoalbero.`);
      }
    }

    R.phase = "build_max_heap";
    for (let i = (n >> 1) - 1; i >= 0; i--) {
      R.ptr = { i };
      maxHeapify(n, i);
    }
    R.heapNode = null;
    R.ptr = {};
    R.info("buildDone", 3, `Max-heap costruito: la radice A[0]=${a[0]} è il massimo.`);

    let size = n;
    while (size > 1) {
      R.phase = `extract_node (heap size ${size})`;
      R.ptr = { root: 0, last: size - 1 };
      R.heapNode = 0;
      R.info("extract", 12, `extract_node: estrae il massimo ${a[0]} dalla radice.`);
      R.swap(0, size - 1, 13, `Scambia la radice ${fmt(0, a[0])} con l'ultima foglia ${fmt(size - 1, a[size - 1])}.`);
      size--;
      R.heapSize = size;
      R.markSorted([size]);
      R.info("sorted", 13, `Heap size ← ${size}: A[${size}]=${a[size]} è nella posizione definitiva.`);
      maxHeapify(size, 0);
    }
    R.heapSize = 0;
    R.finish(4);
  }

  const RUNNERS = { selection, insertion, bubble, merge, quick, heap };

  /* API pubblica ----------------------------------------------------------- */
  function run(algoId, input, opts) {
    const runner = RUNNERS[algoId];
    if (!runner) throw new Error(`Algoritmo sconosciuto: ${algoId}`);
    const R = new Recorder(input, opts);
    runner(R);
    return R.result();
  }

  /* Testo standard per un evento azione, dato l'array PRIMA dell'evento.
     Usato dal Training per creare opzioni coerenti (risposta e distrattori). */
  function describe(ev, arr) {
    switch (ev.t) {
      case "compare":
        return ev.j === null || ev.j === undefined
          ? `Confronta ${fmt(ev.i, arr[ev.i])} con ${ev.label || "key"}=${ev.vj}`
          : `Confronta ${fmt(ev.i, arr[ev.i])} con ${fmt(ev.j, arr[ev.j])}`;
      case "swap":
        return `Scambia ${fmt(ev.i, arr[ev.i])} e ${fmt(ev.j, arr[ev.j])}`;
      case "shift":
        return `Sposta ${fmt(ev.from, arr[ev.from])} in A[${ev.i}]`;
      case "insert":
        return `Inserisce key=${ev.v} in A[${ev.i}]`;
      case "toAux":
        return `Copia ${fmt(ev.i, arr[ev.i])} in T[${ev.k}]`;
      case "copyBack":
        return `Ricopia T[${ev.i}]=${ev.v} in A[${ev.i}]`;
      default:
        return ev.msg;
    }
  }

  const API = { run, describe, ACTION_TYPES, ALGO_IDS: Object.keys(RUNNERS) };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.SortEngine = API;
})(typeof window !== "undefined" ? window : globalThis);
