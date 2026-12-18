import { expect, it } from 'vitest';
import { formatHandoutDosage, getHandoutDosage } from './dosage';

it('preserves explicit repetitions, numeric sets, frequency, duration and hold times', () => {
  expect(formatHandoutDosage(getHandoutDosage({ sets: 3, reps: 10, frequency: '2x daily' })))
    .toBe('10 | x3 | 2x daily');
  expect(formatHandoutDosage(getHandoutDosage({ duration_seconds: 30, frequency_per_day: 2, hold_time_seconds: 5 })))
    .toBe('2/day | 30 seconds | hold 5 seconds');
});

it('preserves free-text prescriptions without duplicating parsed dose fields', () => {
  expect(formatHandoutDosage(getHandoutDosage({ sets: '5-10 reps x 2-3 sets', reps: '5-10', frequency: '2x/day' })))
    .toBe('5-10 reps x 2-3 sets | 2x/day');
  expect(formatHandoutDosage(getHandoutDosage({ sets: '5 minutes', duration_minutes: 5 }))).toBe('5 minutes');
});

it('does not substitute an inferred library dose for an unresolved patient prescription', () => {
  expect(getHandoutDosage({ dosage_review_status: 'pending', sets: 3, reps: 10 })).toBeNull();
  expect(getHandoutDosage({ clinical_parameters: { dosage_review_status: 'pending', dosage: { sets: 3 } } })).toBeNull();
});
