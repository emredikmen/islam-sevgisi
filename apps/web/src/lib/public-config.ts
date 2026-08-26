export interface PublicWebConfig {
  apiBaseUrl: string;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
  };
}

export class PublicConfigError extends Error {
  constructor(readonly missingVariables: string[]) {
    super(`Missing required public web configuration: ${missingVariables.join(', ')}`);
    this.name = 'PublicConfigError';
  }
}

export function getPublicWebConfig(): PublicWebConfig {
  const values = {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  const missing = Object.entries(values)
    .filter(([, value]) => !value?.trim())
    .map(([name]) => name);
  if (missing.length > 0) throw new PublicConfigError(missing);

  return {
    apiBaseUrl: values.NEXT_PUBLIC_API_BASE_URL!.replace(/\/$/, ''),
    firebase: {
      apiKey: values.NEXT_PUBLIC_FIREBASE_API_KEY!,
      authDomain: values.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
      projectId: values.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
      appId: values.NEXT_PUBLIC_FIREBASE_APP_ID!,
    },
  };
}
