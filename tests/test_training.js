/* Test dei generatori del Training: node tests/test_training.js */
const { execSync } = require("child_process");
const path = require("path");
const SortEngine = require("../public/static/js/engine.js");
const create = require("../public/static/js/training-gen.js");
const root = path.join(__dirname, "..");
const ALGOS = JSON.parse(execSync('python -c "import json,algorithms_data as d;print(json.dumps(d.ALGORITHMS))"', { cwd: root }).toString());
const G = create(SortEngine, ALGOS);
let fails = 0;
const fail = (m, q) => { fails++; if (fails < 15) console.error("FAIL:", m, JSON.stringify(q).slice(0, 300)); };
for (const type of G.TYPES) {
  const counts = {};
  for (let t = 0; t < 3000; t++) {
    const q = G.generate(type);
    counts[q.type] = (counts[q.type] || 0) + 1;
    if (q.kind === "choice") {
      if (!(q.options.length >= 2)) fail("few options", q);
      if (new Set(q.options).size !== q.options.length) fail("dup options", q);
      if (q.options[q.answer] === undefined) fail("bad answer idx", q);
      if (q.options.some((o) => /undefined|null|NaN/.test(o))) fail("bad text", q);
      if (q.options.some((o) => { const m = o.match(/A\[(\d+)\].*A\[(\d+)\]/); return m && m[1] === m[2] && /^(Confronta|Scambia)/.test(o); })) fail("self op", q);
      if (q.type === "next" && q.options.length !== 4) fail("next needs 4", q);
    } else if (q.kind === "swap") {
      if (q.start.slice().sort((a, b) => a - b).join() !== q.target.slice().sort((a, b) => a - b).join()) fail("multiset", q);
      if (q.start.join() === q.target.join()) fail("noop", q);
    } else if (q.kind === "order") {
      if (q.items.length !== 4 || q.items.slice().sort().join() !== q.correct.slice().sort().join()) fail("order items", q);
      if (q.items.join() === q.correct.join()) fail("not shuffled", q);
    }
    if (!q.explanation || !q.prompt) fail("missing text", q);
  }
  console.log(type.padEnd(11), JSON.stringify(counts));
}
// Filtro per algoritmo: ogni categoria (tranne "recognize") rispetta l'algoritmo scelto
for (const type of G.TYPES) {
  for (const a of SortEngine.ALGO_IDS) {
    for (let t = 0; t < 300; t++) {
      const q = G.generate(type, a);
      if (type !== "recognize" && q.algo && q.algo !== a) fail(`filtro ${type}/${a} -> ${q.algo}`, q);
      if (type === "complete" && q.type !== "complete") fail(`complete/${a} non generata`, q);
      if (q.kind === "swap") {
        if (q.start.slice().sort((x, y) => x - y).join() !== q.target.slice().sort((x, y) => x - y).join()) fail("multiset", q);
        if (q.start.join() === q.target.join()) fail("noop", q);
        if (!q.hint) fail("hint mancante", q);
      }
    }
  }
}
console.log("filtro per algoritmo ok");

// esempio leggibile
console.log(JSON.stringify(G.generate("next"), null, 1).slice(0, 900));
console.log(fails ? `${fails} errori` : "tutto ok");
process.exit(fails ? 1 : 0);
