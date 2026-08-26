import { AuthPanel } from '@/components/auth/auth-panel';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  return <AuthPanel mode="register" returnTo={(await searchParams).returnTo} />;
}
