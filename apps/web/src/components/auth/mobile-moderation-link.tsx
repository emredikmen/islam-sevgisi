'use client';
import Link from 'next/link';import { ShieldCheck } from 'lucide-react';import { useOptionalModerationCapabilities } from '@/moderation/moderation-capabilities';
export function MobileModerationLink(){const moderation=useOptionalModerationCapabilities();if(!moderation?.capabilities?.canAccessModeration)return null;return <Link href="/moderation"><ShieldCheck size={20}/><span>Moderasyon</span></Link>;}
