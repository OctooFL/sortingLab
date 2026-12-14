/* Sorting Lab - dashboard: statistiche, progressi e animazione dell'hero. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);

  function renderStats() {
    const s = Progress.get();
    const info = Progress.levelInfo(s.xp);
    $("lvl-n").textContent = info.level;
    $("lvl-title").textContent = info.title;
    $("lvl-xp").textContent = `${s.xp} XP totali`;
    $("lvl-next").textContent = `${info.into}/${info.need} XP verso il livello ${info.level + 1}`;
    $("lvl-arc").style.strokeDashoffset = String(251.3 * (1 - info.pct / 100));

    $("st-answered").textContent = s.answered;
    $("st-acc").textContent = s.answered ? `${Math.round((s.correct / s.answered) * 100)}%` : "—";
    $("st-streak").textContent = s.bestStreak;
    $("st-studied").innerHTML = `${Progress.studiedCount()}<small>/6</small>`;
    $("best-session").textContent = s.bestSession
      ? `${s.bestSession.score} pt (${s.bestSession.correct}/${s.bestSession.total})` : "—";
    $("sessions").textContent = s.sessions;
    $("cur-streak").textContent = s.streak;
    $("history").innerHTML = s.history.length
      ? s.history.slice(-10).map((h) => `<i class="${h.ok ? "ok" : "ko"}" title="${Progress.TYPES[h.type].name}"></i>`).join("")
      : `<span class="muted">nessuna</span>`;

    $("type-stats").innerHTML = Object.entries(Progress.TYPES).map(([k, t]) => {
      const d = s.types[k];
      const pct = d.answered ? Math.round((d.correct / d.answered) * 100) : 0;
      return `<div class="type-row"><span>${t.name}</span><div class="progress"><span style="width:${pct}%"></span></div>
        <span class="pct">${d.answered ? `${d.correct}/${d.answered}` : "—"}</span></div>`;
    }).join("");

    const kinds = [["sim", "Simulato"], ["theory", "Teoria"], ["code", "Codice"]];
    $("algo-progress").innerHTML = App.ALGOS.map((a) => {
      const p = s.algos[a.id];
      const done = kinds.filter(([k]) => p[k]).length;
      return `<div class="type-row"><span>${a.name}</span><div class="progress"><span style="width:${(done / 3) * 100}%"></span></div>
        <span class="pct">${done}/3</span></div>`;
    }).join("");

    document.querySelectorAll(".study[data-algo]").forEach((box) => {
      const p = s.algos[box.dataset.algo];
      box.innerHTML = kinds.map(([k, label]) => `<span class="chip ${p[k] ? "on" : ""}">${p[k] ? "✓ " : ""}${label}</span>`).join("");
    });
  }

  $("reset-progress").addEventListener("click", () => {
    if (confirm("Vuoi davvero azzerare XP, statistiche e progressi salvati in questo browser?")) {
      Progress.reset();
      renderStats();
      App.toast("Progressi azzerati.");
    }
  });

  Progress.onChange(renderStats);
  renderStats();

  /* Hero: un vero algoritmo (a rotazione) eseguito in loop sulle barre. */
  const box = $("hero-bars");
  const label = $("hero-label");
  const order = ["bubble", "insertion", "quick", "selection", "heap", "merge"];
  const names = { bubble: "bubble_sort()", insertion: "insertion_sort()", quick: "quick_sort()", selection: "selection_sort()", heap: "heap_sort()", merge: "merge_sort()" };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let round = 0;

  function runHero() {
    const algo = order[round++ % order.length];
    const n = 16;
    const arr = App.shuffle(Array.from({ length: n }, (_, i) => 8 + i * 6));
    const states = SortEngine.run(algo, arr).states;
    label.textContent = names[algo];
    box.innerHTML = arr.map(() => "<span></span>").join("");
    const spans = [...box.children];
    let k = 0;
    const draw = (st) => {
      const hot = new Set([...st.cmp, ...st.swp, ...st.wr]);
      st.arr.forEach((v, i) => {
        spans[i].style.height = `${v}%`;
        spans[i].className = hot.has(i) ? "c" : st.sorted[i] && algo !== "insertion" ? "s" : "";
      });
    };
    if (reduce) { draw(states[states.length - 1]); return; }
    const step = () => {
      if (k >= states.length) { setTimeout(runHero, 1400); return; }
      draw(states[k]);
      k += states.length > 160 ? 2 : 1;
      setTimeout(step, 70);
    };
    step();
  }
  runHero();
})();
