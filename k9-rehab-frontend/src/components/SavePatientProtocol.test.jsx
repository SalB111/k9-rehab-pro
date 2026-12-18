// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import api from '../api/axios';
import SavePatientProtocol from './SavePatientProtocol';
vi.mock('../api/axios', () => ({ default: { get: vi.fn(), post: vi.fn() } }));
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({ data: { data: [{ id: 7, name: 'Test Patient', client_name: 'Test Owner' }] } });
  api.post.mockResolvedValue({ data: { success: true, data: { id: 'saved-draft' } } });
});
const protocol = { patient: { name: 'Test Patient' }, weeks: [{ week_number: 1, exercises: [{ code: 'SIT_STAND' }] }] };

describe('saving a patient protocol', () => {
  it('requires explicit patient selection and confirms server persistence', async () => {
    render(<SavePatientProtocol protocol={protocol} />);
    await screen.findByRole('option', { name: /Test Patient/ });
    const save = screen.getByRole('button', { name: 'Save draft version' });
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '7' } });
    fireEvent.click(save);
    await screen.findByText(/Saved to Test Patient/);
    expect(api.post).toHaveBeenCalledWith('/patients/7/protocols', { protocol_data: protocol });
    expect(screen.getByRole('button', { name: 'Draft saved' }).disabled).toBe(true);
  });
  it('retains the draft and allows retry after a failed save', async () => {
    api.post.mockRejectedValueOnce(new Error('offline'));
    render(<SavePatientProtocol protocol={protocol} />);
    await screen.findByRole('option', { name: /Test Patient/ });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft version' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Your draft is still available');
    expect(screen.getByRole('button', { name: 'Save draft version' }).disabled).toBe(false);
  });
  it('marks edits as unsaved instead of claiming the prior save contains them', async () => {
    const view = render(<SavePatientProtocol protocol={protocol} />);
    await screen.findByRole('option', { name: /Test Patient/ });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft version' }));
    await screen.findByText(/Saved to Test Patient/);
    view.rerender(<SavePatientProtocol protocol={{ ...protocol, notes: 'Updated' }} />);
    await waitFor(() => expect(screen.queryByText(/Saved to Test Patient/)).toBeNull());
    expect(screen.getByRole('status').textContent).toContain('Save a new version');
  });
});
