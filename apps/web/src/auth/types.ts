export type ApplicationUserType = 'GUEST' | 'REGISTERED';
export type ApplicationUserStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETION_PENDING' | 'DELETED';

export interface ApplicationProfile {
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  accountType: 'STANDARD' | 'VERIFIED' | 'OFFICIAL';
  isPrivate: boolean;
}

export interface ApplicationUser {
  userType: ApplicationUserType;
  status: ApplicationUserStatus;
  email: string | null;
  phoneNumber: string | null;
  profile: ApplicationProfile | null;
  onboardingRequired: boolean;
}

export interface ProfileInput { username: string; displayName: string; bio?: string | null }
