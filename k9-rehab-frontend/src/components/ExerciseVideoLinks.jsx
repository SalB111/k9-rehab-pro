import React from 'react';
import { getExerciseVideos } from '../data/exerciseVideos';

export default function ExerciseVideoLinks({ exercise, videos, printable = false }) {
  const links = videos ?? getExerciseVideos(exercise);
  if (!links.length) return null;
  return (
    <div aria-label="Exercise demonstration videos" style={{ margin: '8px 0', fontSize: '0.85em' }}>
      {links.map(item => (
        <div key={item.id} style={{ marginTop: 4 }}>
          <a href={item.url} target="_blank" rel="noopener noreferrer"
            onClick={event => event.stopPropagation()}
            style={{ color: '#0F4C81', textDecoration: 'underline', overflowWrap: 'anywhere' }}>
            {item.title}{printable ? ` — youtu.be/${item.id}` : ' · Watch demonstration'}
          </a>
        </div>
      ))}
    </div>
  );
}
