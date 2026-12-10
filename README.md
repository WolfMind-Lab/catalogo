# Catalogo Pro Mobile — revisione V11.5

Applicazione web mobile-first (PWA) per gestire:
- catalogo prodotti generale e fotografie;
- catalogo offerte Amazon, con prezzo promozionale, acquisto una tantum e Iscriviti e Risparmia;
- catalogo indipendente dei prodotti dei supermercati e storico delle rilevazioni, con Acqua & Sapone incluso; collegamento facoltativo al catalogo prodotti principale tramite selezione o EAN;
- confronto Amazon / tutti i supermercati registrati per pezzo, litro o chilogrammo, con conversione tra ml e l, quando unità e contenuto sono compatibili; include il prezzo ordinario Amazon come riferimento, il costo normalizzato e il risparmio in euro e percentuale;
- acquisti, vendite, giacenze, rettifiche, budget e report;
- eliminazione dei prodotti dai cataloghi, con conferma e gestione dei dati collegati;
- backup e ripristino JSON.

## Avvio
Aprire `index.html` tramite un server statico HTTPS o localhost. Per l'installazione PWA usare un hosting HTTPS. Su iPhone, per l'icona nella schermata Home è incluso anche `apple-touch-icon`.

## Dati e privacy
I dati sono conservati localmente nel browser tramite IndexedDB. Il cloud non è collegato: il file SQL presente è soltanto uno schema di riferimento e non configura da solo un backend. Esportare regolarmente un backup JSON, soprattutto prima di cambiare browser o dispositivo.

## Confronti e unità
Il prezzo unitario viene normalizzato per pezzo, litro o chilogrammo, con conversione tra ml e l. Il totale MD visualizzato nel confronto è il costo equivalente alla quantità della confezione Amazon, non il prezzo dell'intero litro/chilogrammo del supermercato. Le unità di volume (ml/l) vengono convertite per rendere confrontabili le quantità equivalenti; le unità di massa (g/kg) sono normalizzate in €/kg. Le rilevazioni di dimensioni incompatibili (ad esempio ml contro g) non entrano nel confronto automatico. I prezzi dei negozi sono inseriti manualmente e non sono aggiornati automaticamente.

## Fotografie
Le immagini vengono ridimensionate e compresse prima del salvataggio. La scelta file non forza l'apertura della fotocamera: su iOS il menu disponibile dipende dalla versione di iOS e dal browser.

## Verifiche svolte
- Integrità ZIP.
- Selezione foto distinta tra libreria Foto/File e fotocamera, con rimozione della foto esistente.
- Protezione da doppi tocchi sul pulsante Salva.
- Schede catalogo con nome, marca, categoria, formato e variante disposti su righe separate.
- Compatibilità dei dati: mantenuti nome database, store IndexedDB e campi esistenti; schema dati portato a versione 8 senza cancellazioni.
- Sintassi JavaScript con Node.js.
- Test del flusso di creazione di una scheda nel catalogo principale dal modulo supermercati e verifica del collegamento tramite ID.
- Migrazione automatica dell'elenco negozi per aggiungere Acqua & Sapone anche agli archivi già esistenti.
- Confronto Amazon con tutti i negozi registrati, non soltanto MD.
- Catalogo supermercati con riga dedicata per ogni negozio e accesso diretto alla registrazione del relativo prezzo.
- Rilevazioni prezzo indipendenti per negozio e tipologia (ordinario/promozionale), mantenendo lo storico.
- Importazione backup con normalizzazione dell’elenco negozi e inclusione di Acqua & Sapone.
- Eliminazione con conferma nei cataloghi prodotti, Amazon e supermercati; pulizia delle rilevazioni e dei riferimenti collegati.
- Coerenza di manifest, asset PWA e riferimenti locali.
- Controlli statici sui flussi di salvataggio, confronto, importazione ed esportazione.
- Verifica aritmetica dei prezzi unitari e del costo equivalente per confezione.
- Arrotondamento monetario corretto ai centesimi (es. 17,49 € / 6 = 2,92 € visualizzati).
- Prezzo ordinario Amazon mostrato nel catalogo e incluso nel confronto come riferimento, senza concorrere alla selezione del prezzo di acquisto più conveniente.
- Calcolo del risparmio in euro e percentuale rispetto al prezzo ordinario per offerta, una tantum e abbonamento.
- Anteprima di compilazione aggiornata per includere prezzo ordinario e relativo costo unitario.

Non è stato possibile eseguire un collaudo end-to-end su un iPhone fisico in questa sessione; i controlli effettuati sono statici e aritmetici. Prima di usare il gestionale per contabilità reale, verificare i flussi con piccoli dati di prova e mantenere un backup.
