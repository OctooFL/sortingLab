/* Test del motore: node tests/test_engine.js
   - l'output di ogni algoritmo coincide con l'ordinamento atteso;
   - ripetendo solo gli eventi "azione" sull'array iniziale si ottiene
     esattamente l'array di ogni istantanea (gli eventi sono la verita');
   - i contatori sono identici con e senza registrazione delle istantanee;
   - proprieta' specifiche: max-heap valido dopo build, pivot definitivo, ecc. */
const E = require("../public/static/js/engine.js");
let failures = 0, checks = 0;
const fail = (m) => { failures++; console.error("FAIL:", m); };
const rnd = (n, max) => Array.from({ length: n }, () => Math.floor(Math.random() * max) - 5);

function replay(algo, input, res) {
  const arr = input.slice();
  const aux = new Array(input.length).fill(null);
  res.events.forEach((ev, idx) => {
    switch (ev.t) {
      case "swap": [arr[ev.i], arr[ev.j]] = [arr[ev.j], arr[ev.i]]; break;
      case "shift": arr[ev.i] = arr[ev.from]; break;
      case "insert": arr[ev.i] = ev.v; break;
      case "toAux": aux[ev.k] = arr[ev.i]; break;
      case "copyBack": arr[ev.i] = aux[ev.i]; break;
    }
    const st = res.states[idx];
    checks++;
    if (st.arr.join() !== arr.join()) fail(`${algo} replay mismatch at event ${idx} (${ev.t}) input=${input}`);
  });
}

for (const algo of E.ALGO_IDS) {
  for (let trial = 0; trial < 400; trial++) {
    const n = trial < 6 ? trial : 1 + Math.floor(Math.random() * 33);
    const input = trial % 7 === 0 ? rnd(n, 4) : rnd(n, 100); // anche molti duplicati
    const res = E.run(algo, input);
    const expected = input.slice().sort((a, b) => a - b);
    checks++;
    if (res.output.join() !== expected.join()) fail(`${algo} wrong output for ${input}: ${res.output}`);
    checks++;
    if (res.states.length !== res.events.length) fail(`${algo} states/events length`);
    const last = res.states[res.states.length - 1];
    checks++;
    if (last.arr.join() !== expected.join() || !last.sorted.every(Boolean)) fail(`${algo} final state`);
    replay(algo, input, res);
    const fast = E.run(algo, input, { record: false });
    checks++;
    if (JSON.stringify(fast.stats) !== JSON.stringify(res.stats)) fail(`${algo} stats differ`);
    // Proprieta' specifiche
    res.events.forEach((ev, idx) => {
      const st = res.states[idx];
      if (algo === "heap" && ev.t === "buildDone") {
        checks++;
        for (let i = 0; i < st.arr.length; i++)
          for (const c of [2 * i + 1, 2 * i + 2])
            if (c < st.arr.length && st.arr[c] > st.arr[i]) fail(`heap property violated after build: ${st.arr}`);
      }
      if (algo === "quick" && ev.t === "partitioned") {
        checks++;
        const { lo, hi, i, j, pivot } = ev;
        if (!(i > j)) fail(`quick: i e j non incrociati`);
        for (let k = lo; k <= j; k++) if (!(st.arr[k] <= pivot)) fail(`quick left side ${st.arr}`);
        for (let k = i; k <= hi; k++) if (!(st.arr[k] >= pivot)) fail(`quick right side ${st.arr}`);
        for (let k = j + 1; k < i; k++) if (st.arr[k] !== pivot) fail(`quick middle != pivot ${st.arr}`);
      }
      if ((ev.t === "sorted" && (algo === "selection" || algo === "bubble" || algo === "heap")) || (algo === "quick" && ev.t === "partitioned")) {
        checks++;
        st.sorted.forEach((s, k) => { if (s && st.arr[k] !== expected[k]) fail(`${algo} marked sorted but not final at ${k}`); });
      }
      if (algo === "merge" && ev.t === "merged") {
        checks++;
        const seg = st.arr.slice(ev.lo, ev.hi + 1);
        if (seg.join() !== seg.slice().sort((a, b) => a - b).join()) fail(`merge segment not sorted`);
      }
    });
  }
  console.log(`${algo.padEnd(10)} ok`);
}

// Stabilita': ordino coppie (chiave, indice originale) codificate come chiave*1000+id?
// Non applicabile direttamente (gli algoritmi confrontano interi). Verifichiamo i
// conteggi teorici noti invece:
const sortedIn = Array.from({ length: 50 }, (_, i) => i);
const rev = sortedIn.slice().reverse();
const c = (a, x) => E.run(a, x, { record: false }).stats.cmp;
const expect = (name, got, want) => { checks++; if (got !== want) fail(`${name}: ${got} != ${want}`); };
expect("insertion best n-1", c("insertion", sortedIn), 49);
expect("bubble best n-1", c("bubble", sortedIn), 49);
expect("selection n(n-1)/2", c("selection", sortedIn), 1225);
expect("insertion worst n(n-1)/2", c("insertion", rev), 1225);
expect("bubble worst n(n-1)/2", c("bubble", rev), 1225);

console.log(`\n${checks} controlli, ${failures} errori`);
process.exit(failures ? 1 : 0);
