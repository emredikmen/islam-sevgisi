import { AuthPanel } from '@/components/auth/auth-panel';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  return <AuthPanel mode="login" returnTo={(await searchParams).returnTo} />;
}
