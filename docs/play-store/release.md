# Build di rilascio Android

Prerequisiti: `android/keystore.properties` (escluso da git) che punta alla chiave di caricamento. Una copia della chiave e delle password è in Bitwarden.

```properties
storeFile=/percorso/assoluto/autobeauty-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

## AAB firmato

```bash
npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
# -> android/app/build/outputs/bundle/release/app-release.aab
```

Prima di ogni caricamento, incrementa `versionCode` in `android/app/build.gradle`.

## Variante senza link per le donazioni

Se la revisione di Play rifiuta i link a Buy Me a Coffee e PayPal:

```bash
VITE_SHOW_DONATIONS=false npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
```
