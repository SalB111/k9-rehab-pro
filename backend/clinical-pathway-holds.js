// Temporary product limitation, not a universal exercise contraindication.
// The live generator has no validated hip-dysplasia-specific pathway.
const HIP_DYSPLASIA_HOLD = 'Automatic hip dysplasia plans are temporarily unavailable pending clinical pathway review. Use an individualized clinician-prescribed plan; the generic arthritis pathway is not a substitute.';

function hasHipDysplasia(input = {}) {
  if (!input || typeof input !== "object") return false;
  const values = [input.diagnosis, input.primaryDiagnosis, input.secondaryDiagnosis,
    input.diagnosis2, input.diagnosis3, input.additionalDiagnoses, input.diagnoses,
    input.comorbidities, input.secondaryConditions, input.additionalConditions, input.condition];
  const text = values.flat(Infinity).filter(value => typeof value === 'string')
    .join(' ').toLowerCase().replace(/[_-]+/g, ' ');
  return /\bhip\s+dysplasia\b/.test(text) ||
    (/\bdysplasia\b/.test(text) && /\bhip/.test(String(input.affectedRegion || '').toLowerCase()));
}

module.exports = { hasHipDysplasia, HIP_DYSPLASIA_HOLD };
