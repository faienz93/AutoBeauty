# Build di rilascio Android

## Rilascio automatico

La CI ([ci.yml](../../.github/workflows/ci.yml)) esegue formattazione, lint, build e test a ogni pull request. Con un tag di versione firma anche il bundle e lo carica nel **test interno**.

1. In `android/app/build.gradle` aumenta `versionCode` e `versionName`.
2. Aggiorna le note in `whatsnew/whatsnew-it-IT` (massimo 500 caratteri).
3. Dopo il merge, crea il tag uguale a `versionName`:

   ```bash
   git tag 1.5 && git push origin 1.5
   ```

Il passaggio dal test interno al test chiuso si fa a mano nella Play Console, dopo la prova sul telefono.

### Configurazione, una volta sola

In GitHub, **Settings → Environments**, crea `play-store`, limita i tag consentiti a `*.*` e aggiungi questi secret:

| Secret                      | Valore                                               |
| --------------------------- | ---------------------------------------------------- |
| `ANDROID_KEYSTORE_BASE64`   | risultato di `base64 -w0 ~/keystores/autobeauty.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | `storePassword`                                      |
| `ANDROID_KEY_PASSWORD`      | `keyPassword`                                        |
| `PLAY_SERVICE_ACCOUNT_JSON` | chiave JSON di un account di servizio Google Cloud   |

Per l'account di servizio: in Google Cloud attiva la **Google Play Android Developer API** e crea l'account con una chiave JSON. Poi, nella Play Console, invita la sua email in **Utenti e autorizzazioni**, solo per AutoBeauty e solo con il permesso di rilasciare nei canali di test.

Se il caricamento risponde che un'app in bozza accetta solo release in bozza, aggiungi `status: draft` al passo di caricamento e pubblica la release dalla Console.

## Rilascio a mano

Prerequisiti: `android/keystore.properties` (escluso da git) che punta alla chiave di caricamento. Play accetta solo `autobeauty.jks`: `autobeauty-upload.jks` viene rifiutata. Una copia della chiave e delle password è in Bitwarden.

```properties
storeFile=/percorso/assoluto/autobeauty.jks
storePassword=...
keyAlias=autobeauty
keyPassword=...
```

### AAB firmato

```bash
VITE_ENABLE_CLOUD_SYNC=true npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
# -> android/app/build/outputs/bundle/release/app-release.aab
```

Prima di ogni caricamento, incrementa `versionCode` in `android/app/build.gradle`.

## Backup su Google Drive (dalla 1.5)

La build di rilascio della CI attiva il backup su cloud. Le altre build non lo mostrano. Per attivarlo a mano:

```bash
VITE_ENABLE_CLOUD_SYNC=true npm run build
npx cap sync android
```

Prima di pubblicare la prima build con il cloud:

1. Pubblica `privacy-policy.md` sul sito. Aggiorna la scheda e Sicurezza dei dati nella Play Console con i testi di `listing.md`.
2. In Google Cloud, crea un client OAuth Android per `auto.beauty.app` con l'impronta SHA-1 di Play App Signing (Play Console, **Integrità dell'app**), e uno con quella della chiave di caricamento. Senza il primo, l'accesso a Google non funziona nell'app installata da Play.
3. Nella schermata di consenso lascia solo il permesso `drive.file`.

## Variante senza link per le donazioni

Se la revisione di Play rifiuta i link a Buy Me a Coffee e PayPal:

```bash
VITE_ENABLE_CLOUD_SYNC=true VITE_SHOW_DONATIONS=false npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
```
