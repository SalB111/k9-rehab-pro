const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');

const directory = fs.mkdtempSync(path.join(__dirname, '.protocol-test-'));
process.env.DB_PATH = path.join(directory, 'test.db');
process.env.JWT_SECRET = 'test-only-secret-for-protocol-routes-123456789';
const db = require('./db-provider');
const requireAuth = require('./middleware/requireAuth');
const { registerPatientProtocolRoutes } = require('./patient-protocol-routes');
let server, origin, token;
const draft = {
  patient_name: 'Untrusted name', totalWeeks: 2, protocolType: 'Hip rehabilitation',
  generatedAt: '2026-12-17T12:00:00Z',
  weeks: [1, 2].map(week_number => ({ week_number, exercises: [{ code: 'SIT_STAND', name: 'Sit-to-stands', sets: '5 repetitions' }] })),
};

before(async () => {
  await db.initialize(); await db.createTables();
  await db.run("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", ['test-clinician', 'not-a-real-password', 'clinician']);
  await db.run("INSERT INTO patients (name, breed, age, weight, condition) VALUES (?, ?, ?, ?, ?)", ['Test Patient A', 'Mixed', 3, 20, 'Osteoarthritis']);
  await db.run("INSERT INTO patients (name, breed, age, weight, condition) VALUES (?, ?, ?, ?, ?)", ['Test Patient B', 'Mixed', 3, 20, 'Osteoarthritis']);
  await db.run("INSERT INTO patients (name, breed, age, weight, condition) VALUES (?, ?, ?, ?, ?)", ['Hip Test Patient', 'Mixed', 3, 20, 'Hip dysplasia']);
  token = jwt.sign({ id: 1 }, process.env.JWT_SECRET);
  const app = express(); app.use(express.json());
  registerPatientProtocolRoutes(app, { db, requireAuth });
  server = await new Promise(resolve => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  origin = `http://127.0.0.1:${server.address().port}/api/patients`;
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  fs.rmSync(directory, { recursive: true, force: true });
});
const request = (id, body, auth = true) => fetch(`${origin}/${id}/protocols`, {
  method: body ? 'POST' : 'GET',
  headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${token}` } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {}),
});

test('requires authentication for reading and writing', async () => {
  assert.equal((await request(1, undefined, false)).status, 401);
  assert.equal((await request(1, { protocol_data: draft }, false)).status, 401);
});

test('persists an attributed, patient-bound draft snapshot and retrieves only that patient', async () => {
  const result = await request(1, { protocol_data: { ...draft, status: 'approved' } });
  assert.equal(result.status, 201);
  const { data } = await result.json();
  assert.equal(data.clinician_id, 1);
  assert.equal(data.protocol_data.patient_name, 'Test Patient A');
  assert.equal(data.protocol_data.patient_id, 1);
  assert.equal(data.protocol_data.status, 'draft');
  assert.equal(data.protocol_data.protocol_length_weeks, 2);
  assert.equal(data.protocol_data.generated_at, draft.generatedAt);
  const stored = await db.get('SELECT * FROM patient_protocol_snapshots WHERE id = ?', [data.id]);
  assert.equal(JSON.parse(stored.protocol_data).weeks[0].exercises[0].sets, '5 repetitions');
  const retrieved = await (await request(1)).json();
  assert.equal(retrieved.data[0].id, data.id);
  assert.deepEqual((await (await request(2)).json()).data, []);
});

test('rejects invalid patient IDs, missing patients, and malformed weeks', async () => {
  assert.equal((await request('1oops')).status, 400);
  assert.equal((await request(999, { protocol_data: draft })).status, 404);
  for (const protocol_data of [{}, { weeks: [] }, { weeks: [draft.weeks[0], draft.weeks[0]] },
    { weeks: [{ week_number: 1, exercises: [{}] }] }]) {
    assert.equal((await request(1, { protocol_data })).status, 400);
  }
});

test('saving revisions preserves earlier exercise snapshots', async () => {
  const modified = structuredClone(draft); modified.weeks[0].exercises[0].sets = '3 repetitions';
  assert.equal((await request(1, { protocol_data: modified })).status, 201);
  const { data } = await (await request(1)).json();
  assert.equal(data.length, 2);
  assert.equal(data[0].protocol_data.weeks[0].exercises[0].sets, '3 repetitions');
  assert.equal(data[1].protocol_data.weeks[0].exercises[0].sets, '5 repetitions');
});


test('holds hip drafts using persisted patient condition and preserves existing records without serving exercise handouts', async () => {
  assert.equal((await request(3, { protocol_data: { ...draft, reviewed: true } })).status, 422);
  await db.savePatientProtocol({ id: 'old-hip-draft', patient_id: 3, protocol_data: JSON.stringify(draft), clinician_id: 1, clinician_username: 'test-clinician', created_at: new Date().toISOString() });
  const { data } = await (await request(3)).json();
  assert.match(data[0].review_hold, /clinical pathway review/);
  assert.deepEqual(data[0].protocol_data.weeks, []);
  const original = await db.get('SELECT protocol_data FROM patient_protocol_snapshots WHERE id = ?', ['old-hip-draft']);
  assert.equal(JSON.parse(original.protocol_data).weeks.length, 2);
});
