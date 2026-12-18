// Demonstrations supplied in the clinician's rehabilitation reference plans.
// Explicit code matches only: related exercises can require different techniques.
// These links are reference material, not evidence grades or patient prescriptions.
const video = (id, title, codes) => ({ id, title, codes, url: `https://www.youtube.com/watch?v=${id}` });

export const EXERCISE_VIDEOS = [
  video('gfiy9dYh7FM', 'Front limb passive range of motion', ['AF_PASSIVE_ROM']),
  video('JhXvOu3lBvI', 'Hind limb passive range of motion', ['PROM_STIFLE', 'PROM_HIP', 'AF_PASSIVE_ROM']),
  video('QhJYulUFyAA', 'Massage to shoulders, neck, and back', ['MASSAGE_THERA']),
  video('N3cfO-n8NdM', 'Three-legged stance — front limb', ['THREE_LEG_STAND']),
  video('vLYc0Nx-KwM', 'Three-legged stance — hind limb', ['THREE_LEG_STAND']),
  video('K99gm_E1eSM', 'Rebounding / weight shifting', ['WEIGHT_SHIFT']),
  video('hhoqLhjG3jE', 'Cookie stretches', ['AF_COOKIE_STRETCHES']),
  video('FBy2E1f10WM', 'Sit-to-stands', ['SIT_STAND', 'AF_SIT_TO_STAND']),
  video('RlXzjGly85Y', 'Lying-to-standing transitions', ['DOWN_STAND', 'AF_STAND_DOWN_STAND']),
  video('41d6JmM10ls', 'Elevated standing', []),
  video('Plx4ZYkqA5A', 'Side stepping', ['SIDE_STEP']),
  video('caW_dnTobJ0', 'Backwards walking', ['BACKING_UP', 'AF_WALK_BACKWARD']),
  video('0egWoWyXmms', 'Balance on a disc', ['NEURO_BALANCE']),
  video('rBbmLb4T-ys', 'Rocker board / balance board', ['ROCKER_BOARD', 'AF_ROCKERBOARD']),
  video('TRDnqYOtlKM', 'Cavalettis', ['CAVALETTI_RAILS']),
];

export function getExerciseVideos(exercise) {
  const code = typeof exercise === 'string' ? exercise : exercise?.code || exercise?.exercise?.code;
  if (!code) return [];
  return EXERCISE_VIDEOS.filter(item => item.codes.includes(code));
}
