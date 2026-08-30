'use client';
import Link from 'next/link';import { ShieldCheck } from 'lucide-react';import { useOptionalModerationCapabilities } from '@/moderation/moderation-capabilities';
export function MobileModerationLink({active=false}:{active?:boolean}){const moderation=useOptionalModerationCapabilities();if(!moderation?.capabilities?.canAccessModeration)return null;return <Link href="/moderation" aria-current={active?'page':undefined}><ShieldCheck size={20} aria-hidden="true"/><span>Moderasyon</span></Link>;}
