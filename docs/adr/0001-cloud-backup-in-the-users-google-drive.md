# Cloud backup in the user's own Google Drive

The cloud backup is a file that the app saves in the user's own Google Drive, with the `drive.file` permission. It replaces the unreleased Firestore backup, which would have made the maintainer the keeper of other people's data, with deletion requests to answer and database rules to maintain. The app must also cost nothing to run, and Drive needs no server and no paid plan.

## Considered Options

- **Firestore:** already written, but the maintainer holds the data.
- **Drive's hidden app folder:** the user could not see, copy or check the file.
- **CSV file only:** no login, but the user must find the file again on a new phone. CSV export stays available.
