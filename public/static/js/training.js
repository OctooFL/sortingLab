/* Sorting Lab - interfaccia del Training Mode (sessioni, risposte, feedback). */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const G = window.TrainingGen;
  const T = Progress.TYPES;

  let session = null; // { mode, algo, total (0 = senza limite), bag[], i, score, correct, results[] }
  let current = null;  // domanda corrente
  let answered = false;

  /* ---------------- Scelte del menu (ricordate in localStorage) ------------- */
  const PREFS_KEY = "sortinglab.training.prefs";
  const CAT_NAME = { mixed: "Tutte le sfide", ...Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.name])) };
  let prefs = { mode: "complete", algo: "", len: 10 };
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }; } catch (e) { /* preferenze non valide */ }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* storage non disponibile */ }
  }

  function renderMenu() {
    const st = Progress.get();
    document.querySelectorAll("#cat-grid [data-mode]").forEach((c) => c.setAttribute("aria-checked", String(c.dataset.mode === prefs.mode)));
    document.querySelectorAll(".cat-stat").forEach((el) => {
      const k = el.dataset.stat;
      const d = k === "mixed"
        ? { answered: st.answered, correct: st.correct }
        : st.types[k];
      el.textContent = d.answered ? `${d.correct}/${d.answered} corrette` : "mai provata";
    });
    // "Riconosci l'algoritmo" non ha senso con un algoritmo fissato
    const noAlgo = prefs.mode === "recognize";
    document.querySelectorAll("#opt-algo [data-algo]").forEach((b) => {
      b.disabled = noAlgo && b.dataset.algo !== "";
      b.setAttribute("aria-checked", String(noAlgo ? b.dataset.algo === "" : b.dataset.algo === prefs.algo));
    });
    $("algo-note").textContent = noAlgo ? "In questa sfida l'algoritmo è proprio ciò che devi indovinare." :
      prefs.mode === "mixed" && prefs.algo ? "Il filtro vale per tutte le sfide tranne \"Riconosci l'algoritmo\"." : "";
    document.querySelectorAll("#opt-len [data-len]").forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.len) === prefs.len)));
    const algoName = !noAlgo && prefs.algo ? App.algo(prefs.algo).name : "tutti gli algoritmi";
    $("start-summary").textContent = `${CAT_NAME[prefs.mode]} · ${algoName} · ${prefs.len ? prefs.len + " domande" : "senza limite"}`;
  }

  document.querySelectorAll("#cat-grid [data-mode]").forEach((c) => c.addEventListener("click", () => { prefs.mode = c.dataset.mode; savePrefs(); renderMenu(); }));
  document.querySelectorAll("#opt-algo [data-algo]").forEach((b) => b.addEventListener("click", () => { prefs.algo = b.dataset.algo; savePrefs(); renderMenu(); }));
  document.querySelectorAll("#opt-len [data-len]").forEach((b) => b.addEventListener("click", () => { prefs.len = Number(b.dataset.len); savePrefs(); renderMenu(); }));
  $("start-btn").addEventListener("click", () => startSession(prefs.mode, prefs.algo, prefs.len));
  $("quit-btn").addEventListener("click", () => { if (session && session.results.length) endSession(); else showMenu(); });

  /* ---------------- Sessioni ------------------------------------------------ */
  function startSession(mode, algo = "", total = 10) {
    session = { mode, algo: mode === "recognize" ? "" : algo, total, bag: [], i: 0, score: 0, correct: 0, results: [] };
    $("menu").classList.add("hidden");
    $("play").classList.remove("hidden");
    $("quit-btn").classList.remove("hidden");
    nextQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* Tipo della prossima domanda: nella sessione mista si pesca da un
     "sacchetto" con le cinque sfide, rimescolato quando si svuota. */
  function nextType() {
    if (session.mode !== "mixed") return session.mode;
    if (!session.bag.length) session.bag = G.shuffle(G.TYPES);
    return session.bag.pop();
  }

  function nextQuestion() {
    if (session.total && session.i >= session.total) return endSession();
    current = G.generate(nextType(), session.algo);
    answered = false;
    renderQuestion();
    renderSide();
  }

  function endSession() {
    const { score, correct } = session;
    const total = session.results.length;
    $("quit-btn").classList.add("hidden");
    const isBest = total ? Progress.recordSession(score, correct, total) : false;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const msg = pct === 100 ? "Perfetto! Nessun errore." : pct >= 70 ? "Ottimo lavoro, continua così." : pct >= 40 ? "Buon inizio: rivedi le spiegazioni e riprova." : "Ripassa la teoria e usa il simulatore, poi riprova.";
    $("q-badge").textContent = "Sessione completata";
    $("q-body").innerHTML = `<div class="session-summary">
        <span class="eyebrow">// risultato · ${App.esc(CAT_NAME[session.mode])}${session.algo ? " · " + App.algo(session.algo).name : ""}</span>
        <div class="big">${correct}/${total}</div>
        <p class="muted">${msg}</p>
        <p><span class="xp-pop">+${score} punti XP</span>${isBest && score > 0 ? ` · <b style="color:var(--green)">nuovo record personale!</b>` : ""}</p>
      </div>`;
    $("q-feedback").innerHTML = "";
    $("q-actions").innerHTML = `<button class="btn btn-primary" id="again">Ripeti questa sessione</button>
      <button class="btn" id="to-menu">Cambia categoria</button><a class="btn btn-ghost" href="/">Vai alla dashboard</a>`;
    $("again").onclick = () => startSession(session.mode, session.algo, session.total);
    $("to-menu").onclick = showMenu;
    current = null;
    renderDots();
    renderSide();
  }

  function showMenu() {
    session = null;
    current = null;
    $("play").classList.add("hidden");
    $("menu").classList.remove("hidden");
    renderMenu();
    renderSide();
  }

  /* ---------------- Rendering domanda -------------------------------------- */
  function miniBars(view, opts = {}) {
    const max = Math.max(...view.arr, 1);
    const sel = opts.selected ?? -1;
    return `<div class="mini-bars${opts.clickable ? " clickable" : ""}" ${opts.id ? `id="${opts.id}"` : ""}>` +
      view.arr.map((v, i) => {
        const dim = view.range && (i < view.range[0] || i > view.range[1]) && !(view.sorted || [])[i];
        const cls = ["bar-col", (view.sorted || [])[i] ? "sorted" : "", view.pivot === i ? "pivot" : "", dim ? "dim" : "", sel === i ? "sel" : ""].join(" ");
        return `<div class="${cls}" data-i="${i}"><div class="bar" style="height:${Math.max(4, (v / max) * 100)}%"><span class="bar-val">${v}</span></div><div class="bar-idx">${i}</div></div>`;
      }).join("") + `</div>`;
  }

  function contextHtml(ctx) {
    if (!ctx) return "";
    let h = "";
    if (ctx.view) {
      const ptr = Object.entries(ctx.view.ptr || {}).map(([k, v]) => `${k}=${v}`).join(", ");
      const extras = [
        ctx.view.key ? `${ctx.view.key.label || "key"} = ${ctx.view.key.value}` : "",
        ctx.view.heapSize !== null && ctx.view.heapSize !== undefined ? `heap size = ${ctx.view.heapSize}` : "",
        ptr ? `puntatori: ${ptr}` : "",
        ctx.view.pivot !== null && ctx.view.pivot !== undefined ? `pivot in A[${ctx.view.pivot}]` : "",
      ].filter(Boolean).join(" · ");
      if (ctx.caption) h += `<div class="aux-label">${ctx.caption}</div>`;
      h += miniBars(ctx.view);
      if (extras) h += `<div class="aux-label mt-1"><span>${App.esc(extras)}</span></div>`;
    }
    if (ctx.last) h += `<p class="q-sub mt-1"><b>Ultimo passaggio:</b> ${App.esc(ctx.last)}</p>`;
    if (ctx.seq) h += `<div class="op-seq">${ctx.seq.map((s) => `<div>${App.esc(s)}</div>`).join("")}</div>`;
    return h;
  }

  function renderQuestion() {
    const q = current;
    $("q-badge").textContent = `${T[q.type].name}` + (q.algo && q.type !== "recognize" ? ` · ${App.algo(q.algo).name}` : "") +
      (session.total ? ` · ${session.i + 1}/${session.total}` : ` · domanda ${session.i + 1}`);
    $("q-feedback").innerHTML = "";
    $("q-actions").innerHTML = "";
    renderDots();
    const head = `<div class="q-text">${q.prompt}</div>${contextHtml(q.context)}`;

    if (q.kind === "choice") {
      $("q-body").innerHTML = head + `<div class="options">${q.options.map((o, i) =>
        `<button class="option" data-i="${i}"><span class="k">${i + 1}</span><span>${App.esc(o)}</span></button>`).join("")}</div>`;
      $("q-body").querySelectorAll(".option").forEach((b) => b.addEventListener("click", () => answerChoice(Number(b.dataset.i))));
    } else if (q.kind === "swap") {
      q.work = q.start.slice();
      q.sel = -1;
      q.swaps = 0;
      $("q-body").innerHTML = head + `<div id="swap-area"></div><p class="muted" id="swap-info" style="font-size:.85rem"></p><div id="hint-area"></div>`;
      $("q-actions").innerHTML = `<button class="btn btn-primary" id="verify">Verifica</button><button class="btn btn-ghost" id="undo-all">Annulla modifiche</button>` +
        (q.hint ? `<button class="btn btn-ghost" id="hint-btn">💡 Suggerimento</button>` : "");
      if (q.hint) $("hint-btn").onclick = () => { $("hint-area").innerHTML = `<div class="hint-box">${q.hint}</div>`; $("hint-btn").disabled = true; };
      $("verify").onclick = () => answerSwap();
      $("undo-all").onclick = () => { q.work = q.start.slice(); q.sel = -1; q.swaps = 0; drawSwap(); };
      drawSwap();
    } else if (q.kind === "order") {
      q.picked = [];
      $("q-body").innerHTML = head + `<div class="aux-label">La tua sequenza</div><div class="order-picked" id="picked"></div>
        <div class="options" id="pool"></div>`;
      $("q-actions").innerHTML = `<button class="btn btn-primary" id="verify" disabled>Verifica</button><button class="btn btn-ghost" id="clear">Ricomincia</button>`;
      $("verify").onclick = () => answerOrder();
      $("clear").onclick = () => { q.picked = []; drawOrder(); };
      drawOrder();
    }
  }

  function drawSwap() {
    const q = current;
    const view = { arr: q.work, sorted: q.sorted, range: q.range, pivot: q.pivot };
    $("swap-area").innerHTML = miniBars(view, { clickable: !answered, selected: q.sel, id: "swap-bars" });
    $("swap-info").textContent = answered ? "" : q.sel >= 0
      ? `Selezionato A[${q.sel}]=${q.work[q.sel]}: clicca un'altra barra per scambiarle (o la stessa per deselezionare).`
      : `Scambi effettuati: ${q.swaps}. Clicca una barra per selezionarla.`;
    if (answered) return;
    $("swap-bars").querySelectorAll(".bar-col").forEach((c) => c.addEventListener("click", () => {
      const i = Number(c.dataset.i);
      if (q.sel === -1) q.sel = i;
      else if (q.sel === i) q.sel = -1;
      else {
        [q.work[q.sel], q.work[i]] = [q.work[i], q.work[q.sel]];
        q.sel = -1;
        q.swaps++;
      }
      drawSwap();
    }));
  }

  function drawOrder() {
    const q = current;
    $("picked").innerHTML = q.picked.map((t, n) => `<div class="op" data-n="${n + 1}" data-t="${App.esc(t)}" title="Clicca per rimuovere">${App.esc(t)}</div>`).join("");
    $("pool").innerHTML = q.items.filter((t) => !q.picked.includes(t))
      .map((t) => `<button class="option" data-t="${App.esc(t)}"><span class="k">+</span><span class="mono" style="font-size:.86rem">${App.esc(t)}</span></button>`).join("");
    $("verify").disabled = q.picked.length !== q.items.length || answered;
    if (answered) return;
    $("pool").querySelectorAll(".option").forEach((b) => b.addEventListener("click", () => {
      q.picked.push(q.items.find((t) => App.esc(t) === b.dataset.t));
      drawOrder();
    }));
    $("picked").querySelectorAll(".op").forEach((b) => b.addEventListener("click", () => {
      q.picked = q.picked.filter((t) => App.esc(t) !== b.dataset.t);
      drawOrder();
    }));
  }

  /* ---------------- Valutazione -------------------------------------------- */
  function answerChoice(i) {
    if (answered) return;
    const ok = i === current.answer;
    $("q-body").querySelectorAll(".option").forEach((b) => {
      const k = Number(b.dataset.i);
      b.disabled = true;
      if (k === current.answer) b.classList.add("correct");
      else if (k === i) b.classList.add("wrong");
    });
    finish(ok, ok ? "" : `La risposta corretta era: <b>${App.esc(current.options[current.answer])}</b>.<br>`);
  }

  function answerSwap() {
    if (answered) return;
    const ok = current.work.join() === current.target.join();
    answered = true;
    drawSwap();
    finish(ok, ok ? "" : `Il tuo array: <code>[${current.work.join(", ")}]</code><br>`);
  }

  function answerOrder() {
    if (answered) return;
    const ok = current.picked.join("\n") === current.correct.join("\n");
    answered = true;
    $("picked").querySelectorAll(".op").forEach((el, n) => {
      el.style.borderColor = current.picked[n] === current.correct[n] ? "var(--green)" : "var(--rose)";
    });
    $("verify").disabled = true;
    finish(ok, "");
  }

  function finish(ok, prefix) {
    answered = true;
    const { gained, streak } = Progress.recordAnswer(current.type, ok);
    session.results.push(ok);
    session.score += gained;
    if (ok) session.correct++;
    $("q-feedback").innerHTML = `<div class="feedback ${ok ? "ok" : "ko"}">
      <h4>${ok ? `Corretto! <span class="xp-pop">+${gained} XP</span>${streak > 1 ? ` <span class="streak-flame">· streak ${streak}</span>` : ""}` : "Risposta errata"}</h4>
      <p>${prefix}${current.explanation}</p></div>`;
    const last = session.total > 0 && session.i === session.total - 1;
    $("q-actions").innerHTML = `<button class="btn btn-primary" id="next-q">${last ? "Vedi il risultato" : "Domanda successiva →"}</button>` +
      (current.algo ? `<a class="btn btn-ghost" href="/simulator/${current.algo}" target="_blank" rel="noopener">Apri nel simulatore</a>` : "");
    $("next-q").onclick = advance;
    $("next-q").focus({ preventScroll: true });
    renderDots();
    renderSide();
  }

  function advance() {
    session.i++;
    nextQuestion();
  }

  /* ---------------- Pannello laterale -------------------------------------- */
  function renderDots() {
    if (!session) return;
    // con sessione senza limite si mostrano solo le ultime 12 risposte
    const n = session.total || Math.min(session.results.length + 1, 12);
    const offset = session.total ? 0 : Math.max(0, session.results.length + 1 - n);
    $("q-dots").innerHTML = Array.from({ length: n }, (_, j) => {
      const k = j + offset;
      return `<i class="${k < session.results.length ? (session.results[k] ? "ok" : "ko") : k === session.i && current ? "cur" : ""}"></i>`;
    }).join("");
  }

  function renderSide() {
    const s = Progress.get();
    const info = Progress.levelInfo(s.xp);
    $("s-q").textContent = !session ? "—" : session.total
      ? `${Math.min(session.i + 1, session.total)} / ${session.total}` : `${session.i + 1} (senza limite)`;
    $("s-score").textContent = session ? session.score : 0;
    $("s-correct").textContent = session ? session.correct : 0;
    $("s-streak").textContent = s.streak + (s.streak >= 3 ? " 🔥" : "");
    $("s-level").textContent = `Livello ${info.level} · ${info.title}`;
    $("s-xp").textContent = `${info.into}/${info.need} XP`;
    $("s-bar").style.width = info.pct + "%";
  }

  /* ---------------- Input ---------------------------------------------------- */
  document.addEventListener("keydown", (e) => {
    if (!session || !current || e.target.closest("input, textarea, select")) return;
    if (!answered && current.kind === "choice" && /^[1-4]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if (i < current.options.length) answerChoice(i);
    } else if (answered && e.key === "Enter" && document.activeElement?.id !== "next-q") {
      const btn = $("next-q") || $("again");
      if (btn) btn.click();
    }
  });

  renderSide();
  // Link diretti: ?start=1 (sessione mista), ?mode=complete&algo=heap&n=10
  const params = new URLSearchParams(location.search);
  const qMode = params.get("mode");
  if (qMode && (G.TYPES.includes(qMode) || qMode === "mixed")) {
    prefs.mode = qMode;
    if (params.has("algo")) prefs.algo = App.algo(params.get("algo")) ? params.get("algo") : "";
    if (params.has("n")) prefs.len = [0, 5, 10, 20].includes(Number(params.get("n"))) ? Number(params.get("n")) : prefs.len;
  }
  renderMenu();
  if (params.get("start")) startSession("mixed", "", 10);
  else if (qMode && params.get("go") !== "0" && (G.TYPES.includes(qMode) || qMode === "mixed")) startSession(prefs.mode, prefs.algo, prefs.len);
})();
