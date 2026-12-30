# Scheda Google Play – AutoBeauty (it-IT)

## Nome app (max 30 caratteri)

AutoBeauty – Manutenzioni auto

## Descrizione breve (max 80 caratteri)

Tieni traccia di tagliandi, gomme e revisione della tua auto. Gratis, offline.

## Descrizione completa

AutoBeauty ti aiuta a ricordare quando la tua auto ha bisogno di manutenzione.

Registra ogni intervento con data, chilometri, tipo e costo. L'app ti segnala quando è il momento di:

• Gomme: quando superi i 10.000 km dall'ultimo cambio
• Tagliando: dopo 15.000 km o quando sono passati 2 anni di calendario dall'ultimo
• Revisione: dopo 24 mesi dall'ultima

Funzionalità
• Storico completo degli interventi
• Aggiornamento rapido dei chilometri
• Note libere sull'auto (dalla versione 1.5)
• Importazione ed esportazione dei dati in CSV
• Backup facoltativo nel tuo Google Drive (dalla versione 1.5)

Privacy
L'app funziona senza account e salva i dati sul telefono. Se vuoi, dalla versione 1.5 puoi salvarne una copia nel tuo Google Drive. Nessuna pubblicità, nessun tracciamento.

AutoBeauty è gratuita e open source.

## Impostazioni Play Console

- Paesi di distribuzione: **solo Italia**
- Lingua della scheda: italiano (it-IT)
- Stato commerciante (DSA): **non commerciante** (account personale)

## Categoria

Auto e veicoli

## Contatti

- Email: (quella dell'account sviluppatore)
- Sito: https://github.com/faienz93/AutoBeauty

## Privacy policy

URL: https://faienz93.github.io/autobeauty/privacy-policy (da pubblicare con il testo di `privacy-policy.md`)

## Sicurezza dei dati (Data safety)

- L'app raccoglie o condivide dati utente? **No**
- Motivazione: i dati sono salvati in locale sul dispositivo (PouchDB/IndexedDB); l'app non ha backend. Le informazioni sul dispositivo (`Device.getInfo`) servono solo in locale per scegliere la cartella in cui salvare il file CSV esportato e non vengono trasmesse.
- Backup facoltativo (dalla 1.5): l'utente salva una copia nel proprio Google Drive e lo sviluppatore non riceve nulla. Secondo le [domande frequenti di Google](https://support.google.com/googleplay/android-developer/answer/10787469) un caricamento scelto dall'utente nel proprio Drive, regolato dai termini di Google, non va dichiarato come raccolta se l'app non raccoglie i dati e non vi accede. L'app rilegge il file solo sul telefono, per il ripristino: riteniamo che la regola valga anche per questo caso, che le domande frequenti non citano.
- L'app salva sul telefono l'email dell'account Google collegato, solo per mostrarla nelle Impostazioni e ritrovare l'account. Lo sviluppatore non la riceve.
- Crittografia in transito: non richiesta se non si dichiara alcuna raccolta. Il backup usa comunque HTTPS.
- Creazione di un account: **No**. Il collegamento a Google serve solo per il backup e non crea un account AutoBeauty.
- Cancellazione dei dati: disinstallando l'app o cancellando i dati dell'app. Il backup si cancella con "Elimina backup" o da Google Drive

## Classificazione dei contenuti

Questionario IARC: categoria "Utilità/Produttività"; nessuna violenza, nessun contenuto sessuale, nessun gioco d'azzardo, nessuna interazione tra utenti, nessuna condivisione della posizione, nessun acquisto digitale. Risultato atteso: PEGI 3.

## Pubblico di destinazione

18+ (l'app non è pensata per bambini).

## Annunci

L'app non contiene annunci.

## Asset grafici

| Asset                | Requisito           | File                                         |
| -------------------- | ------------------- | -------------------------------------------- |
| Icona                | 512×512 PNG         | `docs/play-store/assets/icon-512.png`        |
| Immagine in evidenza | 1024×500 PNG/JPG    | `docs/play-store/assets/feature-graphic.png` |
| Screenshot telefono  | 2–8, lato min 320px | `docs/play-store/assets/screenshot-*.png`    |
