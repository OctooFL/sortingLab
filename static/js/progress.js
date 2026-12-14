/* ==========================================================================
   Sorting Lab - utilita' comuni + sistema di progressi (localStorage)
   --------------------------------------------------------------------------
   Regole di gioco (volutamente semplici):
   - ogni risposta corretta vale gli XP base della sfida + un bonus streak
     di +2 XP per ogni risposta consecutiva corretta (massimo +10);
   - una risposta sbagliata vale 0 XP e azzera la streak;
   - completare per la prima volta la simulazione di un algoritmo: +25 XP;
   - livelli: per passare dal livello L al livello L+1 servono L*100 XP
     (100 per il livello 2, altri 200 per il 3, altri 300 per il 4, ...).
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- Utilita' --------------------------------------------- */
  const ALGOS = JSON.parse(document.getElementById("algo-data").textContent);
  const byId = Object.fromEntries(ALGOS.map((a) => [a.id, a]));

  const App = {
    ALGOS,
    algo: (id) => byId[id],
    randInt: (min, max) => min + Math.floor(Math.random() * (max - min + 1)),
    randomArray(n, min = 5, max = 99) {
      return Array.from({ length: n }, () => App.randInt(min, max));
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    esc(s) {
      return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    },
    toast(html, cls = "") {
      let host = document.querySelector(".toast-host");
      if (!host) {
        host = document.createElement("div");
        host.className = "toast-host";
        host.setAttribute("aria-live", "polite");
        document.body.appendChild(host);
      }
      const t = document.createElement("div");
      t.className = `toast ${cls}`;
      t.innerHTML = html;
      host.appendChild(t);
      setTimeout(() => { t.style.transition = "opacity .4s"; t.style.opacity = "0"; }, 3200);
      setTimeout(() => t.remove(), 3700);
    },
  };

  /* ---------------- Progressi -------------------------------------------- */
  const KEY = "sortinglab.progress.v1";
  const TYPES = {
    next: { name: "Prossimo passaggio", xp: 15 },
    complete: { name: "Completa l'ordinamento", xp: 20 },
    recognize: { name: "Riconosci l'algoritmo", xp: 10 },
    complexity: { name: "Complessità", xp: 10 },
    order: { name: "Ordina i passaggi", xp: 20 },
  };
  const TITLES = ["Novizio", "Apprendista", "Esploratore", "Analista", "Ingegnere", "Architetto", "Maestro", "Leggenda"];

  function blank() {
    const algos = {};
    ALGOS.forEach((a) => { algos[a.id] = { sim: false, theory: false, code: false, simRuns: 0 }; });
    const types = {};
    Object.keys(TYPES).forEach((t) => { types[t] = { answered: 0, correct: 0 }; });
    return {
      xp: 0, streak: 0, bestStreak: 0, answered: 0, correct: 0,
      sessions: 0, bestSession: null, // {score, correct, total, date}
      algos, types, history: [], created: Date.now(),
    };
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw) return blank();
      const base = blank(); // unione con lo schema attuale (robusto ad aggiornamenti)
      return {
        ...base, ...raw,
        algos: Object.fromEntries(Object.keys(base.algos).map((k) => [k, { ...base.algos[k], ...(raw.algos || {})[k] }])),
        types: Object.fromEntries(Object.keys(base.types).map((k) => [k, { ...base.types[k], ...(raw.types || {})[k] }])),
      };
    } catch (e) {
      return blank();
    }
  }

  let state = load();
  const listeners = [];

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage pieno o disabilitato */ }
    listeners.forEach((fn) => fn(state));
  }

  function levelInfo(xp) {
    let level = 1, floor = 0;
    while (xp >= floor + level * 100) { floor += level * 100; level++; }
    const need = level * 100;
    return {
      level,
      title: TITLES[Math.min(level - 1, TITLES.length - 1)],
      into: xp - floor,
      need,
      pct: Math.round(((xp - floor) / need) * 100),
      nextAt: floor + need,
    };
  }

  function addXp(amount) {
    const before = levelInfo(state.xp).level;
    state.xp += amount;
    const after = levelInfo(state.xp);
    if (after.level > before) {
      setTimeout(() => App.toast(`🏆 <b>Livello ${after.level}!</b> Ora sei <b>${after.title}</b>.`, "levelup"), 400);
    }
    return after.level > before;
  }

  const Progress = {
    TYPES,
    get: () => state,
    levelInfo,
    onChange(fn) { listeners.push(fn); },
    markStudied(algoId, kind) {
      if (!state.algos[algoId] || state.algos[algoId][kind]) return;
      state.algos[algoId][kind] = true;
      save();
    },
    completeSimulation(algoId) {
      const a = state.algos[algoId];
      if (!a) return 0;
      a.simRuns++;
      let gained = 0;
      if (!a.sim) {
        a.sim = true;
        gained = 25;
        addXp(gained);
      }
      save();
      return gained;
    },
    /* Registra una risposta e restituisce gli XP guadagnati. */
    recordAnswer(type, ok) {
      state.answered++;
      state.types[type].answered++;
      let gained = 0;
      if (ok) {
        state.correct++;
        state.types[type].correct++;
        state.streak++;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        gained = TYPES[type].xp + Math.min((state.streak - 1) * 2, 10);
        addXp(gained);
      } else {
        state.streak = 0;
      }
      state.history.push({ type, ok, t: Date.now() });
      if (state.history.length > 30) state.history.shift();
      save();
      return { gained, streak: state.streak };
    },
    recordSession(score, correct, total) {
      state.sessions++;
      const best = state.bestSession;
      const isBest = !best || score > best.score;
      if (isBest) state.bestSession = { score, correct, total, date: Date.now() };
      save();
      return isBest;
    },
    studiedCount() {
      return Object.values(state.algos).filter((a) => a.sim || a.theory || a.code).length;
    },
    reset() {
      state = blank();
      save();
    },
  };

  /* ---------------- Navbar: badge livello + menu mobile ------------------ */
  function renderNavLevel() {
    const el = document.getElementById("nav-level");
    if (!el) return;
    const info = levelInfo(state.xp);
    el.innerHTML = `<span class="lvl-badge">${info.level}</span><span class="txt"><b>${state.xp}</b> XP</span>`;
    el.title = `Livello ${info.level} · ${info.title} — ${info.into}/${info.need} XP verso il livello ${info.level + 1}`;
  }
  Progress.onChange(renderNavLevel);
  renderNavLevel();

  const toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const nav = document.getElementById("main-nav");
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  window.App = App;
  window.Progress = Progress;
})();
