import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import C from '../constants/colors';
import S from '../constants/styles';

export default function SavePatientProtocol({ protocol }) {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);
  useEffect(() => {
    let cancelled = false;
    api.get('/patients').then(({ data }) => {
      if (!cancelled) setPatients(Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []);
    }).catch(() => { if (!cancelled) setError('Could not load patients. Reopen this plan to retry.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const isSaved = saved?.protocol === protocol && saved?.patientId === patientId;
  const selected = patients.find(p => String(p.id) === patientId);
  const save = async () => {
    if (!selected || saving) return;
    setSaving(true); setError('');
    try {
      const { data } = await api.post(`/patients/${patientId}/protocols`, { protocol_data: protocol });
      if (!data?.success || !data?.data?.id) throw new Error('Save was not confirmed');
      setSaved({ protocol, patientId, name: selected.name });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save this plan. Your draft is still available; try again.');
    } finally { setSaving(false); }
  };

  return (
    <section aria-label="Save protocol to patient" className="no-print" style={{ ...S.card, padding: 16 }}>
      <h3 style={{ margin: '0 0 8px', color: C.text }}>Save draft to patient</h3>
      <p style={{ fontSize: 12, color: C.textMid }}>
        Generated for {protocol.patient_name || protocol.patient?.name || 'an unnamed patient'}. Select the matching patient record below.
        Saving preserves this version for Sessions; it does not approve the plan for treatment.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <label style={{ flex: 1, minWidth: 200 }}>
          Patient record
          <select style={S.select} value={patientId} disabled={loading || saving}
            onChange={e => { setPatientId(e.target.value); setError(''); }}>
            <option value="">{loading ? 'Loading patients…' : 'Select a patient'}</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name} — {p.client_name || 'Owner not recorded'} — record {p.id}</option>)}
          </select>
        </label>
        <button type="button" style={S.btn('primary')} disabled={!selected || saving || isSaved} onClick={save}>
          {saving ? 'Saving…' : isSaved ? 'Draft saved' : 'Save draft version'}
        </button>
      </div>
      {!loading && !patients.length && !error && <p>Create a patient in Clients before saving this plan.</p>}
      {error && <p role="alert" style={{ color: C.red }}>{error}</p>}
      {isSaved && <p role="status">Saved to {saved.name}. Open Sessions and select that patient to view this draft.</p>}
      {saved && !isSaved && <p role="status">This selection or plan has changed. Save a new version to preserve the changes.</p>}
    </section>
  );
}
