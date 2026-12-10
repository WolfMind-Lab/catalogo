# Revisione tecnica — Catalogo Pro 11.7

## Ambito esaminato

Archivio ZIP analizzato: `Catalogo-Pro-v11.6.zip` (12 voci: HTML, JavaScript, CSS, manifest, service worker, SQL, README, backup e icone). È stato esaminato anche il backup JSON `catalogo-pro-backup-2026-12-10 2.json`, usato come fixture per i controlli di integrità e per provare il ripristino.

## Interventi effettuati

1. **IndexedDB e protezione dei dati**
   - L'apertura del database ora verifica la presenza dell'object store prima di crearlo.
   - La normalizzazione dello stato è stata centralizzata e rende coerenti gli array, le impostazioni, i negozi e i collegamenti tra cataloghi.
   - Le migrazioni vengono salvate nell'archivio.
   - Se il caricamento dell'archivio fallisce, `storageReady` resta disattivato e `persist()` impedisce scritture che potrebbero sovrascrivere dati non letti.
   - La schermata Gestione mostra lo stato dell'archivio.

2. **Importazione backup**
   - Verifica del JSON e delle sezioni principali.
   - Rifiuto di record non oggetto e identificativi duplicati nelle sezioni con ID.
   - Limite di importazione pari a 50 MB.
   - Normalizzazione dei collegamenti e dei negozi.
   - Se la scrittura non riesce, lo stato in memoria viene ripristinato a quello precedente.

3. **Catalogo e anagrafiche**
   - Impedita la registrazione di un nuovo prodotto principale con un EAN già presente su un altro prodotto.
   - Le categorie duplicate vengono intercettate anche se cambia l'uso di maiuscole/minuscole o degli spazi.

4. **Immagini e robustezza**
   - Gli URL temporanei creati per l'anteprima delle foto vengono revocati alla chiusura del modulo o dopo il salvataggio.
   - Ricerca e ordinamenti gestiscono in modo più difensivo campi testuali o date mancanti.

5. **PWA**
   - Aggiornata la versione applicativa e il nome della cache del service worker a 11.6, così da richiedere il rinnovo degli asset al successivo aggiornamento.

## Problema funzionale individuato e corretto: collegamento senza EAN

Nella versione 11.6 il campo EAN era già tecnicamente facoltativo, ma il flusso di associazione tra Amazon, catalogo supermercati e catalogo principale si basava in pratica sul collegamento manuale tra Amazon e un prodotto supermercato oppure sulla corrispondenza EAN. Questo rendeva poco intuitivo collegare prodotti quando il codice a barre non era disponibile.

Nella versione 11.7:
- l'EAN è esplicitamente indicato come facoltativo nei moduli del catalogo principale, Amazon e supermercati;
- lo schema dati viene aggiornato alla versione 9 e la migrazione salva la nuova struttura senza cancellare i record precedenti;
- Amazon può essere collegato direttamente a una scheda del catalogo principale;
- il catalogo supermercati propone possibili schede corrispondenti usando nome, marca, variante/fragranza, categoria e formato;
- è possibile creare una scheda principale dal prodotto supermercato anche senza EAN;
- il confronto prezzi cerca il prodotto supermercato associato alla stessa scheda principale, anche senza EAN;
- il sistema propone corrispondenze ma richiede la conferma dell'utente: non collega automaticamente prodotti solo simili.

Il punteggio di corrispondenza è un aiuto alla selezione, non una prova di equivalenza. Fragranza, variante e formato vanno sempre controllati. Per confrontare correttamente una confezione Amazon da 6 flaconi da 50 ml con un singolo flacone del supermercato, registra il contenuto Amazon come 300 ml e il prezzo del singolo flacone del negozio come 50 ml: il confronto normalizzato usa €/100 ml.

## Backup fornito: integrità rilevata

Il backup è stato letto e validato senza modificarne i dati originali. Contiene:

| Sezione | Record |
|---|---:|
| Prodotti principali | 1 |
| Prodotti Amazon | 10 |
| Prodotti supermercati | 11 |
| Rilevazioni prezzi supermercati | 19 |
| Prezzi catalogo principale | 0 |
| Acquisti | 0 |
| Vendite | 1 |
| Movimenti | 2 |
| Negozi | 9 |
| Categorie | 8 |

- 22 immagini incorporate verificate: tutte decodificabili.
- Nessun identificativo duplicato nelle sezioni con ID.
- Nessun riferimento orfano tra prodotti supermercati e catalogo principale.
- Nessun riferimento Amazon orfano verso il catalogo supermercati.
- Nessuna rilevazione prezzo collegata a un prodotto supermercato inesistente.
- Negozi e categorie originali conservati, incluso Tigotà e Acqua & Sapone.

Il backup è incluso in `backup/` nello ZIP. Non viene importato automaticamente, per non sostituire senza consenso un eventuale archivio già presente sul dispositivo.

## Test eseguiti in questa revisione 11.7

### Superati

- `node --check app.js`.
- `node --check sw.js`.
- Verifica dell'integrità dell'archivio ZIP sorgente (`unzip -t`).
- Parsing dell'HTML con parser standard.
- Controllo del bilanciamento delle parentesi graffe CSS.
- Test Node.js della logica di corrispondenza senza EAN: il prodotto corretto (stessa denominazione, marca e fragranza, confezione differente) viene classificato sopra un prodotto con variante diversa.
- Verifica statica del salvataggio del collegamento `linkedProductId` in Amazon e della risoluzione dei prezzi supermercato tramite la scheda principale.
- Validazione JSON del backup incluso e controllo dei riferimenti tra prodotti principali, prodotti Amazon, prodotti supermercato e rilevazioni prezzo.
- Conteggi backup verificati: 1 prodotto principale, 10 prodotti Amazon, 11 prodotti supermercato, 19 rilevazioni prezzo, 1 vendita e 2 movimenti.

### Non eseguiti / non certificabili in questo ambiente

- Test end-to-end interattivo dell'interfaccia in un browser reale: non completato in questa sessione.
- Persistenza IndexedDB su hosting HTTPS reale e riapertura da iPhone fisico.
- Installazione e aggiornamento PWA su iOS.
- Test fotocamera iOS e permessi galleria.
- Test di carico con cataloghi molto grandi e limiti di quota del browser.
- Sincronizzazione Supabase: non è implementata/configurata nel progetto.

Non vengono dichiarati superati test UI o test su dispositivi fisici che non sono stati effettivamente completati in questa sessione.

## Limiti funzionali da conoscere

- I dati restano locali al browser/dispositivo; per trasferirli usare il backup JSON.
- I prezzi dei supermercati sono manuali, non recuperati automaticamente da siti o volantini.
- Lo schema SQL non costituisce un backend operativo.
- Il confronto prezzi richiede unità e quantità compatibili.
- La gestione delle immagini dipende dalle API e dai permessi del browser/dispositivo.

## File aggiornati

- `app.js`
- `index.html`
- `sw.js`
- `README.md`

Aggiunti/conservati:
- `REVISIONE_TECNICA.md`
- `backup/catalogo-pro-backup-2026-12-10.json` (conservato senza modifiche)
