// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ExerciseVideoLinks from './ExerciseVideoLinks';
import HandoutCard from './handout/HandoutCard';

afterEach(cleanup);

describe('demonstration links', () => {
  it('opens the supplied demonstration in a separate protected tab', () => {
    render(<ExerciseVideoLinks exercise={{ exercise: { code: 'SIT_STAND' } }} />);
    const link = screen.getByRole('link', { name: /Sit-to-stands/ });
    expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=FBy2E1f10WM');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('does not render a misleading link for an unmatched exercise', () => {
    const { container } = render(<ExerciseVideoLinks exercise={{ code: 'FELINE_PROM' }} />);
    expect(container.innerHTML).toBe('');
  });

  it.each([1, 2, 3, 4, 5, 6])('keeps a readable video address on handouts with %i exercises per page', perPage => {
    render(<HandoutCard exercise={{ code: 'SIT_STAND', name: 'Sit-to-stands' }}
      density={{ perPage, fontSize: 12, maxSteps: 3, trackingCol: perPage === 3 }}
      toggles={{}} index={0} />);
    expect(screen.getByRole('link').textContent).toContain('youtu.be/FBy2E1f10WM');
  });
});
