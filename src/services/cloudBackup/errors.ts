/** The operation stopped. The message is Italian text for the user. */
export class CloudBackupError extends Error {}

/** One or more records break the shared rules. The message names them, one per line. */
export class InvalidRecordsError extends CloudBackupError {}

/** The user closed the Google window: not a failure, so nothing is shown. */
export class CancelledError extends Error {}
