// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import PrintableHandout from './PrintableHandout';
afterEach(cleanup);

it('uses the same selected exercises and snapshot dosage for exercise cards and weekly tracking', () => {
  const exercises = [
    { code: 'SIT_STAND', name: 'Sit-to-stands', sets: 'Clinician-selected amount', frequency: 'Clinician-selected frequency',
      clinical_parameters: { dosage: { repetitions: 'Unreviewed library dose' } } },
    { code: 'ROCKER_BOARD', name: 'Rocker board', sets: 'Unselected dose' },
  ];
  const { container } = render(<PrintableHandout exercises={exercises} onClose={() => {}} />);
  fireEvent.click(screen.getByRole('checkbox', { name: /Rocker board/ }));
  const printable = container.querySelector('.handout-print-area');
  const tracking = container.querySelector('.handout-tracking-sheet');
  expect(within(printable).queryByText('Rocker board')).toBeNull();
  expect(within(tracking).queryByText('Rocker board')).toBeNull();
  expect(tracking.textContent).toContain('Sit-to-stands');
  expect(tracking.textContent).toContain('Clinician-selected amount');
  expect(tracking.textContent).toContain('Clinician-selected frequency');
  expect(printable.textContent).not.toContain('Unreviewed library dose');
});

it('does not substitute library dosing when patient dosing is explicitly pending', () => {
  const { container } = render(<PrintableHandout exercises={[{
    code: 'SIT_STAND', name: 'Sit-to-stands', dosage_review_status: 'pending',
    clinical_parameters: { dosage: { repetitions: 'Unreviewed library dose' } },
  }]} onClose={() => {}} />);
  expect(container.querySelector('.handout-print-area').textContent).not.toContain('Unreviewed library dose');
  expect(container.querySelector('.handout-tracking-sheet').textContent).toContain('dose pending');
});
