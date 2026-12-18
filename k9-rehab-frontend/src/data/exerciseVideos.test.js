import { describe, expect, it } from 'vitest';
import { EXERCISE_VIDEOS, getExerciseVideos } from './exerciseVideos';

describe('clinical demonstration matching', () => {
  it('retains all fifteen distinct source links including unmatched elevated standing', () => {
    expect(EXERCISE_VIDEOS).toHaveLength(15);
    expect(new Set(EXERCISE_VIDEOS.map(v => v.id)).size).toBe(15);
    for (const item of EXERCISE_VIDEOS) {
      expect(item.url).toBe(`https://www.youtube.com/watch?v=${item.id}`);
      expect(item.id).toMatch(/^[\w-]{11}$/);
    }
    expect(EXERCISE_VIDEOS.find(v => v.title === 'Elevated standing').codes).toEqual([]);
  });

  it('supports library, nested protocol, and session code shapes', () => {
    for (const input of ['SIT_STAND', { code: 'SIT_STAND' }, { exercise: { code: 'SIT_STAND' } }]) {
      expect(getExerciseVideos(input).map(v => v.id)).toEqual(['FBy2E1f10WM']);
    }
    expect(getExerciseVideos({ code: 'THREE_LEG_STAND' })).toHaveLength(2);
  });

  it('avoids assigning canine or generic videos to distinct clinical variants', () => {
    for (const code of ['FELINE_SIT_STAND', 'UWTM_BACKWARD', 'BACKWARD_HILL', 'SIT_STAND_WALL', 'STAND_TALL']) {
      expect(getExerciseVideos({ code })).toEqual([]);
    }
    expect(getExerciseVideos({ name: 'Sit-to-stand' })).toEqual([]);
    expect(getExerciseVideos(null)).toEqual([]);
  });
});
