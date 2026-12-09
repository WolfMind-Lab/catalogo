# Catalogo Pro Mobile - V5

App PWA mobile-first per catalogo Amazon, catalogo supermercati, confronto prezzi, acquisti, magazzino e rivendita.

## Aggiornamento V5
- Aggiunto un campo indipendente e facoltativo per il prezzo in offerta Amazon.
- Prezzo una tantum e Iscriviti e Risparmia restano entrambi facoltativi: si possono registrare prodotti che hanno soltanto un prezzo in offerta.
- Calcolo in tempo reale del prezzo unitario per offerta, acquisto una tantum e abbonamento, includendo la spedizione.
- Aggiunto il campo facoltativo Fragranza / variante in tutte le schede prodotto: catalogo Amazon, catalogo supermercati e catalogo generale, senza vincolarlo a una categoria.
- Suggerimenti di fragranze modificabili e testo libero.
- La fragranza viene mostrata nelle schede e nel confronto prezzi.
- Migrazione dei dati preesistenti per preservare i vecchi prezzi Iscriviti e Risparmia.

## Avvio
Aprire `index.html` tramite un server statico HTTPS o localhost. Per l'installazione PWA usare un hosting HTTPS.

## Nota dati
Il confronto utilizza le rilevazioni inserite dall'utente. Non scarica automaticamente i prezzi dei supermercati.

## Verifiche
Sintassi JavaScript verificata con `node --check`. Non è stato eseguito un collaudo browser end-to-end su dispositivo iOS.


## Versione 7
- Prezzo unitario normalizzato per litro, kg o pezzo usando il contenuto totale della confezione.
- Foto prodotto opzionale nei cataloghi Amazon, supermercati e prodotti generali; immagini ridimensionate e conservate nel database locale.
- Il confronto Amazon/MD usa unità normalizzate quando quantità e unità sono inserite.


## Versione 7
- Prezzo unitario normalizzato per litro, kg o pezzo usando il contenuto totale della confezione.
- Foto prodotto opzionale nei cataloghi Amazon, supermercati e prodotti generali; immagini ridimensionate e conservate nel database locale.
- Il confronto Amazon/MD usa unità normalizzate quando quantità e unità sono inserite.


## Versione 8
- Corretto il selettore immagini: rimosso l'attributo `capture` che su iPhone poteva aprire direttamente la fotocamera e impedire la scelta dalla galleria. Ora iOS può proporre Libreria Foto, Scatta foto o File.
