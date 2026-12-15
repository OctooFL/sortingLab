/* ==========================================================================
   Sorting Lab - generatori delle sfide del Training Mode (nessun DOM)
   --------------------------------------------------------------------------
   Ogni generatore restituisce un oggetto domanda:
     { type, kind: "choice" | "swap" | "order", algo, prompt, ... }
   Le domande sulle operazioni nascono eseguendo SortEngine su array casuali,
   quindi risposta corretta e spiegazione sono sempre coerenti col simulatore.
   ========================================================================== */
(function (root) {
  "use strict";

  function create(SortEngine, ALGOS) {
    const byId = Object.fromEntries(ALGOS.map((a) => [a.id, a]));
    const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    const distinct = (n, min = 1, max = 60) => shuffle(Array.from({ length: max - min + 1 }, (_, i) => i + min)).slice(0, n);
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const name = (id) => byId[id].name;

    /* Contesto visivo di un'istantanea, per le mini-barre */
    const view = (st) => ({ arr: st.arr.slice(), sorted: st.sorted.slice(), pivot: st.pivot, range: st.range, ptr: { ...st.ptr }, heapSize: st.heapSize, key: st.key });

    /* Opzioni a scelta multipla: risposta corretta + distrattori unici */
    function choice(correct, distractors, count = 4) {
      const pool = [...new Set(distractors.filter((d) => d !== correct))];
      const opts = shuffle([correct, ...shuffle(pool).slice(0, count - 1)]);
      return { options: opts, answer: opts.indexOf(correct) };
    }

    /* ---------------- Sfida 1: prossimo passaggio ------------------------ */
    function genNext(only) {
      for (let attempt = 0; attempt < 30; attempt++) {
        const algo = only || pick(SortEngine.ALGO_IDS);
        const n = rnd(6, 8);
        const res = SortEngine.run(algo, distinct(n, 1, 60));
        const actionIdx = res.events.map((e, i) => (SortEngine.ACTION_TYPES.has(e.t) ? i : -1)).filter((i) => i > 0);
        if (actionIdx.length < 4) continue;
        const ei = pick(actionIdx.slice(1));
        const ev = res.events[ei];
        const before = res.states[ei - 1];
        const arr = before.arr;
        const correct = SortEngine.describe(ev, arr);
        const ok = (i) => Number.isInteger(i) && i >= 0 && i < n;
        const D = [];
        const add = (e) => {
          if (e.v === null) return;
          if ((e.t === "compare" || e.t === "swap") && e.i === e.j) return; // niente A[x] con se stesso
          if (["i", "j", "from", "k"].every((f) => e[f] === undefined || e[f] === null || ok(e[f]))) D.push(SortEngine.describe(e, arr));
        };
        const { i, j } = ev;
        switch (ev.t) {
          case "compare":
            if ((j === null || j === undefined) && ev.label === "pivot") { // Quick: A[i] o A[j] vs pivot
              const P = before.ptr;
              const other = i === P.i ? P.j : P.i;
              add({ t: "compare", i: i + 1, j: null, vj: ev.vj, label: "pivot" });
              add({ t: "compare", i: i - 1, j: null, vj: ev.vj, label: "pivot" });
              if (other !== undefined) add({ t: "compare", i: other, j: null, vj: ev.vj, label: "pivot" });
              if (P.i !== undefined && P.j !== undefined && P.i < P.j) add({ t: "swap", i: P.i, j: P.j });
            } else if (j === null || j === undefined) { // Insertion: A[j] vs key
              add({ t: "compare", i: i - 1, j: null, vj: ev.vj });
              add({ t: "shift", i: i + 1, from: i });
              add({ t: "insert", i: i + 1, v: ev.vj });
              add({ t: "insert", i, v: ev.vj });
            } else {
              add({ t: "swap", i, j });
              add({ t: "compare", i, j: j + 1 }); add({ t: "compare", i: i + 1, j });
              add({ t: "compare", i: i - 1, j }); add({ t: "compare", i, j: j - 1 });
            }
            break;
          case "swap":
            add({ t: "compare", i, j });
            add({ t: "swap", i: i + 1, j }); add({ t: "swap", i, j: j + 1 }); add({ t: "swap", i: i - 1, j });
            add({ t: "compare", i: i + 1, j: j + 1 });
            break;
          case "shift":
            add({ t: "insert", i, v: before.key ? before.key.value : arr[i] });
            add({ t: "insert", i: ev.from, v: before.key ? before.key.value : arr[i] });
            add({ t: "compare", i: ev.from - 1, j: null, vj: before.key ? before.key.value : arr[i] });
            add({ t: "shift", i: ev.from, from: ev.from - 1 });
            break;
          case "insert":
            add({ t: "shift", i, from: i - 1 });
            add({ t: "insert", i: i - 1, v: ev.v }); add({ t: "insert", i: i + 1, v: ev.v });
            add({ t: "compare", i: i - 1, j: null, vj: ev.v });
            break;
          case "toAux": {
            const other = before.ptr.j !== undefined && before.ptr.j !== i ? before.ptr.j : before.ptr.i;
            if (other !== undefined && other !== i) add({ t: "toAux", i: other, k: ev.k });
            add({ t: "toAux", i, k: ev.k + 1 }); add({ t: "toAux", i: i + 1, k: ev.k });
            add({ t: "copyBack", i: ev.k, v: arr[i] });
            if (other !== undefined && other !== i) add({ t: "compare", i: Math.min(i, other), j: Math.max(i, other) });
            break;
          }
          case "copyBack":
            add({ t: "copyBack", i: i + 1, v: before.aux ? before.aux[i + 1] : ev.v });
            add({ t: "toAux", i, k: i });
            add({ t: "copyBack", i: i - 1, v: ev.v });
            break;
        }
        // riempimento generico con confronti/scambi tra vicini
        for (let t = 0; t < 8 && D.length < 6; t++) {
          const x = rnd(0, n - 2);
          add({ t: Math.random() < 0.5 ? "compare" : "swap", i: x, j: x + 1 });
        }
        const c = choice(correct, D);
        if (c.options.length < 4) continue;
        return {
          type: "next", kind: "choice", algo,
          prompt: `<b>${name(algo)}</b> sta ordinando l'array qui sotto. Quale sarà la <b>prossima operazione</b> sulla memoria?`,
          context: { view: view(before), last: before.msg },
          ...c,
          explanation: `${esc(res.states[ei].msg)}<br><span class="muted">Riga di pseudocodice: <code>${esc(byId[algo].pseudocode[ev.line] || "")}</code></span>`,
        };
      }
      return genComplexity(only);
    }

    /* ---------------- Sfida 2: completa la passata ----------------------- */
    const PASSES = {
      selection(a, p) { // p = indice i della passata
        let m = p;
        for (let j = p + 1; j < a.length; j++) if (a[j] < a[m]) m = j;
        const out = a.slice();
        [out[p], out[m]] = [out[m], out[p]];
        return { out, note: m === p ? `Il minimo di A[${p}..${a.length - 1}] è già A[${p}]=${a[p]}.`
          : `Il minimo di A[${p}..${a.length - 1}] è A[${m}]=${a[m]}: va scambiato con A[${p}]=${a[p]}.` };
      },
      bubble(a, p) {
        const out = a.slice();
        for (let j = 0; j < out.length - 1 - p; j++) if (out[j] > out[j + 1]) [out[j], out[j + 1]] = [out[j + 1], out[j]];
        return { out, note: `Confrontando le coppie adiacenti da A[0] a A[${a.length - 1 - p}], il massimo ${out[a.length - 1 - p]} scorre fino in A[${a.length - 1 - p}].` };
      },
      insertion(a, p) { // inserisce A[p+1]
        const out = a.slice();
        const i = p + 1, key = out[i];
        let j = i - 1;
        while (j >= 0 && out[j] > key) { out[j + 1] = out[j]; j--; }
        out[j + 1] = key;
        return { out, note: `key = A[${i}]=${key}: gli elementi maggiori di ${key} scorrono a destra e key finisce in A[${j + 1}].` };
      },
    };

    /* Passate "semplici" (Selection, Bubble, Insertion): calcolate a mano. */
    function completeSimple(algo) {
      for (let attempt = 0; attempt < 50; attempt++) {
        const n = rnd(6, 7);
        let a = distinct(n, 1, 60);
        const k = rnd(0, n - 3); // passate gia' eseguite
        for (let p = 0; p < k; p++) a = PASSES[algo](a, p).out;
        const { out, note } = PASSES[algo](a, k);
        if (out.join() === a.join()) continue;           // passata senza effetti: non interessante
        if (algo === "bubble" && a.join() === a.slice().sort((x, y) => x - y).join()) continue;
        const sorted = a.map((_, i) => algo === "selection" ? i < k : algo === "bubble" ? i >= n - k : i <= k);
        const what = {
          selection: `la passata con i = ${k}`,
          bubble: `la passata ${k + 1} (j da 0 a ${n - 2 - k})`,
          insertion: `l'inserimento di A[${k + 1}]=${a[k + 1]}`,
        }[algo];
        const hint = {
          selection: () => { const rest = a.slice(k); return `Il minimo di A[${k}..${n - 1}] è ${Math.min(...rest)}.`; },
          bubble: () => `Alla fine della passata il massimo di A[0..${n - 1 - k}], cioè ${Math.max(...a.slice(0, n - k))}, sarà in A[${n - 1 - k}]; gli altri elementi avanzano di al più una posizione verso sinistra.`,
          insertion: () => `key = ${a[k + 1]}: cerca nella parte ordinata A[0..${k}] il primo elemento ≤ ${a[k + 1]} partendo da destra.`,
        }[algo]();
        return {
          type: "complete", kind: "swap", algo,
          prompt: `Questo è lo stato di <b>${name(algo)}</b> dopo ${k} passat${k === 1 ? "a" : "e"}. Esegui ${what}: clicca due barre per scambiarle finché l'array corrisponde allo stato <b>alla fine della passata</b>, poi premi Verifica.`,
          start: a, target: out, sorted, range: null, pivot: null, hint,
          explanation: `${note}<br>Stato corretto: <code>[${out.join(", ")}]</code>`,
        };
      }
      return null;
    }

    /* Passaggi di Merge, Quick e Heap: estratti da un'esecuzione reale del
       motore, quindi identici al simulatore e al codice C. */
    function completeEngine(algo) {
      for (let attempt = 0; attempt < 60; attempt++) {
        const n = rnd(6, 8);
        const res = SortEngine.run(algo, distinct(n, 1, 60));
        const E = res.events, S = res.states;
        const cands = [];
        E.forEach((e, i) => {
          if (algo === "merge" && e.t === "merge" && e.hi - e.lo >= 2) cands.push(i);
          if (algo === "quick" && e.t === "call" && e.hi - e.lo >= 2) cands.push(i);
          if (algo === "heap" && (e.t === "init" || (e.t === "extract" && S[i].heapSize >= 4))) cands.push(i);
        });
        if (!cands.length) continue;
        const idx = pick(cands);
        const ev = E[idx], before = S[idx];
        let end = -1;
        for (let k = idx + 1; k < E.length && end < 0; k++) {
          const t = E[k].t;
          if (algo === "merge" && t === "merged" && E[k].lo === ev.lo && E[k].hi === ev.hi) end = k;
          if (algo === "quick" && t === "partitioned") end = k;
          if (algo === "heap" && ev.t === "init" && t === "buildDone") end = k;
          if (algo === "heap" && ev.t === "extract" && (t === "extract" || t === "done")) end = k - 1;
        }
        if (end < 0) continue;
        const start = before.arr.slice(), target = S[end].arr.slice();
        if (start.join() === target.join()) continue;
        const swaps = [];
        for (let k = idx + 1; k <= end; k++) if (E[k].t === "swap") swaps.push(SortEngine.describe(E[k], S[k - 1].arr));
        const swapList = swaps.length ? `<br>Scambi eseguiti dall'algoritmo:<br>${swaps.map((t, i) => `${i + 1}. ${esc(t)}`).join("<br>")}` : "";
        const result = `<br>Stato corretto: <code>[${target.join(", ")}]</code>`;
        let prompt, range = null, pivot = null, explanation, hint;
        const sorted = before.sorted.slice();
        if (algo === "merge") {
          const { lo, mid, hi } = ev;
          range = [lo, hi];
          prompt = `<b>Merge Sort</b> sta per eseguire <code>merge(A, ${lo}, ${mid}, ${hi})</code>: le metà A[${lo}..${mid}] e A[${mid + 1}..${hi}] sono già ordinate. Riproduci il risultato della fusione scambiando le barre.`;
          hint = `Il merge prende ogni volta il minore tra i primi elementi delle due metà: il primo valore di A[${lo}..${hi}] sarà ${Math.min(start[lo], start[mid + 1])}.`;
          explanation = `merge copia in T sempre il minore tra A[i] (metà sinistra) e A[j] (metà destra), poi ricopia T[${lo}..${hi}] in A: il segmento diventa ordinato senza toccare il resto dell'array.${result}`;
        } else if (algo === "quick") {
          const { lo, hi } = ev;
          const mid = lo + ((hi - lo) >> 1);
          range = [lo, hi];
          pivot = mid;
          prompt = `<b>Quick Sort</b> esegue la partizione di <code>quickSort(A, ${lo}, ${hi})</code> con pivot = A[(${lo}+${hi})/2] = A[${mid}] = ${start[mid]}: i parte da ${lo} e avanza finché A[i] &lt; pivot, j parte da ${hi} e arretra finché A[j] &gt; pivot; se i ≤ j si scambiano. Riproduci lo stato quando i e j si incrociano.`;
          hint = `L'algoritmo esegue ${swaps.length} scamb${swaps.length === 1 ? "io" : "i"}. Il primo è: ${esc(swaps[0] || "")}.`;
          explanation = `La partizione non ordina il segmento: sposta soltanto, con gli scambi A[i] ↔ A[j], gli elementi che si trovano dalla parte sbagliata rispetto al pivot. Alla fine A[${lo}..j] ≤ ${start[mid]} ≤ A[i..${hi}].${swapList}${result}`;
        } else if (ev.t === "init") {
          prompt = `<b>Heap Sort</b>: esegui <code>build_max_heap</code> su questo array, chiamando max_heapify sui nodi da ${(n >> 1) - 1} fino a 0. Riproduci lo stato del max-heap ottenuto.`;
          hint = `L'algoritmo esegue ${swaps.length} scamb${swaps.length === 1 ? "io" : "i"}. Alla fine A[0] sarà il massimo, ${Math.max(...start)}.`;
          explanation = `build_max_heap parte dall'ultimo nodo interno e risale verso la radice; ogni max_heapify fa scendere un valore finché è ≥ dei figli.${swapList}${result}`;
        } else {
          const size = before.heapSize;
          range = [0, size - 1];
          prompt = `<b>Heap Sort</b> (heap size = ${size}): esegui <code>extract_node</code>, cioè scambia la radice A[0]=${start[0]} con A[${size - 1}], riduci l'heap a ${size - 1} elementi e ripristina il max-heap con max_heapify(A, ${size - 1}, 0).`;
          hint = `L'algoritmo esegue ${swaps.length} scamb${swaps.length === 1 ? "io" : "i"}: il primo è sempre radice ↔ ultima foglia.`;
          explanation = `Il massimo ${start[0]} finisce in A[${size - 1}] (zona ordinata); il valore arrivato in radice scende scambiandosi ogni volta con il figlio maggiore.${swapList}${result}`;
        }
        return { type: "complete", kind: "swap", algo, prompt, start, target, sorted, range, pivot, hint, explanation };
      }
      return null;
    }

    function genComplete(algo) {
      const a = algo || pick(SortEngine.ALGO_IDS);
      const q = PASSES[a] ? completeSimple(a) : completeEngine(a);
      return q || genComplexity(algo);
    }

    /* ---------------- Sfida 3: riconosci l'algoritmo --------------------- */
    const SIGNATURE = {
      selection: "Selection Sort confronta ogni A[j] con il minimo corrente (un indice fisso che cambia raramente) e fa al più uno scambio per iterazione.",
      insertion: "Insertion Sort confronta gli elementi con una variabile key e usa spostamenti A[j+1] ← A[j] seguiti da un inserimento.",
      bubble: "Bubble Sort confronta e scambia solo coppie adiacenti A[j], A[j+1], con j che avanza da sinistra a destra.",
      merge: "Merge Sort copia gli elementi nel buffer ausiliario T e poi li ricopia in A: è l'unico che usa un array di appoggio.",
      quick: "Quick Sort confronta gli elementi con il valore del pivot partendo da entrambe le estremità (i avanza da sinistra, j arretra da destra) e scambia A[i] con A[j] quando sono dalla parte sbagliata.",
      heap: "Heap Sort confronta un nodo con i figli 2i+1 e 2i+2 e scambia il padre con il figlio maggiore (max_heapify); poi scambia la radice A[0] con l'ultima foglia.",
    };

    function genRecognize() {
      const algo = pick(SortEngine.ALGO_IDS);
      const res = SortEngine.run(algo, distinct(rnd(7, 8), 1, 60));
      const acts = res.events.map((e, i) => (SortEngine.ACTION_TYPES.has(e.t) ? i : -1)).filter((i) => i > 0);
      const len = Math.min(8, acts.length);
      const start = rnd(0, Math.max(0, Math.floor((acts.length - len) / 2)));
      const seq = acts.slice(start, start + len).map((i) => SortEngine.describe(res.events[i], res.states[i - 1].arr));
      const others = shuffle(SortEngine.ALGO_IDS.filter((x) => x !== algo)).slice(0, 3);
      const c = choice(name(algo), others.map(name));
      return {
        type: "recognize", kind: "choice", algo,
        prompt: "Quale algoritmo sta eseguendo questa sequenza di operazioni?",
        context: { view: { arr: res.states[acts[start] - 1].arr, sorted: [], ptr: {} }, seq, caption: "Stato dell'array prima della sequenza" },
        ...c,
        explanation: SIGNATURE[algo],
      };
    }

    /* ---------------- Sfida 4: complessita' ------------------------------ */
    const CASE_NAME = { best: "migliore", average: "medio", worst: "peggiore" };
    const STATIC_Q = [
      { al: "selection", q: "Quanti confronti esegue Selection Sort su un array di n elementi già ordinato?", a: "n(n−1)/2", d: ["n−1", "n log₂ n", "0"],
        e: "Selection Sort cerca sempre il minimo scorrendo tutta la parte non ordinata: (n−1)+(n−2)+…+1 = n(n−1)/2 confronti, qualunque sia l'input." },
      { al: "merge", q: "Quale ricorrenza descrive il tempo di Merge Sort?", a: "T(n) = 2T(n/2) + Θ(n)", d: ["T(n) = T(n−1) + Θ(n)", "T(n) = T(n/2) + Θ(1)", "T(n) = 2T(n/2) + Θ(1)"],
        e: "Due chiamate ricorsive su metà array più un merge lineare. Per il Master Theorem (caso 2) la soluzione è Θ(n log n)." },
      { al: "heap", q: "Qual è il costo di build_max_heap su n elementi?", a: "O(n)", d: ["O(n log n)", "O(log n)", "O(n²)"],
        e: "Anche se ogni max_heapify costa O(log n), la maggior parte dei nodi è vicina alle foglie: la somma delle altezze è O(n)." },
      { al: "quick", q: "Quando Quick Sort raggiunge il caso peggiore O(n²)?", a: "Quando il pivot è sempre il minimo o il massimo del segmento",
        d: ["Quando l'array è già ordinato, con qualunque scelta del pivot", "Quando il pivot è sempre l'elemento mediano", "Mai: Quick Sort è sempre O(n log n)"],
        e: "Partizioni sbilanciate (n−1 e 0 elementi) danno T(n) = T(n−1) + Θ(n) = Θ(n²). Con il pivot centrale l'array già ordinato è invece un caso favorevole." },
      { al: "selection", q: "Qual è il numero massimo di scambi eseguiti da Selection Sort?", a: "n − 1", d: ["n(n−1)/2", "n log₂ n", "n²"],
        e: "Al più uno scambio per ciascuna delle n−1 iterazioni esterne: per questo Selection Sort è indicato quando le scritture sono costose." },
      { al: "insertion", q: "Insertion Sort ha costo Θ(n + I). Che cosa rappresenta I?", a: "Il numero di inversioni dell'array", d: ["Il numero di elementi distinti", "L'altezza della ricorsione", "Il numero di passate"],
        e: "Ogni spostamento A[j+1] ← A[j] elimina esattamente un'inversione (coppia fuori ordine). Su un array quasi ordinato I è piccolo." },
      { al: "heap", q: "Qual è l'altezza di un heap binario con n elementi?", a: "⌊log₂ n⌋", d: ["n/2", "⌈√n⌉", "n − 1"],
        e: "Un heap è un albero binario completo: ogni livello raddoppia i nodi, quindi l'altezza è ⌊log₂ n⌋. Per questo max_heapify costa O(log n)." },
      { q: "Qual è il limite inferiore per gli ordinamenti basati su confronti (caso peggiore)?", a: "Ω(n log n)", d: ["Ω(n)", "Ω(n²)", "Ω(log n)"],
        e: "L'albero di decisione deve avere almeno n! foglie, quindi altezza ≥ log₂(n!) = Ω(n log n). Merge Sort e Heap Sort sono asintoticamente ottimi." },
      { al: "bubble", q: "In Bubble Sort, il numero totale di scambi è uguale a…", a: "il numero di inversioni dell'array", d: ["n − 1", "n(n−1)/2 sempre", "il numero di passate"],
        e: "Ogni scambio tra vicini fuori ordine elimina esattamente un'inversione, e l'algoritmo termina quando non ce ne sono più." },
      { al: "merge", q: "Quale proprietà rende Merge Sort stabile?", a: "Nel merge, a parità di valore, si copia prima l'elemento della metà sinistra",
        d: ["Divide sempre l'array esattamente a metà", "Usa un buffer ausiliario di n elementi", "Ha complessità O(n log n) in tutti i casi"],
        e: "Il confronto A[i] ≤ A[j] preferisce la metà sinistra: gli elementi uguali mantengono l'ordine relativo originale." },
      { al: "quick", q: "Perché Quick Sort usa in media O(log n) di spazio pur essendo in-place?", a: "Per lo stack delle chiamate ricorsive",
        d: ["Per il buffer di partizione", "Per memorizzare i pivot", "Per la copia dell'array"],
        e: "La partizione lavora in loco, ma ogni livello di ricorsione occupa un record di attivazione: in media log n livelli, n nel caso peggiore." },
    ];

    function genComplexity(only) {
      const own = only ? STATIC_Q.filter((q) => q.al === only) : [];
      // con un algoritmo scelto: domande su tempo/spazio/stabilita' o domande teoriche su di lui
      const r = only ? (own.length && Math.random() < 0.4 ? 1 : Math.random() * 0.46) : Math.random();
      const A = only ? byId[only] : pick(ALGOS);
      const base = { type: "complexity", kind: "choice", algo: A.id };
      const cxs = ["O(n)", "O(n log n)", "O(n²)", "O(log n)"];
      if (r < 0.22) {
        const cs = pick(["best", "average", "worst"]);
        const c = choice(A.time[cs], cxs);
        return { ...base, prompt: `Qual è la complessità temporale di <b>${A.name}</b> nel caso <b>${CASE_NAME[cs]}</b>?`, ...c,
          explanation: A.cases[cs] };
      }
      if (r < 0.34) {
        const c = choice(A.space, ["O(1)", "O(log n)", "O(n)", "O(n log n)"]);
        return { ...base, prompt: `Quanto spazio ausiliario richiede <b>${A.name}</b> (implementazione del Code Lab)?`, ...c,
          explanation: A.space === "O(log n)" ? "Quick Sort è in-place ma la ricorsione occupa in media O(log n) di stack (O(n) nel caso peggiore)."
            : A.space === "O(n)" ? "Merge Sort usa un buffer ausiliario di n elementi per fondere le due metà."
              : `${A.name} lavora in loco con un numero costante di variabili ausiliarie.` + (A.id === "heap" ? " (La max_heapify ricorsiva aggiunge O(log n) di stack; la versione iterativa è O(1).)" : "") };
      }
      if (r < 0.46) {
        const c = choice(A.stable ? "Sì, è stabile" : "No, non è stabile", ["Sì, è stabile", "No, non è stabile"], 2);
        return { ...base, prompt: `<b>${A.name}</b> è un algoritmo di ordinamento stabile?`, ...c, explanation: A.stability_note };
      }
      if (r < 0.62) {
        const variants = [
          { q: "Quale algoritmo garantisce O(n log n) nel caso peggiore ed è in-place?", ok: (a) => a.time.worst === "O(n log n)" && a.in_place,
            e: "Heap Sort: Merge Sort ha lo stesso caso peggiore ma richiede O(n) di spazio; Quick Sort è in-place ma degenera a O(n²)." },
          { q: "Quale di questi algoritmi NON è in-place?", ok: (a) => !a.in_place, e: "Merge Sort richiede un buffer ausiliario di n elementi per il merge." },
          { q: "Quale di questi algoritmi è stabile?", ok: (a) => a.stable, e: "Sono stabili Insertion, Bubble e Merge Sort; Selection, Quick e Heap Sort spostano elementi a distanza e non lo sono." },
          { q: "Quale di questi algoritmi ha caso migliore O(n)?", ok: (a) => a.time.best === "O(n)", e: "Insertion Sort e Bubble Sort (con flag swapped) riconoscono un array già ordinato con una sola passata lineare." },
          { q: "Quale di questi algoritmi ha caso peggiore O(n²) ma caso medio O(n log n)?", ok: (a) => a.time.worst === "O(n²)" && a.time.average === "O(n log n)",
            e: "Quick Sort: veloce in media, ma partizioni sbilanciate lo portano a O(n²)." },
        ];
        const v = pick(variants);
        const good = ALGOS.filter(v.ok), bad = ALGOS.filter((a) => !v.ok(a));
        const right = pick(good);
        const c = choice(right.name, shuffle(bad).slice(0, 3).map((a) => a.name));
        return { ...base, algo: right.id, prompt: v.q, ...c, explanation: v.e };
      }
      const s = pick(own.length ? own : STATIC_Q);
      return { ...base, algo: null, prompt: s.q, ...choice(s.a, s.d), explanation: s.e };
    }

    /* ---------------- Sfida 5: ordina i passaggi ------------------------- */
    function genOrder(only) {
      for (let attempt = 0; attempt < 40; attempt++) {
        const algo = only || pick(SortEngine.ALGO_IDS);
        const res = SortEngine.run(algo, distinct(rnd(5, 6), 1, 50));
        const acts = res.events.map((e, i) => (SortEngine.ACTION_TYPES.has(e.t) ? i : -1)).filter((i) => i > 0);
        if (acts.length < 5) continue;
        const s = rnd(0, acts.length - 4);
        const win = acts.slice(s, s + 4);
        const texts = win.map((i) => SortEngine.describe(res.events[i], res.states[i - 1].arr));
        if (new Set(texts).size !== 4) continue;
        let shuffled = shuffle(texts);
        if (shuffled.join() === texts.join()) shuffled = [texts[1], texts[0], texts[3], texts[2]];
        const before = res.states[win[0] - 1];
        return {
          type: "order", kind: "order", algo,
          prompt: `<b>${name(algo)}</b>: partendo dallo stato qui sotto, metti nell'ordine corretto le prossime quattro operazioni.`,
          context: { view: view(before), last: before.msg },
          items: shuffled, correct: texts,
          explanation: `Ordine corretto:<br>${texts.map((t, i) => `${i + 1}. ${esc(t)}`).join("<br>")}`,
        };
      }
      return genComplexity(only);
    }

    const GENERATORS = { next: genNext, complete: genComplete, recognize: genRecognize, complexity: genComplexity, order: genOrder };
    /* algo (facoltativo) limita le domande a un solo algoritmo; "Riconosci
       l'algoritmo" lo ignora, perche' la risposta sarebbe gia' nota. */
    return {
      generate: (type, algo) => GENERATORS[type](type === "recognize" ? null : (byId[algo] ? algo : null)),
      TYPES: Object.keys(GENERATORS),
      shuffle,
    };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = create;
  else root.TrainingGen = create(root.SortEngine, root.App.ALGOS);
})(typeof window !== "undefined" ? window : globalThis);
