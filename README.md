# Catalogo Pro 11.7

Gestionale web mobile-first / PWA per catalogo prodotti, prezzi Amazon e supermercati, confronto dei costi unitari, acquisti, vendite, giacenze, report e backup.

## Avvio

1. Estrai l'intero archivio ZIP.
2. Pubblica la cartella `catalogo-pro` su un hosting statico HTTPS oppure avvia un server locale.
3. Apri `index.html` dal browser.
4. Su iPhone/iPad, apri l'indirizzo HTTPS in Safari e usa **Condividi → Aggiungi alla schermata Home**.

L'apertura diretta tramite `file://` non è il metodo consigliato: per IndexedDB e installazione PWA usa HTTPS o localhost.

## Dati e backup

- I dati operativi sono conservati nel browser tramite IndexedDB, sul singolo dispositivo e profilo browser.
- Non è configurata una sincronizzazione cloud. `supabase-schema.sql` è uno schema opzionale di riferimento e non attiva da solo Supabase.
- Esporta regolarmente un backup JSON da **Altro → Backup e ripristino**.
- È incluso il file `backup/catalogo-pro-backup-2026-12-10.json`, copiato dal backup fornito per questa revisione. Non viene importato automaticamente: per caricarlo usa **Altro → Backup e ripristino → Ripristina backup**. L'importazione sostituisce i dati presenti nel browser dopo una richiesta di conferma. Prima di procedere, esporta un backup aggiornato dei dati correnti.
- Il backup comprende anche le immagini incorporate in formato data URI.

## Funzioni presenti

- Catalogo prodotti principale con foto, marca, categoria, formato, EAN, variante, costo base e prezzo di rivendita.
- Catalogo Amazon con prezzo ordinario, offerta, acquisto una tantum, Iscriviti e Risparmia, coupon, spedizione e costo normalizzato.
- Catalogo supermercati indipendente con associazione facoltativa al catalogo principale.
- Collegamento dei prodotti Amazon e supermercato al catalogo principale anche senza EAN, con suggerimenti basati su nome, marca, variante, categoria e formato e conferma manuale.
- L’EAN è facoltativo: non viene richiesto per creare, modificare o collegare un prodotto.
- Storico prezzi per negozio, con prezzo ordinario/promozionale, data, fonte, quantità e unità.
- Confronto tra Amazon e negozi registrati con conversioni compatibili per pezzi, volume e massa.
- Acquisti, vendite, movimenti di magazzino, rettifiche, budget e report.
- Backup JSON completo e ripristino manuale.

I prezzi dei negozi sono inseriti manualmente: l'app non li aggiorna automaticamente. Il confronto è attendibile solo quando confezione, quantità e unità sono comparabili.

## Versione 11.7 — collegamento prodotti senza EAN

- Aggiornata la versione dello schema dati a 9 per salvare in modo persistente i nuovi collegamenti senza EAN.
- Aggiunta una funzione di suggerimento delle corrispondenze tra prodotti basata su nome, marca, fragranza/variante, categoria e formato.
- Aggiunto il collegamento esplicito dei prodotti Amazon alle schede del catalogo principale senza richiedere un codice EAN.
- Il catalogo supermercati mostra suggerimenti di collegamento al catalogo principale; è possibile anche creare una nuova scheda principale senza EAN.
- Il confronto prezzi risolve i prodotti supermercato tramite la scheda principale collegata, oltre che tramite il collegamento diretto già esistente.
- Le associazioni non vengono assegnate automaticamente sulla sola base di una somiglianza: l’utente conferma la corrispondenza. Le differenze di variante/formato riducono il punteggio e devono essere verificate.
- Conservati i collegamenti precedenti e la compatibilità con i backup esistenti.

## Versione 11.6 — note tecniche

- Migliorata la gestione di apertura e migrazione dell'archivio IndexedDB.
- In caso di errore di lettura dell'archivio, i salvataggi vengono sospesi per evitare di sovrascrivere accidentalmente dati non caricati.
- Normalizzazione dei dati e persistenza delle migrazioni.
- Ripristino backup con controlli sulle sezioni, sui record e sugli identificativi duplicati; limite dimensionale di 50 MB e rollback dello stato in memoria se il salvataggio fallisce.
- Controllo dei codici EAN duplicati durante la creazione/modifica del catalogo principale.
- Controllo duplicati delle categorie senza distinzione tra maiuscole/minuscole.
- Rilascio degli URL temporanei usati per l'anteprima delle fotografie.
- Gestione più robusta di campi testuali e date mancanti nella ricerca e negli ordinamenti.
- Aggiornamento della cache PWA alla versione 11.6.

## Compatibilità

Richiede un browser moderno con supporto a JavaScript, IndexedDB, dialog HTML e API standard per le immagini. Per l'installazione PWA e il service worker è richiesto HTTPS (localhost per sviluppo).

## Test automatico disponibile

Con Node.js installato, dalla cartella `catalogo-pro` esegui:

```bash
node --check app.js
node --check sw.js
node tests/matching.test.cjs
```

Il test automatico incluso controlla la logica di suggerimento delle corrispondenze senza EAN. Non sostituisce un collaudo end-to-end su browser e dispositivo fisico.
