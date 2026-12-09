# Catalogo Pro — Acquisti e Rivendita

PWA mobile-first in italiano, progettata per catalogo prodotti, rilevazioni prezzi, acquisti, magazzino, vendite, report e backup.

## Avvio

Per testarla in locale, dalla cartella del progetto avvia un server statico, ad esempio:

```bash
python -m http.server 8080
```

Apri `http://localhost:8080` nel browser. Per installarla su iPhone, pubblica la cartella su un hosting HTTPS e usa Safari → Condividi → Aggiungi alla schermata Home.

## Funzioni presenti

- Catalogo prodotti con marca, categoria, formato, EAN, costo base e prezzo di rivendita.
- Rilevazioni prezzi con supermercato, data, formato/quantità, fonte e flag promozione.
- Registrazione acquisti con carico automatico delle giacenze e avviso al superamento del budget.
- Registrazione vendite con scarico automatico, costo medio ponderato e calcolo del margine dopo costi extra.
- Rettifiche di magazzino, report sintetici e impostazioni di budget flessibile.
- Persistenza locale IndexedDB, esportazione e ripristino JSON, cache offline tramite service worker.

## Importante: cloud e sincronizzazione

La versione inclusa salva i dati localmente nel browser/dispositivo e permette backup manuali. La sincronizzazione cloud multi-dispositivo NON è attiva finché non viene collegato un progetto Supabase e implementato il relativo flusso autenticato. `supabase-schema.sql` prepara una tabella con Row Level Security per il payload personale, ma non contiene credenziali e non abilita da solo la sincronizzazione. Non inserire mai chiavi segrete nel frontend.

## Limiti di questa prima versione

- Il confronto prezzi registra e mostra le rilevazioni, ma non effettua ancora il confronto automatico normalizzato per unità tra confezioni diverse.
- Non sono ancora implementati barcode scanner, importazione automatica dei volantini, clienti, ordini, box composte, modifica/cancellazione dei movimenti e sincronizzazione cloud.
- Il report è riepilogativo e non sostituisce contabilità o adempimenti fiscali.

## Struttura

- `index.html` — struttura e navigazione
- `styles.css` — interfaccia responsive
- `app.js` — logica applicativa e IndexedDB
- `manifest.webmanifest` — installazione PWA
- `sw.js` — cache offline
- `supabase-schema.sql` — schema iniziale per il backend cloud
