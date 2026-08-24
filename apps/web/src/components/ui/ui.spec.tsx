import { render, screen } from '@testing-library/react';
import { Bell } from 'lucide-react';
import { Button, EmptyState, ErrorState, IconButton, Input, OfficialBadge, Skeleton, Tabs, VerifiedBadge } from './index';

describe('design system primitives', () => {
  it('renders primary and disabled buttons', () => {
    render(<><Button>Devam Et</Button><Button disabled>Kapalı</Button></>);
    expect(screen.getByRole('button', { name: 'Devam Et' })).toHaveClass('button--primary');
    expect(screen.getByRole('button', { name: 'Kapalı' })).toBeDisabled();
  });

  it('requires an accessible icon button name', () => {
    render(<IconButton label="Bildirimler"><Bell /></IconButton>);
    expect(screen.getByRole('button', { name: 'Bildirimler' })).toBeVisible();
  });

  it('associates input and label', () => {
    render(<Input id="name" label="Görünen ad" />);
    expect(screen.getByLabelText('Görünen ad')).toHaveAttribute('id', 'name');
  });

  it('marks the selected tab and disabled state', () => {
    render(<Tabs selected="active" items={[{ id: 'active', label: 'Seçili' }, { id: 'later', label: 'Yakında', disabled: true }]} />);
    expect(screen.getByRole('tab', { name: 'Seçili' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Yakında' })).toBeDisabled();
  });

  it('renders identity badges and state primitives', () => {
    render(<><VerifiedBadge /><OfficialBadge /><EmptyState title="Boş" description="İçerik yok" /><ErrorState /><Skeleton /></>);
    expect(screen.getByLabelText('Doğrulanmış hesap')).toBeVisible();
    expect(screen.getByText('Resmî')).toBeVisible();
    expect(screen.getByText('Boş')).toBeVisible();
    expect(screen.getByText('Bir sorun oluştu')).toBeVisible();
    expect(screen.getByLabelText('Yükleniyor')).toBeVisible();
  });
});
