/* ==========================================================================
   Sorting Lab - Code Lab e Teoria: schede, syntax highlighting C, copia.
   Il tokenizzatore C e' volutamente piccolo: riconosce commenti, stringhe,
   direttive del preprocessore, numeri, parole chiave, tipi e chiamate.
   ========================================================================== */
(function () {
  "use strict";

  const KEYWORDS = new Set("if else for while do return break continue switch case default goto sizeof static const extern volatile register typedef struct union enum inline restrict".split(" "));
  const TYPES = new Set("int char void long short float double unsigned signed size_t bool FILE".split(" "));
  const RULES = [
    ["com", /\/\*[\s\S]*?\*\/|\/\/[^\n]*/y],
    ["pp", /#[^\n]*/y],
    ["str", /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y],
    ["num", /\b\d+(?:\.\d+)?[uUlLfF]*\b/y],
    ["id", /[A-Za-z_]\w*/y],
    ["op", /[{}()[\];,.+\-*/%=<>!&|^~?:]/y],
    ["ws", /\s+/y],
  ];

  function tokenize(src) {
    const out = [];
    let pos = 0;
    while (pos < src.length) {
      let matched = false;
      for (const [cls, re] of RULES) {
        re.lastIndex = pos;
        const m = re.exec(src);
        if (!m) continue;
        let c = cls;
        if (cls === "id") {
          const rest = src.slice(pos + m[0].length).match(/^\s*\(/);
          c = KEYWORDS.has(m[0]) ? "kw" : TYPES.has(m[0]) ? "ty" : rest ? "fn" : "";
        }
        out.push([c === "ws" ? "" : c, m[0]]);
        pos += m[0].length;
        matched = true;
        break;
      }
      if (!matched) { out.push(["", src[pos]]); pos++; }
    }
    return out;
  }

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* Restituisce un array di righe HTML: i token multiriga vengono spezzati. */
  function highlight(src) {
    const lines = [""];
    for (const [cls, text] of tokenize(src)) {
      text.split("\n").forEach((part, k) => {
        if (k > 0) lines.push("");
        if (part) lines[lines.length - 1] += cls ? `<span class="tok-${cls}">${esc(part)}</span>` : esc(part);
      });
    }
    if (lines[lines.length - 1] === "") lines.pop();
    return lines;
  }

  /* Evidenziazione di tutti i blocchi di codice C */
  document.querySelectorAll("pre.code").forEach((pre) => {
    const src = pre.textContent;
    pre.dataset.raw = src;
    pre.innerHTML = highlight(src).map((l, i) => `<span class="line" data-ln="${i + 1}"><span class="gutter">${i + 1}</span>${l}</span>`).join("");
  });

  /* Copia negli appunti (con fallback per contesti non sicuri) */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pre = document.querySelector(`pre.code[data-src="${btn.dataset.copy}"]`);
      const text = pre.dataset.raw;
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      const old = btn.textContent;
      btn.textContent = "✓ Copiato";
      setTimeout(() => { btn.textContent = old; }, 1600);
    });
  });

  /* Note: clic -> evidenzia e scorre alla riga corrispondente */
  document.querySelectorAll(".note[data-find]").forEach((note) => {
    const activate = () => {
      const panel = note.closest(".tab-panel");
      const pre = panel.querySelector("pre.code");
      const lines = pre.dataset.raw.split("\n");
      const ln = lines.findIndex((l) => l.includes(note.dataset.find));
      panel.querySelectorAll(".note").forEach((n) => n.classList.toggle("active", n === note));
      pre.querySelectorAll(".line").forEach((l) => l.classList.toggle("hl", Number(l.dataset.ln) === ln + 1));
      const target = pre.querySelector(`.line[data-ln="${ln + 1}"]`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    note.addEventListener("click", activate);
    note.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } });
  });

  /* Schede: cambio senza ricaricare, URL aggiornato (link condivisibili) */
  const kind = document.querySelector("pre.code") ? "code" : "theory";
  function activateTab(id, push) {
    document.querySelectorAll(".tab[data-tab]").forEach((t) => {
      const on = t.dataset.tab === id;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== id));
    if (push) history.pushState({ id }, "", `/${kind}/${id}`);
    Progress.markStudied(id, kind);
  }
  document.querySelectorAll(".tab[data-tab]").forEach((t) => t.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // apertura in nuova scheda
    e.preventDefault();
    activateTab(t.dataset.tab, true);
  }));
  window.addEventListener("popstate", () => {
    const id = location.pathname.split("/")[2];
    if (id) activateTab(id, false);
  });
  const first = document.querySelector(".tab.active[data-tab]");
  if (first) Progress.markStudied(first.dataset.tab, kind);
})();
