# Sorting Lab

Piattaforma didattica interattiva per imparare, simulare e ripassare sei algoritmi di ordinamento:
Selection, Insertion, Bubble, Merge, Quick (pivot A[(l+r)/2] e partizione a due indici i, j) e Heap Sort (max_heapify + extract_node).

## Funzionalità

| Pagina | Cosa offre |
|---|---|
| **Dashboard** (`/`) | Schede dei sei algoritmi, livello/XP, statistiche, precisione per sfida, algoritmi studiati |
| **Simulatore** (`/simulator/<algo>`) | Barre animate da eventi reali (confronti, scambi, scritture), passo avanti/indietro, timeline, velocità, input manuale, pseudocodice evidenziato, buffer T e albero delle chiamate (Merge), pivot e zone di partizione (Quick), albero dell'heap con verifica della proprietà (Heap) |
| **Training** (`/training`) | Scegli la categoria (mista o una delle 5 sfide), l'algoritmo e il numero di domande (5/10/20/senza limite). Sfide: prossimo passaggio, completa l'ordinamento (passate di Selection/Bubble/Insertion, `merge`, `partition`, `build_max_heap`, `extract_node`, con suggerimento), riconosci l'algoritmo, complessità, ordina i passaggi. XP, streak, livelli, sessioni. Link diretti: `/training?mode=complete&algo=heap&n=10` |
| **Code Lab** (`/code/<algo>`) | Codice C99 completo e compilabile, syntax highlighting, note sulle istruzioni chiave, copia e download |
| **Teoria** (`/theory/<algo>`) | Passi, pseudocodice, casi migliore/medio/peggiore, spazio, stabilità, in-place, differenze |
| **Confronto** (`/comparison`) | Tabella delle complessità, benchmark (confronti, scritture, tempo) su n = 10…2000, gara visiva |

I progressi sono salvati in `localStorage` (chiave `sortinglab.progress.v1`): nessun account, nessun database.

## Architettura

```
sorting-lab/
├── app.py                 # Flask: route e template; entrypoint rilevato da Vercel
├── algorithms_data.py     # contenuti didattici: unica fonte di verità (template + JSON per il JS)
├── vercel.json            # esclude asset e test dal bundle della funzione Python
├── requirements.txt
├── .python-version        # Python 3.12
├── c_sources/*.c          # i sei programmi C (mostrati nel Code Lab, scaricabili)
├── templates/             # base, index, simulator, training, code, theory, comparison, 404
├── public/static/css/style.css   # asset statici: su Vercel serviti dalla CDN su /static/...
├── public/static/js/
│   ├── engine.js          # algoritmi -> sequenza di eventi + istantanee (browser e Node)
│   ├── simulator.js       # disegno e riproduzione delle istantanee
│   ├── training-gen.js    # generatori delle sfide (puri, testabili in Node)
│   ├── training.js        # interfaccia del Training Mode
│   ├── progress.js        # utilità comuni + XP/livelli/statistiche in localStorage
│   ├── dashboard.js, codelab.js, comparison.js
└── tests/                 # test del motore, dei generatori e dei codici C
```

**Simulazione basata su eventi.** `SortEngine.run(algo, array)` esegue una trascrizione fedele del codice C
ed emette un evento per ogni operazione (`compare`, `swap`, `shift`, `insert`, `toAux`, `copyBack`, più eventi
informativi come `pivot`, `split`, `heapify`). Dopo ogni evento salva un'istantanea completa dello stato:
andare avanti e indietro significa solo cambiare indice. Gli eventi riportano anche la riga di pseudocodice.

## Avvio in locale

```bash
pip install -r requirements.txt
python app.py              # http://localhost:5000
```

## Test

```bash
node tests/test_engine.js     # output corretto, replay degli eventi, contatori, proprietà heap/pivot/merge
node tests/test_training.js   # 15.000 domande generate: opzioni valide e uniche, soluzioni coerenti
python tests/check_c.py       # compila i .c con -Werror e confronta l'output con sorted()
```

## Deploy su Vercel

1. Importa il repository su Vercel (Add New → Project). Il framework viene rilevato come **Flask**
   grazie a `app.py` (variabile `app`) e a Flask in `requirements.txt`: lascia vuoti Build/Output Command.
2. Gli asset in `public/static/` sono serviti dalla CDN di Vercel agli stessi URL `/static/...`
   usati in locale (Vercel sconsiglia di servirli con `static_folder` di Flask).
3. Tutte le pagine sono gestite dalla funzione Flask; `templates/` e `c_sources/` vengono inclusi nel bundle.
4. L'app non scrive su disco e non mantiene stato sul server: è compatibile con l'ambiente serverless.
