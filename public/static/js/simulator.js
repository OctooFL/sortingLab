/* ==========================================================================
   Sorting Lab - simulatore
   --------------------------------------------------------------------------
   La simulazione NON anima un ordinamento "finto": SortEngine.run() esegue
   l'algoritmo reale e restituisce un'istantanea per ogni evento. Questo file
   si limita a disegnare l'istantanea corrente e a spostarsi tra di esse.
   ========================================================================== */
(function () {
  "use strict";

  const root = document.getElementById("sim");
  if (!root) return;
  const ALGO = root.dataset.algo;
  const $ = (id) => document.getElementById(id);

  const TYPE_LABEL = {
    init: "Inizio", compare: "Confronto", swap: "Scambio", shift: "Spostamento", insert: "Inserimento",
    toAux: "Copia in T", copyBack: "Ricopia in A", key: "Selezione key", min: "Minimo", pass: "Controllo",
    sorted: "Parte ordinata", call: "Chiamata ricorsiva", split: "Divisione", merge: "Fusione",
    merged: "Fusione completata", pivot: "Scelta del pivot", partitioned: "Partizione completata",
    heapify: "max_heapify", buildDone: "Max-heap pronto", extract: "extract_node", done: "Completato",
  };

  const LEGENDS = {
    common: [["#fbbf24", "Confronto"], ["#fb7185", "Scambio"], ["#34d399", "Ordinato"], ["#5d6ba0", "Da ordinare"]],
    selection: [["#4a5683", "Fuori dalla scansione (attenuato)"]],
    insertion: [["#22d3ee", "Scrittura (spostamento/inserimento)"]],
    bubble: [],
    merge: [["#22d3ee", "Scrittura / copia"], ["#60a5fa", "Nodo diviso"], ["#8b5cf6", "Chiamata attiva"]],
    quick: [["#a855f7", "Elemento pivot"], ["#a78bfa", "Zona ≤ pivot (bordo, sinistra di i)"], ["#60a5fa", "Zona ≥ pivot (bordo, destra di j)"]],
    heap: [["#8b5cf6", "Nodo in max_heapify"], ["#34d399", "Estratto (fuori dall'heap)"]],
  };

  /* ---------------- Stato del simulatore ---------------------------------- */
  let input = [];
  let res = null;        // {states, events}
  let idx = 0;
  let playing = false;
  let timer = null;
  let completed = false; // XP di completamento assegnati per questo array
  let cols = [];         // riferimenti DOM alle colonne delle barre
  let maxVal = 1;
  let treeLayout = null; // layout dell'albero di Merge Sort

  const el = {
    bars: $("bars"), ptrs: $("ptrs"), aux: $("aux"), auxWrap: $("aux-wrap"),
    treePanel: $("tree-panel"), tree: $("tree"), treeTitle: $("tree-title"), treeHint: $("tree-hint"), heapInfo: $("heap-info"),
    phase: $("sim-phase"), extra: $("sim-extra"), play: $("btn-play"), playLabel: $("play-label"),
    prev: $("btn-prev"), next: $("btn-next"), timeline: $("timeline"), stepLabel: $("step-label"),
    stepType: $("step-type"), stepMsg: $("step-msg"), cmp: $("c-cmp"), swp: $("c-swp"), wr: $("c-wr"),
    speedSeg: $("speed-seg"), speedVal: $("speed-val"), size: $("size"), sizeVal: $("size-val"), preset: $("preset"),
    manual: $("manual"), manualErr: $("manual-err"), pseudo: $("pseudo"), legend: $("legend"),
  };

  /* ---------------- Generazione input ------------------------------------- */
  function makeInput(kind, n) {
    const r = App.randomArray(n, 5, 99);
    switch (kind) {
      case "sorted": return r.sort((a, b) => a - b);
      case "reversed": return r.sort((a, b) => b - a);
      case "nearly": {
        const a = r.sort((x, y) => x - y);
        for (let k = 0; k < Math.max(1, Math.floor(n / 6)); k++) {
          const i = App.randInt(0, n - 2);
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
        }
        return a;
      }
      case "dupes": {
        const pool = App.randomArray(Math.max(2, Math.floor(n / 4)), 10, 95);
        return Array.from({ length: n }, () => App.pick(pool));
      }
      default: return r;
    }
  }

  function parseManual(text) {
    const parts = text.split(/[\s,;]+/).filter(Boolean);
    if (parts.length < 2 || parts.length > 32) return { error: "Inserisci da 2 a 32 valori." };
    const nums = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) return { error: `"${p}" non è un intero positivo.` };
      const v = Number(p);
      if (v < 1 || v > 999) return { error: `${v} è fuori dall'intervallo 1–999.` };
      nums.push(v);
    }
    return { nums };
  }

  /* ---------------- Costruzione di una simulazione ------------------------ */
  function load(arr) {
    stop();
    input = arr.slice();
    res = SortEngine.run(ALGO, input);
    idx = 0;
    completed = false;
    maxVal = Math.max(...input, 1);
    el.manual.value = input.join(", ");
    el.size.value = input.length;
    el.sizeVal.textContent = input.length;
    el.timeline.max = res.states.length - 1;
    buildBars();
    if (ALGO === "merge") buildMergeLayout();
    render(-1);
  }

  function buildBars() {
    const n = input.length;
    el.bars.innerHTML = "";
    el.ptrs.innerHTML = "";
    el.aux.innerHTML = "";
    const gap = n > 24 ? 2 : n > 14 ? 4 : 6;
    root.style.setProperty("--gap", gap + "px");
    el.bars.classList.toggle("dense", n > 16);
    el.bars.classList.toggle("tiny", n > 26 && window.innerWidth < 700);
    cols = [];
    for (let i = 0; i < n; i++) {
      const col = document.createElement("div");
      col.className = "bar-col";
      col.innerHTML = `<div class="bar"><span class="bar-val"></span></div><div class="bar-idx">${i}</div>`;
      el.bars.appendChild(col);
      cols.push({ col, bar: col.firstChild, val: col.firstChild.firstChild });
      const p = document.createElement("div");
      el.ptrs.appendChild(p);
      if (ALGO === "merge") {
        const c = document.createElement("div");
        c.className = "aux-cell";
        el.aux.appendChild(c);
      }
    }
    const bracket = document.createElement("div");
    bracket.className = "range-bracket";
    el.bars.appendChild(bracket);
  }

  /* ---------------- Rendering --------------------------------------------- */
  function render(prevIdx) {
    const st = res.states[idx];
    const n = st.arr.length;
    const cmp = new Set(st.cmp), swp = new Set(st.swp), wr = new Set(st.wr);
    const range = st.range;

    // Zone della partizione di Quick Sort: A[l..i-1] <= pivot, A[j+1..r] >= pivot
    let ltZone = null, geZone = null;
    if (ALGO === "quick" && st.key && range && st.ptr.i !== undefined && st.ptr.j !== undefined) {
      ltZone = [range[0], st.ptr.i - 1];
      geZone = [st.ptr.j + 1, range[1]];
    }

    for (let i = 0; i < n; i++) {
      const { col, bar, val } = cols[i];
      const v = st.arr[i];
      bar.style.height = `${Math.max(3, (v / maxVal) * 100)}%`;
      val.textContent = v;
      const inHeap = st.heapSize === null || i < st.heapSize;
      col.className = "bar-col"
        + (st.sorted[i] && !(ALGO === "heap" && inHeap && st.type !== "done") ? " sorted" : "")
        + (range && (i < range[0] || i > range[1]) && !st.sorted[i] ? " dim" : "")
        + (cmp.has(i) ? " cmp" : "")
        + (swp.has(i) ? " swp" : "")
        + (wr.has(i) ? " wr" : "")
        + (st.pivot === i ? " pivot" : "");
      let shadow = "";
      if (ltZone && i >= ltZone[0] && i <= ltZone[1]) shadow = "inset 0 -5px 0 #a78bfa";
      if (geZone && i >= geZone[0] && i <= geZone[1]) shadow = "inset 0 -5px 0 #60a5fa";
      if (!col.className.match(/cmp|swp|wr|pivot/)) bar.style.boxShadow = shadow;
      else bar.style.boxShadow = "";
      bar.style.transform = "";
    }

    animateSwap(prevIdx, st);

    // Staffa sotto il segmento attivo
    const bracket = el.bars.querySelector(".range-bracket");
    if (range && st.type !== "done" && n > 0) {
      const a = cols[range[0]].col, b = cols[range[1]].col;
      bracket.style.left = a.offsetLeft + "px";
      bracket.style.width = (b.offsetLeft + b.offsetWidth - a.offsetLeft) + "px";
      bracket.style.opacity = "1";
    } else {
      bracket.style.opacity = "0";
    }

    // Puntatori (i, j, min, ...)
    const byIdx = {};
    Object.entries(st.ptr).forEach(([name, at]) => {
      if (at >= 0 && at < n) (byIdx[at] = byIdx[at] || []).push(name);
    });
    [...el.ptrs.children].forEach((cell, i) => {
      cell.innerHTML = (byIdx[i] || []).map((name) => `<span class="ptr p-${name.replace(/[^a-z]/g, "")}">${name}</span>`).join("");
    });

    renderAux(st);
    renderTree(st);
    renderInfo(st);
    updateControls();
  }

  /* Animazione FLIP: nello scambio le barre scivolano l'una verso l'altra. */
  function animateSwap(prevIdx, st) {
    if (prevIdx !== idx - 1 || st.type !== "swap" || st.swp.length !== 2) return;
    const [i, j] = st.swp;
    const dx = cols[j].col.offsetLeft - cols[i].col.offsetLeft;
    const bi = cols[i].bar, bj = cols[j].bar;
    const dur = parseInt(getComputedStyle(root).getPropertyValue("--dur")) || 280;
    [bi, bj].forEach((b) => { b.style.transition = "none"; });
    bi.style.transform = `translateX(${dx}px)`;
    bj.style.transform = `translateX(${-dx}px)`;
    void bi.offsetWidth; // forza il reflow
    [bi, bj].forEach((b) => {
      b.style.transition = `transform ${dur}ms cubic-bezier(.2,.8,.2,1), background .2s, box-shadow .2s`;
      b.style.transform = "translateX(0)";
    });
    setTimeout(() => { bi.style.transition = ""; bj.style.transition = ""; }, dur + 20);
  }

  function renderAux(st) {
    if (ALGO !== "merge") return;
    el.auxWrap.classList.toggle("hidden", !st.aux);
    if (!st.aux) return;
    const mark = new Set(st.auxMark);
    [...el.aux.children].forEach((c, k) => {
      const v = st.aux[k];
      const inRange = st.range && k >= st.range[0] && k <= st.range[1];
      c.textContent = v === null ? "" : v;
      c.className = "aux-cell" + (inRange ? " inrange" : "") + (v !== null ? " filled" : "") + (mark.has(k) ? " mark" : "");
    });
  }

  /* ---------------- Albero di ricorsione (Merge Sort) --------------------- */
  function buildMergeLayout() {
    const n = input.length;
    const rows = [];
    (function walk(lo, hi, d) {
      (rows[d] = rows[d] || []).push({ lo, hi, key: `${lo}-${hi}` });
      if (lo >= hi) return;
      const mid = lo + ((hi - lo) >> 1);
      walk(lo, mid, d + 1);
      walk(mid + 1, hi, d + 1);
    })(0, n - 1, 0);
    treeLayout = rows;
    el.tree.innerHTML = `<div class="mtree">${rows.map((row) => `<div class="mtree-row">${row.map((nd) =>
      `<div class="mnode" data-key="${nd.key}" style="left:calc(${(nd.lo / n) * 100}% + 1px);width:calc(${((nd.hi - nd.lo + 1) / n) * 100}% - 2px)"></div>`
    ).join("")}</div>`).join("")}</div>`;
  }

  function renderTree(st) {
    if (ALGO === "merge") {
      el.treePanel.classList.toggle("hidden", !st.tree);
      el.treeTitle.textContent = "Albero delle chiamate mergeSort(lo, hi)";
      el.treeHint.textContent = "blu = diviso · ciano = in fusione · verde = ordinato";
      el.heapInfo.innerHTML = "";
      if (!st.tree) return;
      const activeKey = st.range ? `${st.range[0]}-${st.range[1]}` : null;
      el.tree.querySelectorAll(".mnode").forEach((node) => {
        const key = node.dataset.key;
        const status = st.tree[key] || "idle";
        const [lo, hi] = key.split("-").map(Number);
        node.className = `mnode ${status}` + (key === activeKey && st.type !== "done" ? " active" : "");
        const vals = st.arr.slice(lo, hi + 1);
        node.textContent = status === "idle" ? `${lo}..${hi}` : vals.join(" ");
        node.title = `mergeSort(${lo}, ${hi}) — ${status}`;
      });
    } else if (ALGO === "heap") {
      el.treePanel.classList.remove("hidden");
      renderHeap(st);
    }
  }

  function renderHeap(st) {
    const a = st.arr, n = a.length;
    const size = st.heapSize === null ? n : st.heapSize;
    const depth = Math.floor(Math.log2(Math.max(n, 1))) + 1;
    const W = 640, levelH = 58, H = depth * levelH + 10;
    const maxSlots = 2 ** (depth - 1);
    const r = Math.max(9, Math.min(17, (W / maxSlots) / 2 - 2));
    const pos = (i) => {
      const d = Math.floor(Math.log2(i + 1));
      const p = i - (2 ** d - 1);
      return { x: ((p + 0.5) / 2 ** d) * W, y: 24 + d * levelH };
    };
    const cmp = new Set(st.cmp), swp = new Set(st.swp);
    // Verifica della proprieta' di max-heap sui nodi ancora nell'heap
    const bad = new Set();
    for (let i = 0; i < size; i++) {
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < size && a[c] > a[i]) bad.add(i);
    }
    let edges = "", nodes = "";
    for (let i = 1; i < n; i++) {
      const p = (i - 1) >> 1, A = pos(p), B = pos(i);
      edges += `<line class="edge${i >= size ? " out" : ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
    }
    for (let i = 0; i < n; i++) {
      const { x, y } = pos(i);
      const cls = ["node", i >= size ? "out" : "", cmp.has(i) ? "cmp" : "", swp.has(i) ? "swp" : "",
        st.heapNode === i ? "cur" : "", bad.has(i) && !cmp.has(i) && !swp.has(i) ? "bad" : ""].join(" ");
      nodes += `<g class="${cls}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y}" style="font-size:${Math.min(12, r * 0.85)}px">${a[i]}</text>` +
        (r >= 12 ? `<text class="ix" x="${x}" y="${y + r + 8}">${i}</text>` : "") + `</g>`;
    }
    el.tree.innerHTML = `<svg class="heap-svg" viewBox="0 0 ${W} ${H + 8}" role="img" aria-label="Albero dell'heap">${edges}${nodes}</svg>`;
    el.treeTitle.textContent = "Vista ad albero dell'heap (figli di i: 2i+1, 2i+2)";
    el.treeHint.textContent = "tratteggio verde = estratto";
    const building = st.phase === "build_max_heap";
    const prop = st.type === "done" ? `<span class="badge ok">Ordinamento completato</span>`
      : bad.size === 0 ? `<span class="badge ok">✓ Proprietà max-heap valida</span>`
      : `<span class="badge no">✗ ${bad.size} nod${bad.size === 1 ? "o viola" : "i violano"} la proprietà${building ? " (heap in costruzione)" : " (ripristino in corso)"}</span>`;
    el.heapInfo.innerHTML = `<span class="badge">heap size = <b>${size}</b></span>${prop}` +
      (size > 0 && st.type !== "done" ? `<span class="badge">radice = ${a[0]}</span>` : "");
  }

  function renderInfo(st) {
    el.phase.textContent = st.phase || (st.type === "init" ? "Pronto" : "");
    el.extra.innerHTML = st.key ? `<span class="key-reg">${st.key.label || "key"} = <b>${st.key.value}</b></span>` : "";
    el.stepType.textContent = TYPE_LABEL[st.type] || st.type;
    el.stepMsg.textContent = st.msg;
    el.cmp.textContent = st.stats.cmp;
    el.swp.textContent = st.stats.swp;
    el.wr.textContent = st.stats.wr;
    el.pseudo.querySelectorAll("div").forEach((d) => d.classList.toggle("hl", Number(d.dataset.line) === st.line));
    const hl = el.pseudo.querySelector(".hl");
    // Scorre solo dentro il riquadro dello pseudocodice (se ha la barra di
    // scorrimento), mai la pagina: su mobile il riquadro sta sotto le barre.
    if (hl && el.pseudo.scrollHeight > el.pseudo.clientHeight) {
      el.pseudo.scrollTop = hl.offsetTop - el.pseudo.clientHeight / 2;
    }
    el.timeline.value = idx;
    el.stepLabel.textContent = `${idx} / ${res.states.length - 1}`;
  }

  /* ---------------- Riproduzione ------------------------------------------ */
  /* Velocita': moltiplicatori rispetto a 1x = 400 ms per passo.
     La scelta viene ricordata in localStorage tra una visita e l'altra. */
  const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16];
  const SPEED_KEY = "sortinglab.speed";
  let speedIdx = SPEEDS.indexOf(Number(localStorage.getItem(SPEED_KEY)));
  if (speedIdx < 0) speedIdx = 2;

  function delay() {
    return Math.round(400 / SPEEDS[speedIdx]);
  }
  function setSpeed(i) {
    speedIdx = Math.max(0, Math.min(SPEEDS.length - 1, i));
    try { localStorage.setItem(SPEED_KEY, SPEEDS[speedIdx]); } catch (e) { /* storage non disponibile */ }
    applySpeed();
    // se sta riproducendo, il nuovo ritmo vale subito dal prossimo passo
    if (playing) { clearTimeout(timer); timer = setTimeout(tick, delay()); }
  }
  function applySpeed() {
    const d = delay();
    root.style.setProperty("--dur", Math.min(280, Math.round(d * 0.8)) + "ms");
    el.bars.style.setProperty("--h-dur", Math.min(280, Math.round(d * 0.8)) + "ms");
    el.speedVal.textContent = `${d} ms/passo`;
    el.speedSeg.querySelectorAll("button").forEach((b, i) => {
      b.classList.toggle("active", i === speedIdx);
      b.setAttribute("aria-pressed", String(i === speedIdx));
    });
    $("speed-down").disabled = speedIdx === 0;
    $("speed-up").disabled = speedIdx === SPEEDS.length - 1;
  }
  el.speedSeg.innerHTML = SPEEDS.map((v) => `<button type="button" title="${Math.round(400 / v)} ms per passo">${v < 1 ? (v === 0.5 ? "½" : "¼") : v}×</button>`).join("");
  el.speedSeg.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => setSpeed(i)));
  $("speed-down").addEventListener("click", () => setSpeed(speedIdx - 1));
  $("speed-up").addEventListener("click", () => setSpeed(speedIdx + 1));

  function goTo(newIdx) {
    const prev = idx;
    idx = Math.max(0, Math.min(res.states.length - 1, newIdx));
    if (idx !== prev) render(prev);
    if (idx === res.states.length - 1) onComplete();
  }

  function onComplete() {
    stop();
    if (completed) return;
    completed = true;
    const gained = Progress.completeSimulation(ALGO);
    if (gained) App.toast(`✅ Prima simulazione completa di <b>${App.algo(ALGO).name}</b>: <span class="xp-pop">+${gained} XP</span>`);
  }

  function tick() {
    if (!playing) return;
    if (idx >= res.states.length - 1) { onComplete(); return; }
    goTo(idx + 1);
    timer = setTimeout(tick, delay());
  }

  function play() {
    if (idx >= res.states.length - 1) { idx = 0; render(-1); }
    playing = true;
    updateControls();
    timer = setTimeout(tick, 120);
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    updateControls();
  }

  function updateControls() {
    if (!res) return;
    const atEnd = idx >= res.states.length - 1;
    el.playLabel.textContent = playing ? "❚❚ Pausa" : atEnd ? "▶ Rivedi" : idx === 0 ? "▶ Avvia" : "▶ Riprendi";
    el.prev.disabled = idx === 0;
    el.next.disabled = atEnd;
  }

  /* ---------------- Eventi UI ---------------------------------------------- */
  el.play.addEventListener("click", () => (playing ? stop() : play()));
  el.next.addEventListener("click", () => { stop(); goTo(idx + 1); });
  el.prev.addEventListener("click", () => { stop(); goTo(idx - 1); });
  $("btn-restart").addEventListener("click", () => { stop(); idx = 0; render(-1); });
  $("btn-new").addEventListener("click", () => load(makeInput(el.preset.value, Number(el.size.value))));
  el.timeline.addEventListener("input", () => { stop(); goTo(Number(el.timeline.value)); });
  el.size.addEventListener("input", () => { el.sizeVal.textContent = el.size.value; });
  el.size.addEventListener("change", () => load(makeInput(el.preset.value, Number(el.size.value))));
  el.preset.addEventListener("change", () => load(makeInput(el.preset.value, Number(el.size.value))));
  $("btn-apply").addEventListener("click", applyManual);
  el.manual.addEventListener("keydown", (e) => { if (e.key === "Enter") applyManual(); });

  function applyManual() {
    const r = parseManual(el.manual.value);
    el.manualErr.textContent = r.error || "";
    if (r.nums) load(r.nums);
  }

  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " ") { e.preventDefault(); playing ? stop() : play(); }
    else if (e.key === "ArrowRight") { stop(); goTo(idx + 1); }
    else if (e.key === "ArrowLeft") { stop(); goTo(idx - 1); }
    else if (e.key === "r" || e.key === "R") { stop(); idx = 0; render(-1); }
    else if (e.key === "+" || e.key === "=") setSpeed(speedIdx + 1);
    else if (e.key === "-" || e.key === "_") setSpeed(speedIdx - 1);
    else if (e.key === "n" || e.key === "N") load(makeInput(el.preset.value, Number(el.size.value)));
  });

  let resizeT;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { el.bars.classList.toggle("tiny", input.length > 26 && window.innerWidth < 700); render(-1); }, 150);
  });

  // Legenda
  el.legend.innerHTML = [...LEGENDS.common, ...(LEGENDS[ALGO] || [])]
    .map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");

  applySpeed();
  load(makeInput("random", ALGO === "heap" ? 10 : 12));
})();
