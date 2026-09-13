export enum UserType {
  GUEST = 'GUEST',
  REGISTERED = 'REGISTERED',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
  DELETION_PENDING = 'DELETION_PENDING',
}

export enum AccountType {
  STANDARD = 'STANDARD',
  VERIFIED = 'VERIFIED',
  OFFICIAL = 'OFFICIAL',
}

export enum DevicePlatform {
  IOS = 'IOS',
  ANDROID = 'ANDROID',
  WEB = 'WEB',
}

export enum ReportTargetType {
  USER = 'USER',
  POST = 'POST',
  COMMENT = 'COMMENT',
}

export enum ReportReason {
  SPAM = 'SPAM',
  HARASSMENT = 'HARASSMENT',
  HATE = 'HATE',
  FALSE_RELIGIOUS_INFORMATION = 'FALSE_RELIGIOUS_INFORMATION',
  SEXUAL_CONTENT = 'SEXUAL_CONTENT',
  VIOLENCE = 'VIOLENCE',
  OTHER = 'OTHER',
}

export enum ReportStatus {
  PENDING = 'PENDING',
  IN_REVIEW = 'IN_REVIEW',
  RESOLVED = 'RESOLVED',
  REJECTED = 'REJECTED',
}

export enum PostStatus {
  ACTIVE = 'ACTIVE',
  DELETED = 'DELETED',
  REMOVED = 'REMOVED',
}

export enum PostMediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
}

export enum MediaUploadStatus {
  PENDING = 'PENDING',
  READY = 'READY',
  ATTACHED = 'ATTACHED',
  ABORTED = 'ABORTED',
}

export enum QuranRevelationType {
  MECCAN = 'MECCAN',
  MEDINAN = 'MEDINAN',
}

export enum QuranTextSourceType {
  ARABIC = 'ARABIC',
  TRANSLITERATION = 'TRANSLITERATION',
}

export enum DhikrSourceType { QURAN = 'QURAN', HADITH = 'HADITH', BOOK = 'BOOK', OTHER = 'OTHER' }
export enum DhikrKind { PREDEFINED = 'PREDEFINED', CUSTOM = 'CUSTOM' }
export enum DhikrStatus { ACTIVE = 'ACTIVE', INACTIVE = 'INACTIVE', DELETED = 'DELETED' }
export enum DhikrRoutineStatus { ACTIVE = 'ACTIVE', INACTIVE = 'INACTIVE' }
