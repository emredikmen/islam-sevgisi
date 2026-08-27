import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ReportDialog } from './report-dialog';

describe('ReportDialog', () => {
  it('submits the selected backend reason and description once', async () => { const submit = vi.fn().mockResolvedValue(undefined); render(<ReportDialog targetLabel="@target" onSubmit={submit} onClose={vi.fn()} />); fireEvent.change(screen.getByLabelText('Neden'), { target: { value: 'FALSE_RELIGIOUS_INFORMATION' } }); fireEvent.change(screen.getByLabelText(/Açıklama/), { target: { value: '  güvenli açıklama  ' } }); fireEvent.click(screen.getByRole('button', { name: 'Bildir' })); await waitFor(() => expect(submit).toHaveBeenCalledWith({ reason: 'FALSE_RELIGIOUS_INFORMATION', description: 'güvenli açıklama' })); expect(screen.getByRole('status')).toHaveTextContent('Bildirimin alındı'); });
  it('keeps the dialog actionable after a safe error', async () => { const submit = vi.fn().mockRejectedValue(new Error('Tekrar deneyin')); render(<ReportDialog targetLabel="gönderi" onSubmit={submit} onClose={vi.fn()} />); fireEvent.click(screen.getByRole('button', { name: 'Bildir' })); expect(await screen.findByRole('alert')).toHaveTextContent('Tekrar deneyin'); expect(screen.getByRole('button', { name: 'Bildir' })).toBeEnabled(); });
});
