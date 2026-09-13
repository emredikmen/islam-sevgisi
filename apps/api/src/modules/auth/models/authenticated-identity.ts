export interface AuthenticatedIdentity {
  firebaseUid: string;
  email?: string;
  phoneNumber?: string;
  signInProvider: string;
  isAnonymous: boolean;
  authTime?: number;
}
