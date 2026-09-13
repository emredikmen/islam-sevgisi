import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountDeletionCard } from './account-deletion-card';
const auth=vi.hoisted(()=>({firebaseUser:{providerData:[],isAnonymous:true},deleteAccount:vi.fn()}));
const router=vi.hoisted(()=>({replace:vi.fn(),refresh:vi.fn()}));
vi.mock('@/auth/auth-provider',()=>({useAuth:()=>auth}));
vi.mock('next/navigation',()=>({useRouter:()=>router}));
describe('AccountDeletionCard',()=>{
  it('requires explicit destructive confirmation and supports cancel',()=>{render(<AccountDeletionCard/>);fireEvent.click(screen.getByRole('button',{name:'Hesabımı Sil'}));expect(screen.getByRole('alertdialog')).toBeVisible();fireEvent.click(screen.getByRole('button',{name:'Vazgeç'}));expect(auth.deleteAccount).not.toHaveBeenCalled();});
  it('prevents duplicate submission and redirects after success',async()=>{let finish!:()=>void;auth.deleteAccount.mockImplementation(()=>new Promise<void>(resolve=>{finish=resolve;}));render(<AccountDeletionCard/>);fireEvent.click(screen.getByRole('button',{name:'Hesabımı Sil'}));const confirm=screen.getAllByRole('button',{name:'Hesabımı Sil'})[1];fireEvent.click(confirm);fireEvent.click(confirm);expect(auth.deleteAccount).toHaveBeenCalledTimes(1);finish();await waitFor(()=>expect(router.replace).toHaveBeenCalledWith('/'));});
});
