/* ==========================================================================
   Sorting Lab - pagina Confronto: benchmark (grafico canvas) e gara visiva.
   ========================================================================== */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const COLORS = { selection: "#f472b6", insertion: "#22d3ee", bubble: "#fbbf24", merge: "#34d399", quick: "#a78bfa", heap: "#60a5fa" };
  const SIZES = [10, 50, 100, 250, 500, 1000, 2000];
  const ALGOS = App.ALGOS;

  function makeInput(kind, n) {
    const r = App.randomArray(n, 1, 10000);
    switch (kind) {
      case "sorted": return r.sort((a, b) => a - b);
      case "reversed": return r.sort((a, b) => b - a);
      case "nearly": {
        const a = r.sort((x, y) => x - y);
        for (let k = 0; k < Math.max(1, Math.floor(n / 20)); k++) {
          const i = App.randInt(0, n - 2);
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
        }
        return a;
      }
      case "dupes": return Array.from({ length: n }, () => App.randInt(1, 5));
      default: return r;
    }
  }

  /* ---------------- Benchmark ------------------------------------------------ */
  let data = null; // { [algo]: [{n, cmp, wr, ops, time}] }
  const hidden = new Set();

  async function runBench() {
    const kind = $("b-input").value;
    const btn = $("b-run");
    btn.disabled = true;
    data = Object.fromEntries(ALGOS.map((a) => [a.id, []]));
    const reps = kind === "random" || kind === "nearly" || kind === "dupes" ? 3 : 1;
    let done = 0;
    const total = SIZES.length * ALGOS.length;
    for (const n of SIZES) {
      const inputs = Array.from({ length: reps }, () => makeInput(kind, n));
      for (const a of ALGOS) {
        let cmp = 0, wr = 0, time = 0;
        for (const inp of inputs) {
          const res = SortEngine.run(a.id, inp, { record: false });
          cmp += res.stats.cmp;
          wr += res.stats.wr;
          // tempo: ripetizioni multiple sugli array piccoli per una misura stabile
          const loops = Math.max(1, Math.floor(4000 / n));
          const t0 = performance.now();
          for (let l = 0; l < loops; l++) SortEngine.run(a.id, inp, { record: false });
          time += (performance.now() - t0) / loops;
        }
        data[a.id].push({ n, cmp: cmp / reps, wr: wr / reps, ops: (cmp + wr) / reps, time: time / reps });
        done++;
        $("bench-status").textContent = `Calcolo… ${Math.round((done / total) * 100)}%`;
        await new Promise((r) => setTimeout(r, 0)); // lascia respirare l'interfaccia
        drawChart();
      }
    }
    $("bench-status").textContent = `Input: ${$("b-input").selectedOptions[0].text.toLowerCase()}`;
    btn.disabled = false;
  }

  const fmtNum = (v, metric) => metric === "time" ? (v < 1 ? v.toFixed(3) : v.toFixed(1)) + " ms"
    : v >= 1e6 ? (v / 1e6).toFixed(2) + " M" : v >= 1e3 ? (v / 1e3).toFixed(1) + " k" : Math.round(v).toString();

  let geom = null;
  function drawChart(hoverX) {
    const canvas = $("chart");
    const wrap = $("chart-wrap");
    const dpr = window.devicePixelRatio || 1;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!data) return;
    const metric = $("b-metric").value;
    const log = $("b-scale").value === "log";
    const pad = { l: 64, r: 16, t: 14, b: 36 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const series = ALGOS.filter((a) => !hidden.has(a.id) && data[a.id].length);
    let maxY = 0, minY = Infinity;
    series.forEach((a) => data[a.id].forEach((p) => { maxY = Math.max(maxY, p[metric]); if (p[metric] > 0) minY = Math.min(minY, p[metric]); }));
    if (!maxY) maxY = 1;
    if (!isFinite(minY)) minY = 1;
    // passo "rotondo" per le tacche dell'asse lineare (1, 2, 2.5, 5 x 10^k)
    const raw = maxY / 5, mag = 10 ** Math.floor(Math.log10(raw));
    const stepY = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    if (!log) maxY = Math.ceil(maxY / stepY) * stepY;
    const maxN = SIZES[SIZES.length - 1];
    const x = (n) => pad.l + (n / maxN) * pw;
    const lmin = Math.floor(Math.log10(Math.max(minY, 1e-3))), lmax = Math.ceil(Math.log10(maxY));
    const y = (v) => log
      ? pad.t + ph - ((Math.log10(Math.max(v, 10 ** lmin)) - lmin) / Math.max(1, lmax - lmin)) * ph
      : pad.t + ph - (v / maxY) * ph;

    // griglia e assi
    ctx.font = "11px JetBrains Mono, monospace";
    ctx.fillStyle = "#7f87a3";
    ctx.strokeStyle = "#252b40";
    ctx.lineWidth = 1;
    const ticks = log ? Array.from({ length: lmax - lmin + 1 }, (_, i) => 10 ** (lmin + i)) : Array.from({ length: Math.round(maxY / stepY) + 1 }, (_, i) => stepY * i);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ticks.forEach((t) => {
      const yy = y(t);
      ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(W - pad.r, yy); ctx.stroke();
      ctx.fillText(fmtNum(t, metric), pad.l - 8, yy);
    });
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    SIZES.forEach((n) => { if (n >= 100 || n === 10) ctx.fillText(n, x(n), pad.t + ph + 8); });
    ctx.fillText("n (dimensione dell'array)", pad.l + pw / 2, pad.t + ph + 22);

    // serie
    series.forEach((a) => {
      const pts = data[a.id];
      ctx.strokeStyle = COLORS[a.id];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(x(p.n), y(p[metric])) : ctx.moveTo(x(p.n), y(p[metric]))));
      ctx.stroke();
      ctx.fillStyle = COLORS[a.id];
      pts.forEach((p) => { ctx.beginPath(); ctx.arc(x(p.n), y(p[metric]), 3, 0, Math.PI * 2); ctx.fill(); });
    });

    geom = { x, pad, pw, metric };
    if (hoverX !== undefined) {
      // dimensione piu' vicina al cursore
      const n = SIZES.reduce((best, s) => (Math.abs(x(s) - hoverX) < Math.abs(x(best) - hoverX) ? s : best), SIZES[0]);
      ctx.strokeStyle = "rgba(255,255,255,.25)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(x(n), pad.t); ctx.lineTo(x(n), pad.t + ph); ctx.stroke();
      ctx.setLineDash([]);
      const tip = $("chart-tip");
      const rows = series.map((a) => ({ a, p: data[a.id].find((q) => q.n === n) })).filter((r) => r.p)
        .sort((r1, r2) => r2.p[metric] - r1.p[metric]);
      if (!rows.length) { tip.style.display = "none"; return; }
      tip.innerHTML = `<b>n = ${n}</b>` + rows.map((r) => `<div><span style="color:${COLORS[r.a.id]}">${r.a.name}</span><span>${fmtNum(r.p[metric], metric)}</span></div>`).join("");
      tip.style.display = "block";
      const left = x(n) + 14;
      tip.style.left = (left + 190 > W ? x(n) - 200 : left) + "px";
      tip.style.top = pad.t + 6 + "px";
    }
  }

  function renderLegend() {
    $("chart-legend").innerHTML = ALGOS.map((a) =>
      `<label><input type="checkbox" data-algo="${a.id}" ${hidden.has(a.id) ? "" : "checked"}><i style="background:${COLORS[a.id]}"></i>${a.name}</label>`).join("");
    $("chart-legend").querySelectorAll("input").forEach((cb) => cb.addEventListener("change", () => {
      cb.checked ? hidden.delete(cb.dataset.algo) : hidden.add(cb.dataset.algo);
      drawChart();
    }));
  }

  $("b-run").addEventListener("click", runBench);
  $("b-input").addEventListener("change", runBench);
  $("b-metric").addEventListener("change", () => drawChart());
  $("b-scale").addEventListener("change", () => drawChart());
  $("chart").addEventListener("mousemove", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    drawChart(e.clientX - r.left);
  });
  $("chart").addEventListener("mouseleave", () => { $("chart-tip").style.display = "none"; drawChart(); });
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { drawChart(); drawRace(); }, 120); });

  /* ---------------- Gara -------------------------------------------------- */
  let race = null, raceTimer = null;

  function newRace() {
    stopRace();
    const input = makeInput($("r-input").value, 36).map((v) => Math.max(1, Math.round(v / 100)));
    race = ALGOS.map((a) => {
      const res = SortEngine.run(a.id, input);
      // solo gli eventi che sono operazioni elementari (+ stato finale)
      const frames = res.states.filter((s, i) => SortEngine.ACTION_TYPES.has(res.events[i].t));
      frames.push(res.states[res.states.length - 1]);
      return { a, frames, pos: 0, rank: null };
    });
    $("race").innerHTML = race.map((r) => `<div class="race-cell" id="rc-${r.a.id}">
      <header><b style="color:${COLORS[r.a.id]}">${r.a.name}</b><span class="info"></span></header><canvas></canvas></div>`).join("");
    drawRace();
    $("r-play").textContent = "Avvia gara";
  }

  function drawRace() {
    if (!race) return;
    race.forEach((r) => {
      const cell = $(`rc-${r.a.id}`);
      const canvas = cell.querySelector("canvas");
      const dpr = window.devicePixelRatio || 1;
      const W = canvas.clientWidth, H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const st = r.frames[Math.min(r.pos, r.frames.length - 1)];
      const n = st.arr.length, max = Math.max(...st.arr);
      const bw = W / n;
      const hot = new Set([...st.cmp, ...st.swp, ...st.wr]);
      const finished = r.pos >= r.frames.length - 1;
      st.arr.forEach((v, i) => {
        const h = (v / max) * (H - 4);
        ctx.fillStyle = finished ? "#34d399" : hot.has(i) ? (st.swp.includes(i) ? "#fb7185" : st.wr.includes(i) ? "#22d3ee" : "#fbbf24")
          : st.sorted[i] && r.a.id !== "insertion" ? "#2f9e7b" : "#4a5683";
        ctx.fillRect(i * bw + 1, H - h, Math.max(1, bw - 2), h);
      });
      cell.classList.toggle("done", finished);
      const ops = st.stats.cmp + st.stats.wr;
      cell.querySelector(".info").innerHTML = (r.rank ? `<span class="rank">#${r.rank}</span> · ` : "") + `${ops} operazioni`;
    });
  }

  function stepRace() {
    let finishedNow = 0;
    race.forEach((r) => {
      if (r.pos < r.frames.length - 1) {
        r.pos++;
        if (r.pos === r.frames.length - 1) finishedNow++;
      }
    });
    if (finishedNow) {
      const ranked = race.filter((r) => r.pos >= r.frames.length - 1 && !r.rank);
      const already = race.filter((r) => r.rank).length;
      ranked.forEach((r) => { r.rank = already + 1; });
    }
    drawRace();
    if (race.every((r) => r.pos >= r.frames.length - 1)) {
      stopRace();
      $("r-play").textContent = "Rigioca";
    }
  }

  function stopRace() {
    clearInterval(raceTimer);
    raceTimer = null;
  }

  $("r-play").addEventListener("click", () => {
    if (raceTimer) { stopRace(); $("r-play").textContent = "Riprendi"; return; }
    if (race.every((r) => r.pos >= r.frames.length - 1)) race.forEach((r) => { r.pos = 0; r.rank = null; });
    startRaceTimer();
    $("r-play").textContent = "Pausa";
  });

  /* Velocita' della gara: operazioni eseguite da ciascun algoritmo per frame
     (~60 frame al secondo). Sotto 1, un'operazione ogni 1/v frame. */
  let frameCount = 0;
  function startRaceTimer() {
    clearInterval(raceTimer);
    raceTimer = setInterval(() => {
      const v = Number($("r-speed").value);
      frameCount++;
      if (v < 1) { if (frameCount % Math.round(1 / v) === 0) stepRace(); return; }
      for (let k = 0; k < v && raceTimer; k++) stepRace();
    }, 16);
  }
  $("r-speed").addEventListener("change", () => { if (raceTimer) startRaceTimer(); });
  $("r-new").addEventListener("click", newRace);
  $("r-input").addEventListener("change", newRace);

  renderLegend();
  newRace();
  runBench();
})();
