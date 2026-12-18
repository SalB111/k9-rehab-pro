const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hasHipDysplasia } = require('./clinical-pathway-holds');
const { getProtocolType, validateIntake, selectExercisesForWeek, getExcludedCodes } = require('./protocol-generator');
const { ALL_EXERCISES } = require('./all-exercises');

test('hip dysplasia cannot enter generic OA routing or bypass review through another primary diagnosis', () => {
  for (const input of [
    { diagnosis: 'Hip Dysplasia' }, { diagnosis: 'HIP_DYSPLASIA' }, { diagnosis: 'hip-dysplasia' },
    { diagnosis: 'TPLO', secondaryDiagnosis: 'Hip Dysplasia' },
    { diagnosis: 'TPLO', diagnoses: ['TPLO', 'Hip Dysplasia'] },
    { diagnosis: 'TPLO', comorbidities: ['Hip Dysplasia'] },
  ]) {
    assert.equal(hasHipDysplasia(input), true);
    assert.match(validateIntake({ ...input, patientName: 'Test', clientFirstName: 'Owner' }).errors.join(' '), /temporarily unavailable/);
    for (const duration of [1, 2, 8, 16, 52]) {
      assert.throws(() => selectExercisesForWeek(1, duration, ALL_EXERCISES, { ...input, reviewed: true, clinicianPhase: 1 }),
        error => error.code === 'CLINICAL_PATHWAY_REVIEW_REQUIRED');
    }
  }
  assert.equal(getProtocolType('Hip Dysplasia', 'Bilateral Hips', 'Conservative'), 'hip_review_required');
  assert.equal(hasHipDysplasia({ diagnosis: 'Osteoarthritis' }), false);
});

test('actual UI weight-bearing labels enforce the same restrictions as their clinical codes', () => {
  for (const [label, code] of [['Non-weight bearing', 'NWB'], ['Toe-touching', 'TTWB'], ['Partial', 'PWB']]) {
    assert.deepEqual([...getExcludedCodes({ weightBearingStatus: label })].sort(), [...getExcludedCodes({ weightBearingStatus: code })].sort());
    assert.ok(getExcludedCodes({ weightBearingStatus: label }).has('ROCKER_BOARD'));
  }
});

test('missing equipment availability never enables modalities, including earlier-phase fallback', () => {
  const modalities = new Set(['LASER_IV', 'TENS_THERAPY', 'NMES_QUAD', 'US_PULSED', 'US_CONTINUOUS', 'PEMF_THERAPY', 'SHOCKWAVE', 'COLD_THERAPY', 'HEAT_THERAPY']);
  for (const [week, duration] of [[1, 16], [1, 2], [2, 2]]) {
    const selected = selectExercisesForWeek(week, duration, ALL_EXERCISES, { diagnosis: 'Osteoarthritis', treatmentApproach: 'Conservative' });
    assert.equal(selected.some(ex => modalities.has(ex.code)), false);
  }
  const withEquipment = selectExercisesForWeek(1, 16, ALL_EXERCISES, { diagnosis: 'Osteoarthritis', modalityLaser: true });
  assert.ok(withEquipment.some(ex => ex.code === 'LASER_IV'));
  // Only a modality survives the exclusion filter: fallback must still require equipment.
  const noEquipmentFallback = selectExercisesForWeek(2, 2, ALL_EXERCISES.filter(ex => ex.code === 'LASER_IV'), { diagnosis: 'Osteoarthritis' });
  assert.equal(noEquipmentFallback.length, 0);
});
