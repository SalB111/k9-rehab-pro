const { hasHipDysplasia, HIP_DYSPLASIA_HOLD } = require('./clinical-pathway-holds');
// Immutable draft snapshots. Saving never approves a clinical plan.
const { randomUUID } = require('node:crypto');

function normalizeProtocol(input, patient) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      !Array.isArray(input.weeks) || input.weeks.length < 1 || input.weeks.length > 52) {
    throw new Error('A protocol must contain between 1 and 52 weeks');
  }
  const numbers = new Set();
  for (const week of input.weeks) {
    if (!week || typeof week !== 'object' || !Number.isInteger(week.week_number) || week.week_number < 1 || week.week_number > 52 ||
        numbers.has(week.week_number) || !Array.isArray(week.exercises) || week.exercises.length > 300 ||
        week.exercises.some(ex => !ex || typeof ex !== 'object' || Array.isArray(ex) ||
          !(ex.code || ex.exercise?.code))) {
      throw new Error('Each protocol week must have a unique week number and coded exercises');
    }
    numbers.add(week.week_number);
  }
  if (Array.from({ length: input.weeks.length }, (_, i) => i + 1).some(n => !numbers.has(n))) {
    throw new Error('Protocol weeks must run consecutively from week 1');
  }
  const totalWeeks = input.weeks.length;
  const snapshot = {
    ...input,
    patient_id: patient.id,
    patient_name: patient.name,
    patient: { ...input.patient, name: patient.name },
    protocol_length_weeks: totalWeeks,
    protocol_type: input.protocol_type || input.protocolType || 'Rehabilitation Protocol',
    generated_at: input.generated_at || input.generatedAt || new Date().toISOString(),
    status: 'draft',
  };
  if (Buffer.byteLength(JSON.stringify(snapshot)) > 5000000) throw new Error('Protocol is too large');
  return snapshot;
}

function registerPatientProtocolRoutes(app, { db, requireAuth }) {
  const validId = value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;

  app.get('/api/patients/:id/protocols', requireAuth, async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid patient ID' });
    try {
      const patient = await db.getProtocolPatient(Number(req.params.id));
      if (!patient) {
        return res.status(404).json({ success: false, error: 'Patient not found' });
      }
      const rows = await db.listPatientProtocols(Number(req.params.id));
      res.json({ success: true, data: rows.map(row => {
        const snapshot = typeof row.protocol_data === 'string' ? JSON.parse(row.protocol_data) : row.protocol_data;
        const held = hasHipDysplasia(patient) || hasHipDysplasia(snapshot);
        return { ...row, ...(held ? { review_hold: HIP_DYSPLASIA_HOLD } : {}),
          protocol_data: held ? { ...snapshot, status: 'review_required', weeks: [] } : snapshot };
      }) });
    } catch (error) {
      console.error('[Patient protocols] read failed:', error.message);
      res.status(500).json({ success: false, error: 'Could not load saved protocols' });
    }
  });

  app.post('/api/patients/:id/protocols', requireAuth, async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid patient ID' });
    try {
      const patient = await db.getProtocolPatient(Number(req.params.id));
      if (!patient) return res.status(404).json({ success: false, error: 'Patient not found' });
      if (hasHipDysplasia(patient) || hasHipDysplasia(req.body?.protocol_data)) {
        return res.status(422).json({ success: false, error: HIP_DYSPLASIA_HOLD });
      }
      let snapshot;
      try { snapshot = normalizeProtocol(req.body?.protocol_data, patient); }
      catch (error) { return res.status(400).json({ success: false, error: error.message }); }
      const row = await db.savePatientProtocol({
        id: randomUUID(), patient_id: patient.id,
        protocol_data: JSON.stringify(snapshot),
        clinician_id: req.user.id, clinician_username: req.user.username,
        created_at: new Date().toISOString(),
      });
      res.status(201).json({ success: true, data: { ...row, protocol_data: snapshot } });
    } catch (error) {
      console.error('[Patient protocols] save failed:', error.message);
      res.status(500).json({ success: false, error: 'Could not save protocol. Your draft is still available on this screen.' });
    }
  });
}

module.exports = { registerPatientProtocolRoutes, normalizeProtocol };
