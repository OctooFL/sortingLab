"""Sorting Lab - applicazione Flask.

Il server e' stateless: rende i template Jinja2 e serve i sorgenti C.
Tutta la logica interattiva (simulazioni, training, progressi) gira nel
browser, quindi l'app e' compatibile con le funzioni serverless di Vercel.

Deploy su Vercel: il preset Flask usa questo file come entrypoint (variabile
`app`). CSS, JS e immagini stanno in public/static/: su Vercel li serve la CDN
all'indirizzo /static/..., in locale li serve Flask allo stesso indirizzo.
"""
from pathlib import Path

from flask import Flask, Response, abort, redirect, render_template, url_for

from algorithms_data import ALGORITHMS, ALGO_BY_ID

BASE_DIR = Path(__file__).resolve().parent
C_DIR = BASE_DIR / "c_sources"

app = Flask(
    __name__,
    template_folder=str(BASE_DIR / "templates"),
    static_folder=str(BASE_DIR / "public" / "static"),
    static_url_path="/static",
)

# I sorgenti C vengono letti una sola volta all'avvio (sola lettura,
# nessuna scrittura su disco: adatto all'ambiente serverless).
C_SOURCES = {a["id"]: (C_DIR / a["file"]).read_text(encoding="utf-8") for a in ALGORITHMS}

NAV = [
    ("index", "Dashboard"),
    ("simulator", "Simulatore"),
    ("training", "Training"),
    ("code", "Code Lab"),
    ("theory", "Teoria"),
    ("comparison", "Confronto"),
]


def _algo_or_404(algo_id):
    algo = ALGO_BY_ID.get(algo_id)
    if algo is None:
        abort(404)
    return algo


@app.context_processor
def inject_globals():
    # Dati condivisi da tutti i template (navbar + JSON per il JavaScript).
    return {"algorithms": ALGORITHMS, "nav": NAV}


@app.route("/")
def index():
    return render_template("index.html", page="index")


@app.route("/simulator")
def simulator_default():
    return redirect(url_for("simulator", algo_id=ALGORITHMS[0]["id"]))


@app.route("/simulator/<algo_id>")
def simulator(algo_id):
    algo = _algo_or_404(algo_id)
    return render_template("simulator.html", page="simulator", algo=algo)


@app.route("/training")
def training():
    return render_template("training.html", page="training")


@app.route("/code")
@app.route("/code/<algo_id>")
def code(algo_id=None):
    algo = _algo_or_404(algo_id) if algo_id else ALGORITHMS[0]
    return render_template("code.html", page="code", active=algo, sources=C_SOURCES)


@app.route("/download/<algo_id>.c")
def download_c(algo_id):
    algo = _algo_or_404(algo_id)
    return Response(
        C_SOURCES[algo_id],
        mimetype="text/x-csrc",
        headers={"Content-Disposition": f'attachment; filename="{algo["file"]}"'},
    )


@app.route("/theory")
@app.route("/theory/<algo_id>")
def theory(algo_id=None):
    algo = _algo_or_404(algo_id) if algo_id else ALGORITHMS[0]
    return render_template("theory.html", page="theory", active=algo)


@app.route("/comparison")
def comparison():
    return render_template("comparison.html", page="comparison")


@app.route("/api/algorithms")
def api_algorithms():
    return {"algorithms": ALGORITHMS}


@app.errorhandler(404)
def not_found(_err):
    return render_template("404.html", page=None), 404


if __name__ == "__main__":
    app.run(debug=True, port=5000)
