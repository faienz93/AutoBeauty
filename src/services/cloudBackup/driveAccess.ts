export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export interface TokenRequest {
  /** Show Google's account list, even when an account was used before. */
  chooseAccount: boolean;
  /** Email of the account connected before, when it is known. */
  account?: string;
  /** A token that Drive no longer accepts, so it must not be returned again. */
  rejectedToken?: string;
}

/** Lets the user give access to the Drive files this app creates. Throws CancelledError or CloudBackupError. */
export interface DriveAccess {
  getAccessToken(request: TokenRequest): Promise<string>;
}
