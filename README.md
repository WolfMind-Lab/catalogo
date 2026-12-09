# Catalogo Pro — Acquisti e Rivendita

PWA mobile-first in italiano, con catalogo Amazon separato dal catalogo dei supermercati e confronto dei prezzi.

## Avvio locale

```bash
python -m http.server 8080
```

Apri `http://localhost:8080`. Per installarla su iPhone, pubblica la cartella su hosting HTTPS e usa Safari → Condividi → Aggiungi alla schermata Home.

## Catalogo Amazon

Ogni articolo registra separatamente:
- prezzo ordinario Amazon;
- prezzo per acquisto una tantum;
- prezzo con Iscriviti e Risparmia;
- spese di spedizione;
- numero di pezzi nella confezione e descrizione dell'unità (es. 12 ricariche);
- costo unitario calcolato in tempo reale per entrambe le modalità;
- link, stato di valutazione e note.

Formula: `(prezzo confezione + spedizione) / numero pezzi`. Il prezzo unitario è mostrato sia durante l'inserimento/modifica sia nel catalogo.

## Catalogo supermercati e confronto

I prodotti del supermercato sono archiviati separatamente. Per ogni rilevazione si possono registrare supermercato, prezzo, quantità della confezione, unità di misura, data, prezzo ordinario/promozionale, periodo promozionale e fonte. I prodotti Amazon possono essere associati manualmente a un prodotto del catalogo supermercati o tramite EAN. Il confronto mostra separatamente prezzo pieno e promozionale MD, oltre ai valori unitari quando è nota la quantità della confezione.

## Altre funzioni presenti

- Catalogo prodotti generale.
- Acquisti, vendite, magazzino e report di base.
- Budget flessibile.
- Persistenza locale IndexedDB.
- Esportazione e ripristino JSON.
- Cache offline tramite service worker.
- Chiusura/Annulla delle finestre senza validazione dei campi: la validazione avviene soltanto con Salva.

## Cloud

La sincronizzazione multi-dispositivo non è ancora attiva. Richiede collegamento e configurazione di un progetto Supabase e flusso autenticato. Il salvataggio attuale è locale; effettuare backup JSON regolari.
