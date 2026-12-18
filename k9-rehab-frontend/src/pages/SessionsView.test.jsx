// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import api from '../api/axios';
import SessionsView from './SessionsView';
vi.mock('../api/axios', () => ({ default: { get: vi.fn() } }));
vi.mock('../i18n/useTr', () => ({ useTr: () => text => text }));
vi.mock('../components/Toast', () => ({ useToast: () => vi.fn() }));
vi.mock('../components/handout/PrintableHandout', () => ({ default: ({ exercises }) => <div role="dialog">Handout: {exercises.map(ex => ex.name).join(', ')}</div> }));
afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());
const record = { id: 'snapshot', created_at: '2000-01-01T00:00:00Z', protocol_data: {
  protocol_type: 'Test rehabilitation plan', protocol_length_weeks: 2,
  weeks: [
    { week_number: 1, exercises: [{ code: 'SIT_STAND', name: 'Sit-to-stands' }] },
    { week_number: 2, exercises: [{ code: 'BACKING_UP', name: 'Backing up' }] },
  ],
} };

it('opens a saved draft, defaults to week one regardless of age, and exposes videos and handout', async () => {
  api.get.mockImplementation(url => Promise.resolve({ data: { data: url === '/patients' ? [{ id: 1, name: 'Test Patient' }] : [record] } }));
  render(<SessionsView />);
  await screen.findByRole('option', { name: /Test Patient/ });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
  await screen.findByText('Latest saved draft — review required');
  expect(await screen.findByRole('link', { name: /Sit-to-stands/ })).toBeTruthy();
  expect(screen.getByLabelText('View planned week').value).toBe('1');
  fireEvent.click(screen.getByRole('button', { name: 'Open exercise handout' }));
  expect(screen.getByRole('dialog').textContent).toContain('Sit-to-stands');
});

it('discards a late response from the previously selected patient', async () => {
  let resolveOld;
  api.get.mockImplementation(url => {
    if (url === '/patients') return Promise.resolve({ data: { data: [{ id: 1, name: 'First' }, { id: 2, name: 'Second' }] } });
    if (url.includes('/1/')) return new Promise(resolve => { resolveOld = resolve; });
    return Promise.resolve({ data: { data: [] } });
  });
  render(<SessionsView />);
  await screen.findByRole('option', { name: /First/ });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });
  await screen.findByText(/No saved plans for this patient/);
  resolveOld({ data: { data: [record] } });
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(screen.queryByText('Latest saved draft — review required')).toBeNull();
});


it('withholds videos and handout controls when the stored draft is held for clinical review', async () => {
  api.get.mockImplementation(url => Promise.resolve({ data: { data: url === '/patients' ? [{ id: 1, name: 'Test Patient' }] : [{ ...record, review_hold: 'Clinical pathway review required' }] } }));
  render(<SessionsView />);
  await screen.findByRole('option', { name: /Test Patient/ });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
  expect((await screen.findByRole('alert')).textContent).toContain('Saved draft held for clinical review');
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Open exercise handout' })).toBeNull();
});
