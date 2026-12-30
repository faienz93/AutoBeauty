# Security

This document is the threat model of AutoBeauty: what must be protected, who is trusted, and what a reviewer checks.
The first priority is not losing the user's history, Notes and Due dates. The second is that data leaves the phone only when the user chooses.

## What it does

- **Stores** the maintenance history, the manual km, the Notes and the Due dates in four PouchDB databases (IndexedDB), not encrypted.
  The names of the last two are fixed in `src/services/database/NotesDbService.ts` and `DueDatesDbService.ts`: another value hides the saved data.
- **Reads** CSV files the user picks (`src/components/ImportItem.tsx`).
- **Writes** CSV files. An export goes to the app cache and then the share sheet. On Android the template goes to public storage. On the web both are downloads.
- **Network:** a default build makes no calls of its own. Donation and privacy links open outside the app.
- **Cloud backup:** only builds with `VITE_ENABLE_CLOUD_SYNC=true` show it. It saves one file, `AutoBeauty backup.json`, in the user's own Google Drive.
  The file holds the Maintenances, the manual km, the Notes and the Due dates. A Note is free text, so it can hold anything the user wrote.
  Android gets the access token from `DriveAuthPlugin.java`. The browser gets it from Google's sign-in library.
- **Remembers** the connected Google account's email and the date of the last backup, in `localStorage`. "Scollega account" removes both.
- **Android backup:** `allowBackup` is on, so Android may include app data in the user's own Google backup. We keep this on purpose, for phone changes.
- **Processes:** none.

## Trusted

- **The phone's owner.** The app has no lock and no roles.
- **Android, iOS and the browser.** They isolate the app's storage from other apps and sites.
- **Google, for users who choose the cloud backup.** Google handles the login and Drive stores the copy. The maintainer never receives it.
- **Not trusted: CSV files,** even the user's own exports. They can be edited or damaged.
- **Not trusted: the backup file.** The user can open and edit it in Drive.

## What must hold

1. **No deletion or overwrite without confirmation.** This covers `remove`, `deleteDatabase`, and replacing or deleting the cloud backup.
   Use `AlertConfirmation` or an `IonAlert` that names what is lost. Never call them directly from `onClick`.
2. **A restore cannot lose local data.** Replace local data only through `restoreFromCloud`, which refuses an empty backup and on failure rolls back every database it had started to replace.
   A backup in format 1 has no Notes, and one in format 1 or 2 has no Due dates: the ones on the phone stay. An empty section replaces them, after a confirmation that counts them.
   Never call `deleteDatabase` and then write the new data by hand.
3. **Check every bulk write.** `bulkDocs` returns failures in its result instead of throwing. Look for `'error' in result`, not just a truthy result.
4. **CSV rows and backup records follow the form's rules.** All use `parseMaintenance` and `parseManualKm` in `src/utils/maintenanceRecord.ts`. Valid type, real date not in the future, km 1 to 999,999, cost 0 to 999,999 (0 means free or unknown), Comment (the `note` field) up to 100 characters.
   Notes use `parseNote` in `src/utils/noteRecord.ts`, in the form and in a backup: 1 to 2,000 characters, not only spaces. Show them as text, never as HTML.
   Due dates use `parseDueDate` in `src/utils/dueDateRecord.ts`, in the form and in a backup: a known type, at most once, and a real day, past or future.
   If one row or record fails, change nothing and name it. Never cast parsed data with `as Maintenance[]` and save it.
   A CSV holds at most one manual km, in a row with type `KM manuale`. An import saves it only when its date is more recent than the phone's.
   A backup also refuses duplicate identifiers and a newer format version.
5. **The cloud backup stays behind the flag.** Only `CloudSyncSection` loads it, with a lazy import.
   Android always contains `DriveAuthPlugin`, but nothing calls it in a default build.
6. **Google is contacted only after a tap on a backup button.** Nothing at startup, on save, or in the background. Google's sign-in library loads after the tap too.
7. **The app asks only for `drive.file`.** It reaches the files it created, never the rest of the user's Drive. The access token stays in memory: never store or log it.
8. **Crash reports are opt-in.** The SDK starts only after the user agrees. Never initialise it at startup by default.
9. **Privacy text ships first.** Before a release sends new data anywhere, update `docs/play-store/privacy-policy.md` and the Play Data safety form.
10. **No secrets in `VITE_` variables.** Vite copies the ones the code uses into the app. Signing passwords stay in `android/keystore.properties`, ignored by git, and in the secrets of the `play-store` GitHub environment.

## Not in scope

- **An unlocked or rooted phone.** Whoever holds it can read the data. We add no PIN and no database encryption.
- **The permission after "Scollega account".** The app forgets the account but does not revoke the permission: after a revocation it may no longer find its own backup.
  The user can revoke it from their Google account.
- **Exported CSV files.** They are plain text. After the export, the user looks after them.
- **Google reading the cloud copy.** The backup is not end-to-end encrypted.
- **The Google client ID.** It is public. Google accepts it only from the registered web addresses.

## Open decisions

- TODO: decide what a crash report may contain, before adding the SDK.
