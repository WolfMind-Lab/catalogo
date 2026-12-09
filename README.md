# Catalogo Pro Mobile — revisione V10

Applicazione web mobile-first (PWA) per gestire:
- catalogo prodotti generale e fotografie;
- catalogo offerte Amazon, con prezzo promozionale, acquisto una tantum e Iscriviti e Risparmia;
- catalogo indipendente dei prodotti dei supermercati e storico delle rilevazioni;
- confronto Amazon / MD per pezzo, litro o chilogrammo, quando unità e contenuto sono compatibili;
- acquisti, vendite, giacenze, rettifiche, budget e report;
- backup e ripristino JSON.

## Avvio
Aprire `index.html` tramite un server statico HTTPS o localhost. Per l'installazione PWA usare un hosting HTTPS. Su iPhone, per l'icona nella schermata Home è incluso anche `apple-touch-icon`.

## Dati e privacy
I dati sono conservati localmente nel browser tramite IndexedDB. Il cloud non è collegato: il file SQL presente è soltanto uno schema di riferimento e non configura da solo un backend. Esportare regolarmente un backup JSON, soprattutto prima di cambiare browser o dispositivo. Prima di aggiornare alla V10, esportare un backup dalla V9. Per mantenere i dati già presenti, installare la V10 sullo stesso indirizzo HTTPS e nello stesso browser/PWA: il nome del database IndexedDB e dello store restano invariati.

## Confronti e unità
Il prezzo unitario viene normalizzato per pezzo, litro o chilogrammo. Il totale MD visualizzato nel confronto è il costo equivalente alla quantità della confezione Amazon, non il prezzo dell'intero litro/chilogrammo del supermercato. Se le unità non coincidono, la rilevazione non entra nel confronto automatico. I prezzi dei negozi sono inseriti manualmente e non sono aggiornati automaticamente.

## Fotografie
Le immagini vengono ridimensionate e compresse prima del salvataggio. La scelta file non forza l'apertura della fotocamera: su iOS il menu disponibile dipende dalla versione di iOS e dal browser.

## Verifiche svolte
- Integrità ZIP.
- Selezione foto distinta tra libreria Foto/File e fotocamera, con rimozione della foto esistente.
- Protezione da doppi tocchi sul pulsante Salva.
- Schede catalogo con nome, marca, categoria, formato e variante disposti su righe separate.
- Calcolo in tempo reale del prezzo normalizzato nei moduli di registrazione prezzi generali e supermercati.
- Visualizzazione separata del costo per singolo pezzo e del costo per litro/chilogrammo quando il contenuto totale è stato inserito.
- Compatibilità dei dati: mantenuti nome database, store IndexedDB e campi esistenti; schema dati portato a versione 7 senza cancellazioni.
- Sintassi JavaScript con Node.js.
- Coerenza di manifest, asset PWA e riferimenti locali.
- Controlli statici sui flussi di salvataggio, confronto, importazione ed esportazione.
- Verifica aritmetica dei prezzi unitari e del costo equivalente per confezione.

Non è stato possibile eseguire un collaudo end-to-end su un iPhone fisico in questa sessione. Prima di usare il gestionale per contabilità reale, verificare i flussi con piccoli dati di prova e mantenere un backup.
