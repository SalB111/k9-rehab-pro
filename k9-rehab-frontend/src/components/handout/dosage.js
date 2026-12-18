// Preserve the prescribed snapshot dose in both handouts and tracking sheets.
// Do not replace it with a library's generic exercise dose.
export function getHandoutDosage(exercise) {
  if (exercise.dosage_review_status === 'pending') return null;
  const numericSets = typeof exercise.sets === 'number' ||
    (typeof exercise.sets === 'string' && /^\d+(?:\.\d+)?$/.test(exercise.sets));
  const freeTextSets = exercise.sets && !numericSets;
  const duration = exercise.duration || (exercise.duration_seconds ? `${exercise.duration_seconds} seconds` :
    exercise.duration_minutes ? `${exercise.duration_minutes} minutes` : undefined);
  const hold = exercise.hold_time || (exercise.hold_time_seconds ? `${exercise.hold_time_seconds} seconds` : undefined);
  if (exercise.sets || exercise.reps || exercise.frequency || exercise.frequency_per_day || duration || hold) {
    return {
      repetitions: freeTextSets ? exercise.sets : exercise.reps,
      sets: numericSets ? exercise.sets : undefined,
      frequency: exercise.frequency || (exercise.frequency_per_day ? `${exercise.frequency_per_day}/day` : undefined),
      duration: freeTextSets && /min|sec/i.test(exercise.sets) ? undefined : duration,
      hold_time: hold,
    };
  }
  if (exercise.clinical_parameters?.dosage_review_status === 'pending') return null;
  return exercise.clinical_parameters?.dosage || null;
}

export function formatHandoutDosage(dosage) {
  if (!dosage) return '';
  return [dosage.repetitions, dosage.sets && `x${dosage.sets}`, dosage.frequency,
    dosage.duration, dosage.hold_time && `hold ${dosage.hold_time}`].filter(Boolean).join(' | ');
}
