# Catalogo Pro — Acquisti e Rivendita

PWA mobile-first in italiano, progettata per catalogo prodotti, rilevazioni prezzi, acquisti, magazzino, vendite, report e backup.

## Avvio

Per testarla in locale, dalla cartella del progetto avvia un server statico, ad esempio:

```bash
python -m http.server 8080
```

Apri `http://localhost:8080` nel browser. Per installarla su iPhone, pubblica la cartella su un hosting HTTPS e usa Safari → Condividi → Aggiungi alla schermata Home.

## Cataloghi distinti e confronto Amazon / supermercati

- Catalogo Amazon separato: nome, marca, formato, EAN, prezzo ordinario, prezzo in offerta, spedizione e link.
- Catalogo supermercati separato: anagrafica prodotto indipendente dalle rilevazioni prezzo.
- Più rilevazioni per prodotto e supermercato, distinguendo prezzo ordinario e promozionale, con data, fonte e validità dell'offerta.
- Associazione manuale tra prodotto Amazon e prodotto corrispondente nel catalogo supermercati.
- Confronto Amazon / MD che mostra il costo effettivo Amazon (prezzo scelto + spedizione) contro l'ultima rilevazione MD ordinaria e promozionale, con date e differenze.
- Il confronto non inventa prezzi aggiornati: usa soltanto rilevazioni inserite e datate.

## Funzioni presenti

- Catalogo prodotti con marca, categoria, formato, EAN, costo base e prezzo di rivendita.
- Rilevazioni prezzi con supermercato, data, formato/quantità, fonte e flag promozione.
- Registrazione acquisti con carico automatico delle giacenze e avviso al superamento del budget.
- Registrazione vendite con scarico automatico, costo medio ponderato e calcolo del margine dopo costi extra.
- Rettifiche di magazzino, report sintetici e impostazioni di budget flessibile.
- Persistenza locale IndexedDB, esportazione e ripristino JSON, cache offline tramite service worker.

## Importante: cloud e sincronizzazione

La versione inclusa salva i dati localmente nel browser/dispositivo e permette backup manuali. La sincronizzazione cloud multi-dispositivo NON è attiva finché non viene collegato un progetto Supabase e implementato il relativo flusso autenticato. `supabase-schema.sql` prepara una tabella con Row Level Security per il payload personale, ma non contiene credenziali e non abilita da solo la sincronizzazione. Non inserire mai chiavi segrete nel frontend.

## Correzione modali

I pulsanti X e Annulla sono `type="button"` e chiudono la finestra senza inviare il modulo; il form usa `novalidate` e la validazione dei campi avviene soltanto quando si preme Salva. In questo modo un campo obbligatorio vuoto, come il nome prodotto, non impedisce più di annullare o chiudere.

## Limiti di questa versione


- Il confronto Amazon / MD usa prezzi registrati manualmente e confronta i valori assoluti. La normalizzazione automatica per unità di misura tra formati diversi resta da completare.
- Non sono ancora implementati barcode scanner, importazione automatica dei volantini, clienti, ordini, box composte, modifica/cancellazione dei movimenti e sincronizzazione cloud.
- Il report è riepilogativo e non sostituisce contabilità o adempimenti fiscali.

## Struttura

- `index.html` — struttura e navigazione
- `styles.css` — interfaccia responsive
- `app.js` — logica applicativa e IndexedDB
- `manifest.webmanifest` — installazione PWA
- `sw.js` — cache offline
- `supabase-schema.sql` — schema iniziale per il backend cloud
