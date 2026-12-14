/* Sorting Lab - interfaccia del Training Mode (sessioni, risposte, feedback). */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const G = window.TrainingGen;
  const T = Progress.TYPES;

  let session = null; // { types[], i, score, correct, results[] }
  let current = null; // domanda corrente
  let answered = false;

  /* ---------------- Sessioni ------------------------------------------------ */
  function startSession(mode) {
    const types = mode === "mixed"
      ? G.shuffle([...G.TYPES, ...G.TYPES])
      : Array(5).fill(mode);
    session = { mode, types, i: 0, score: 0, correct: 0, results: [] };
    $("menu").classList.add("hidden");
    $("play").classList.remove("hidden");
    nextQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function nextQuestion() {
    if (session.i >= session.types.length) return endSession();
    current = G.generate(session.types[session.i]);
    answered = false;
    renderQuestion();
    renderSide();
  }

  function endSession() {
    const { score, correct, types } = session;
    const isBest = Progress.recordSession(score, correct, types.length);
    const pct = Math.round((correct / types.length) * 100);
    const msg = pct === 100 ? "Perfetto! Nessun errore." : pct >= 70 ? "Ottimo lavoro, continua così." : pct >= 40 ? "Buon inizio: rivedi le spiegazioni e riprova." : "Ripassa la teoria e usa il simulatore, poi riprova.";
    $("q-badge").textContent = "Sessione completata";
    $("q-body").innerHTML = `<div class="session-summary">
        <span class="eyebrow">// risultato</span>
        <div class="big">${correct}/${types.length}</div>
        <p class="muted">${msg}</p>
        <p><span class="xp-pop">+${score} punti XP</span>${isBest ? ` · <b style="color:var(--green)">nuovo record personale!</b>` : ""}</p>
      </div>`;
    $("q-feedback").innerHTML = "";
    $("q-actions").innerHTML = `<button class="btn btn-primary" id="again">Nuova sessione</button>
      <button class="btn" id="to-menu">Scegli un'altra sfida</button><a class="btn btn-ghost" href="/">Vai alla dashboard</a>`;
    $("again").onclick = () => startSession(session.mode);
    $("to-menu").onclick = showMenu;
    renderDots();
    renderSide();
  }

  function showMenu() {
    session = null;
    $("play").classList.add("hidden");
    $("menu").classList.remove("hidden");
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
        ctx.view.key ? `key = ${ctx.view.key.value}` : "",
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
    $("q-badge").textContent = `${T[q.type].name}` + (q.algo && q.type !== "recognize" ? ` · ${App.algo(q.algo).name}` : "");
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
      $("q-body").innerHTML = head + `<div id="swap-area"></div><p class="muted" id="swap-info" style="font-size:.85rem"></p>`;
      $("q-actions").innerHTML = `<button class="btn btn-primary" id="verify">Verifica</button><button class="btn btn-ghost" id="undo-all">Annulla modifiche</button>`;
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
    const view = { arr: q.work, sorted: q.sorted };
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
    const last = session.i === session.types.length - 1;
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
    $("q-dots").innerHTML = session.types.map((_, k) =>
      `<i class="${k < session.results.length ? (session.results[k] ? "ok" : "ko") : k === session.i ? "cur" : ""}"></i>`).join("");
  }

  function renderSide() {
    const s = Progress.get();
    const info = Progress.levelInfo(s.xp);
    $("s-q").textContent = session ? `${Math.min(session.i + 1, session.types.length)} / ${session.types.length}` : "—";
    $("s-score").textContent = session ? session.score : 0;
    $("s-correct").textContent = session ? session.correct : 0;
    $("s-streak").textContent = s.streak + (s.streak >= 3 ? " 🔥" : "");
    $("s-level").textContent = `Livello ${info.level} · ${info.title}`;
    $("s-xp").textContent = `${info.into}/${info.need} XP`;
    $("s-bar").style.width = info.pct + "%";
  }

  /* ---------------- Input ---------------------------------------------------- */
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => startSession(b.dataset.mode)));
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
  const params = new URLSearchParams(location.search);
  if (params.get("start")) startSession("mixed");
  else if (params.get("mode") && G.TYPES.includes(params.get("mode"))) startSession(params.get("mode"));
})();
