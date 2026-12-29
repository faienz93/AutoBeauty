# Build di rilascio Android

## Rilascio automatico

La CI ([ci.yml](../../.github/workflows/ci.yml)) esegue formattazione, lint, build e test a ogni pull request. Con un tag di versione firma anche il bundle e lo carica nel **test interno**.

1. In `android/app/build.gradle` aumenta `versionCode` e `versionName`.
2. Aggiorna le note in `whatsnew/whatsnew-it-IT` (massimo 500 caratteri).
3. Dopo il merge, crea il tag uguale a `versionName`:

   ```bash
   git tag 1.4.2 && git push origin 1.4.2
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
npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
# -> android/app/build/outputs/bundle/release/app-release.aab
```

Prima di ogni caricamento, incrementa `versionCode` in `android/app/build.gradle`.

## Sincronizzazione cloud (dalla 1.5)

Le build normali non includono login Google e Firebase. Per attivarli, la variabile serve sia alla build sia a `cap sync`:

```bash
VITE_ENABLE_CLOUD_SYNC=true npm run build
VITE_ENABLE_CLOUD_SYNC=true npx cap sync android
```

Prima di pubblicare una build con il cloud: aggiorna privacy policy e Sicurezza dei dati, verifica le regole di Firestore e registra su Firebase le impronte SHA della chiave di caricamento e di Play App Signing.

## Variante senza link per le donazioni

Se la revisione di Play rifiuta i link a Buy Me a Coffee e PayPal:

```bash
VITE_SHOW_DONATIONS=false npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
```
