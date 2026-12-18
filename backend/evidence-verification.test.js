const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ALL_EXERCISES } = require('./all-exercises');
const { CORE_REFERENCES } = require('./evidence-references');

test('unappraised citation labels cannot produce clinically verified exercise grades', () => {
  for (const exercise of ALL_EXERCISES) {
    assert.equal(exercise.evidence_base.grade, null, exercise.code);
    assert.equal(exercise.evidence_tier, 'Verification Pending', exercise.code);
  }
});

test('corrected abstract records retain specific article links without unsupported grade A labels', () => {
  for (const [key, pmid] of Object.entries({ SIT_STAND_STUDY: '22924718', CAVALETTI_STUDY: '22188303',
    PROPRIOCEPTION_CCL: '15027976', UWT_STUDY: '21117991', STRENGTHENING_TPLO: '16506922' })) {
    assert.equal(CORE_REFERENCES[key].url, `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`);
    assert.equal(CORE_REFERENCES[key].evidence_grade, undefined);
    assert.equal(CORE_REFERENCES[key].verification_status, 'abstract_checked_applicability_unresolved');
  }
});
