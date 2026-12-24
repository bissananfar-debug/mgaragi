// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const rows = [
  { id: '3', thread_id: 't1', name: 'Ali', contact: '0600000000', body: 'Question 2', from_admin: false, read_by_admin: false, created_at: '2026-12-23T10:05:00Z' },
  { id: '2', thread_id: 't1', name: '', contact: '', body: 'Réponse', from_admin: true, read_by_admin: true, created_at: '2026-12-23T10:02:00Z' },
  { id: '1', thread_id: 't1', name: 'Ali', contact: '0600000000', body: 'Question 1', from_admin: false, read_by_admin: true, created_at: '2026-12-23T10:00:00Z' },
];
const rpc = vi.fn(async () => ({ error: null }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: rows, error: null }) }) }), update: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }) }),
  rpc: (...args: unknown[]) => (rpc as (...a: unknown[]) => unknown)(...args),
} }));

import { AdminSupport } from '@/components/AdminSupport';
afterEach(cleanup);

describe('admin support inbox', () => {
  it('lists conversations, opens one and replies', async () => {
    render(<QueryClientProvider client={new QueryClient()}><AdminSupport ar={false} /></QueryClientProvider>);
    await waitFor(() => expect(screen.getByText(/Question 2/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Ali/ }));
    await waitFor(() => expect(screen.getByText('Question 1')).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Votre réponse'), { target: { value: 'Bonjour' } });
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('support_reply', { _thread: 't1', _body: 'Bonjour' }));
  });
});
