# Security

This document is the threat model of AutoBeauty: what must be protected, who is trusted, and what a reviewer checks.
The first priority is not losing the user's history. The second is that data leaves the phone only when the user chooses.

## What it does

- **Stores** the maintenance history and the manual km in two PouchDB databases (IndexedDB), not encrypted.
- **Reads** CSV files the user picks (`src/components/ImportItem.tsx`).
- **Writes** CSV files. An export goes to the app cache and then the share sheet. On Android the template goes to public storage. On the web both are downloads.
- **Network:** a default build makes no calls of its own. Donation and privacy links open outside the app.
- **Cloud backup:** only builds with `VITE_ENABLE_CLOUD_SYNC=true` include Google login and Firestore. Data goes under `users/{uid}`.
- **Android backup:** `allowBackup` is on, so Android may include app data in the user's own Google backup. We keep this on purpose, for phone changes.
- **Processes:** none.

## Trusted

- **The phone's owner.** The app has no lock and no roles.
- **Android, iOS and the browser.** They isolate the app's storage from other apps and sites.
- **Google, for users who choose the cloud backup.** Firebase handles login and stores the copy.
- **Not trusted: CSV files,** even the user's own exports. They can be edited or damaged.
- **Not trusted: Firestore clients.** Anyone can call the project with the public Firebase identifiers.

## What must hold

1. **No deletion or overwrite without confirmation.** This covers `remove`, `deleteDatabase`, replacing the cloud copy, and a CSV import that would change the manual km.
   Use `AlertConfirmation` or an `IonAlert` that names what is lost. Never call them directly from `onClick`.
2. **A restore cannot lose local data.** Replace local data only through `restoreFromCloud`, which refuses an empty cloud and rolls back on failure.
   Never call `deleteDatabase` and then write the new data by hand.
3. **Check every bulk write.** `bulkDocs` returns failures in its result instead of throwing. Look for `'error' in result`, not just a truthy result.
4. **CSV rows follow the form's rules.** Both use `parseMaintenance` and `parseManualKm` in `src/utils/maintenanceRecord.ts`. Valid type, real date not in the future, km 1 to 999,999, cost 0 to 999,999 (0 means free or unknown), note up to 100 characters.
   If one row fails, import nothing and name the row. Never cast parsed rows with `as Maintenance[]` and save them.
   A CSV holds at most one manual km, in a row with type `KM manuale`.
5. **Firebase stays behind the flag.** Only `CloudSyncSection` loads it, with a lazy import. No static import of `src/firebase.ts` from other screens.
6. **Data is sent only after a user action.** No upload at startup, on save, or in the background.
7. **Firestore rules protect the cloud copy.** Each user can read and write only `users/{uid}` with their own `uid`. Never rely on client code for this.
8. **Crash reports are opt-in.** The SDK starts only after the user agrees. Never initialise it at startup by default.
9. **Privacy text ships first.** Before a release sends new data anywhere, update `docs/play-store/privacy-policy.md` and the Play Data safety form.
10. **No secrets in `VITE_` variables.** Vite copies the ones the code uses into the app. Signing passwords stay in `android/keystore.properties`, ignored by git, and in the secrets of the `play-store` GitHub environment.

## Not in scope

- **An unlocked or rooted phone.** Whoever holds it can read the data. We add no PIN and no database encryption.
- **Exported CSV files.** They are plain text. After the export, the user looks after them.
- **Google reading the cloud copy.** The backup is not end-to-end encrypted.
- **Public Firebase identifiers.** `android/app/google-services.json` and the Firebase web keys are not secrets. Rule 7 is the protection.

## Known gaps

The code breaks these rules today:

- Rule 1: "Carica sul cloud" replaces the cloud copy without asking, even when the phone is empty.
- Rule 4: a cloud restore does not check the records it downloads. It moves to `parseMaintenance` with the 1.5 work.
- Rule 7: the Firestore rules are not in this repository and have not been checked.

## Open decisions

- TODO: decide where the Firestore rules live. Keeping them in this repository would let a reviewer check rule 7.
- TODO: decide what a crash report may contain, before adding the SDK.
- TODO: decide how a user deletes their cloud copy and account. The app has no way to do it today.
