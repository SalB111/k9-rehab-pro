import SavePatientProtocol from "../../components/SavePatientProtocol";
import ExerciseVideoLinks from "../../components/ExerciseVideoLinks";
import React, { useState, useMemo, useCallback } from "react";
import api from "../../api/axios";
import {
  FiShield, FiPrinter, FiPlus, FiAlertTriangle, FiCheckCircle,
  FiCalendar, FiFileText, FiHeart, FiAward, FiSearch, FiChevronDown, FiFilm
} from "react-icons/fi";
import C from "../../constants/colors";
import S from "../../constants/styles";
import ProtocolExCard from "../../components/ProtocolExCard";
import StoryboardPlayer from "../../components/StoryboardPlayer";
import StoryboardPacket from "../../components/StoryboardPacket";
import BeauBrainPanel from "../../components/BeauBrainPanel";
import AnatomyViewer3D from "../../components/AnatomyViewer3D";
import { CLINIC_ONLY_CODES } from "./constants";
import { useTr } from "../../i18n/useTr";

const PrintableHandout = React.lazy(() => import("../../components/handout/PrintableHandout"));

export default function ProtocolResults({ protocol, setProtocol, setWizardStep, removeExercise, setAddingToWeek, setShowAddModal, showStoryboard, setShowStoryboard }) {
  const tr = useTr();
  const [showHandout, setShowHandout] = useState(false);
  const [showStoryPacket, setShowStoryPacket] = useState(false);
  const [showBeauBrain, setShowBeauBrain] = useState(false);
  const [hepOpen, setHepOpen] = useState({});
  const [showSafetyReport, setShowSafetyReport] = useState(false);
  const [safetyReport, setSafetyReport] = useState({ type: "", exercise: "", description: "", severity: "moderate" });
  const [safetySubmitted, setSafetySubmitted] = useState(false);
  const [safetyFallback, setSafetyFallback] = useState(false);
  const [activeAnatomyExercise, setActiveAnatomyExercise] = useState(null);

  // Extract unique HEP exercises (exclude clinic-only codes)
  const hepExercises = useMemo(() => {
    const seen = new Set();
    const result = [];
    (protocol.weeks || []).forEach(week => {
      (week.exercises || []).forEach(ex => {
        if (!seen.has(ex.code) && !CLINIC_ONLY_CODES.has(ex.code)) {
          seen.add(ex.code);
          result.push(ex);
        }
      });
    });
    return result;
  }, [protocol]);
  // Group weeks by phase using _phaseInfo from protocol generator
  const phaseGroups = [];
  let currentPhase = null;
  (protocol.weeks || []).forEach(week => {
    const info = week.exercises?.[0]?._phaseInfo;
    if (info && (!currentPhase || currentPhase.number !== info.number)) {
      currentPhase = { ...info, weeks: [week], startWeek: week.week_number, endWeek: week.week_number };
      phaseGroups.push(currentPhase);
    } else if (currentPhase) {
      currentPhase.weeks.push(week);
      currentPhase.endWeek = week.week_number;
    } else {
      // Fallback if no _phaseInfo
      currentPhase = { number: 1, name: "Recovery", goal: "", weeks: [week], startWeek: week.week_number, endWeek: week.week_number };
      phaseGroups.push(currentPhase);
    }
  });
  const phaseColors = [C.red, C.amber, C.teal, C.green];
  const totalWeeks = protocol.protocol_length_weeks || protocol.weeks?.length || 8;

  return (
    <div className="print-protocol">
      <SavePatientProtocol protocol={protocol} />
      {/* Storyboard Player Modal */}
      {showStoryboard && <StoryboardPlayer exerciseCode={showStoryboard} onClose={() => setShowStoryboard(null)} />}
      {/* Multi-exercise Storyboard Packet (print / save PDF / email) */}
      {showStoryPacket && (
        <StoryboardPacket
          exercises={hepExercises}
          patientName={protocol.patient_name}
          clientEmail={protocol.client_email || protocol.clientEmail || ""}
          onClose={() => setShowStoryPacket(false)}
        />
      )}
      {/* Beau's Brain — shared clinical engine, two voices */}
      {showBeauBrain && (
        <BeauBrainPanel
          patientName={protocol.patient_name}
          species={protocol.species || "Canine"}
          diagnosis={protocol.condition || protocol.diagnosis}
          affectedRegion={protocol.affected_region}
          treatmentApproach={protocol.treatment_approach || protocol.protocol_type}
          week={1}
          totalWeeks={totalWeeks}
          onClose={() => setShowBeauBrain(false)}
        />
      )}
      {/* Printable Handout Modal */}
      {showHandout && (
        <React.Suspense fallback={null}>
          <PrintableHandout
            exercises={hepExercises}
            patientName={protocol.patient_name}
            onClose={() => setShowHandout(false)}
          />
        </React.Suspense>
      )}
      {/* ── CDSS / Veterinary Oversight Disclaimer Banner ── */}
      <div style={{
        padding: "12px 20px", marginBottom: 10, borderRadius: 8,
        background: `linear-gradient(135deg, ${C.navyMid} 0%, ${C.navy} 100%)`,
        border: `1px solid ${C.navyLight}`,
        display: "flex", alignItems: "center", gap: 12,
      }}>
        <FiShield size={18} style={{ color: C.amber, flexShrink: 0 }} />
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.amber, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 2 }}>
            {tr("Clinical Decision-Support Output — Veterinary Review Required")}
          </div>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.8)", lineHeight: 1.5 }}>
            {tr("This protocol is generated by a clinical decision-support system (CDSS). It does not constitute a diagnosis, prescription, or veterinary-client-patient relationship (VCPR). All content must be reviewed and approved by a licensed veterinarian before being applied to a patient.")}
          </div>
        </div>
      </div>

      {/* ── Print / Export Action Bar ── */}
      <div className="no-print" style={{
        display: "flex", gap: 8, marginBottom: 10, justifyContent: "flex-end",
      }}>
        <button onClick={() => window.print()} style={{
          ...S.btn("outline"), fontSize: 11, padding: "6px 14px",
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <FiPrinter size={12} /> {tr("Print Protocol")}
        </button>
        {hepExercises.length > 0 && (
          <button onClick={() => setShowHandout(true)} style={{
            ...S.btn("outline"), fontSize: 11, padding: "6px 14px",
            display: "flex", alignItems: "center", gap: 6,
            borderColor: C.teal, color: C.teal,
          }}>
            <FiFileText size={12} /> {tr("Owner Handout")}
          </button>
        )}
        {hepExercises.length > 0 && (
          <button onClick={() => setShowStoryPacket(true)} style={{
            ...S.btn("outline"), fontSize: 11, padding: "6px 14px",
            display: "flex", alignItems: "center", gap: 6,
            borderColor: C.green, color: C.green,
          }}>
            <FiFilm size={12} /> {tr("Storyboard Packet")}
          </button>
        )}
        <button onClick={() => setShowBeauBrain(true)} style={{
          ...S.btn("outline"), fontSize: 11, padding: "6px 14px",
          display: "flex", alignItems: "center", gap: 6,
          borderColor: C.purple || "#a855f7", color: C.purple || "#a855f7",
        }}>
          🧠 {tr("Beau's Brain")}
        </button>
        <button onClick={() => {
          setProtocol(null);
          setWizardStep(1);
        }} style={{
          ...S.btn("outline"), fontSize: 11, padding: "6px 14px",
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <FiPlus size={12} /> {tr("New Protocol")}
        </button>
        <button onClick={() => setShowSafetyReport(!showSafetyReport)} style={{
          ...S.btn("outline"), fontSize: 11, padding: "6px 14px",
          display: "flex", alignItems: "center", gap: 6,
          borderColor: C.red, color: C.red,
        }}>
          <FiAlertTriangle size={12} /> {tr("Report Safety Concern")}
        </button>
      </div>

      {/* ── Adverse Event / Safety Concern Report ── */}
      {showSafetyReport && (
        <div style={{
          ...S.card, borderLeft: `4px solid ${C.red}`, marginBottom: 10,
          background: `linear-gradient(135deg, ${C.surface} 0%, ${C.redBg} 100%)`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <FiAlertTriangle size={14} style={{ color: C.red }} />
            <span style={{ fontSize: 12, fontWeight: 800, color: C.red, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {tr("Report Safety Concern / Adverse Event")}
            </span>
          </div>
          {safetySubmitted ? (
            safetyFallback ? (
              <div style={{ padding: "16px 20px", background: C.amberBg, borderRadius: 6, border: `1px solid ${C.amber}` }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <FiAlertTriangle size={14} style={{ color: C.amber, flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.amber, lineHeight: 1.5 }}>
                    {tr("Safety report saved to this browser only — backend logging is not yet configured. This report is NOT in the clinical audit trail. Please contact your K9 Rehab Pro administrator to ensure this concern is captured in the permanent record.")}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: C.textMid, marginTop: 6 }}>
                  {tr("Protocol ID:")} {protocol.patient_id} · {tr("Patient:")} {protocol.patient_name} · {tr("Saved locally:")} {new Date().toLocaleString()}
                </div>
              </div>
            ) : (
              <div style={{ padding: "16px 20px", background: C.greenBg, borderRadius: 6, border: `1px solid ${C.green}33` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FiCheckCircle size={14} style={{ color: C.green }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.green }}>
                    {tr("Safety concern logged to audit trail")}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: C.textMid, marginTop: 6 }}>
                  {tr("Protocol ID:")} {protocol.patient_id} · {tr("Patient:")} {protocol.patient_name} · {tr("Logged:")} {new Date().toLocaleString()}
                </div>
              </div>
            )
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, display: "block", marginBottom: 4 }}>{tr("Concern Type")}</label>
                  <select value={safetyReport.type} onChange={e => setSafetyReport(p => ({ ...p, type: e.target.value }))}
                    style={{ ...S.input, fontSize: 11 }}>
                    <option value="">{tr("--- Select ---")}</option>
                    <option value="adverse_reaction">{tr("Adverse Reaction to Exercise")}</option>
                    <option value="pain_increase">{tr("Unexpected Pain Increase")}</option>
                    <option value="injury">{tr("Exercise-Related Injury")}</option>
                    <option value="contraindication_missed">{tr("Missed Contraindication")}</option>
                    <option value="dosing_concern">{tr("Dosing / Intensity Concern")}</option>
                    <option value="safety_gate_failure">{tr("Safety Gate Not Triggered")}</option>
                    <option value="other">{tr("Other Clinical Concern")}</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, display: "block", marginBottom: 4 }}>{tr("Severity")}</label>
                  <select value={safetyReport.severity} onChange={e => setSafetyReport(p => ({ ...p, severity: e.target.value }))}
                    style={{ ...S.input, fontSize: 11 }}>
                    <option value="">{tr("--- Select ---")}</option>
                    <option value="low">{tr("Low — Minor concern")}</option>
                    <option value="moderate">{tr("Moderate — Requires protocol change")}</option>
                    <option value="high">{tr("High — Patient safety risk")}</option>
                    <option value="critical">{tr("Critical — Immediate attention needed")}</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, display: "block", marginBottom: 4 }}>{tr("Exercise Code (if applicable)")}</label>
                <input value={safetyReport.exercise} onChange={e => setSafetyReport(p => ({ ...p, exercise: e.target.value }))}
                  placeholder="e.g., PROM_STIFLE" style={{ ...S.input, fontSize: 11 }} />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, display: "block", marginBottom: 4 }}>{tr("Description")}</label>
                <textarea value={safetyReport.description} onChange={e => setSafetyReport(p => ({ ...p, description: e.target.value }))}
                  placeholder={tr("Describe the safety concern, adverse event, or clinical observation...")}
                  style={{ ...S.input, fontSize: 11, minHeight: 60, resize: "vertical" }} />
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button onClick={() => setShowSafetyReport(false)} style={{ ...S.btn("outline"), fontSize: 11, padding: "6px 14px" }}>
                  {tr("Cancel")}
                </button>
                <button
                  disabled={!safetyReport.type || !safetyReport.description.trim()}
                  onClick={async () => {
                    const entry = {
                      ...safetyReport,
                      patient_id: protocol.patient_id,
                      patient_name: protocol.patient_name,
                      protocol_type: protocol.protocol_type,
                    };
                    try {
                      await api.post("/safety-report", entry);
                      setSafetySubmitted(true);
                    } catch (err) {
                      console.error("Safety report failed:", err);
                      const log = JSON.parse(localStorage.getItem("k9_safety_log") || "[]");
                      log.push({ timestamp: new Date().toISOString(), ...entry });
                      localStorage.setItem("k9_safety_log", JSON.stringify(log));
                      setSafetySubmitted(true);
                      setSafetyFallback(true);
                    }
                  }}
                  style={{
                    ...S.btn("primary"), fontSize: 11, padding: "6px 14px",
                    background: C.red, opacity: (!safetyReport.type || !safetyReport.description.trim()) ? 0.5 : 1,
                  }}>
                  <FiAlertTriangle size={11} /> {tr("Submit Safety Report")}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Red-Flag Warnings (if any) ── */}
      {protocol.red_flag_warnings && protocol.red_flag_warnings.length > 0 && (
        <div style={{
          padding: "14px 20px", marginBottom: 10, borderRadius: 8,
          background: "linear-gradient(135deg, #7F1D1D 0%, #450A0A 100%)",
          border: `1px solid ${C.red}`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <FiAlertTriangle size={16} style={{ color: "#FCA5A5", flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 800, color: "#FCA5A5", textTransform: "uppercase", letterSpacing: "1px" }}>
              {tr("Clinical Red Flags — Review Required")}
            </span>
          </div>
          {protocol.red_flag_warnings.map((w, i) => (
            <div key={i} style={{ fontSize: 11, color: "#FECACA", lineHeight: 1.6, marginBottom: 4, paddingLeft: 24 }}>
              {w}
            </div>
          ))}
        </div>
      )}

      {/* ── Anatomy Viewer ── Original AnatomyViewer3D Three.js component */}
      <AnatomyViewer3D
        exerciseCode={activeAnatomyExercise}
        diagnosis={protocol.condition || protocol.diagnosis}
        species={protocol.species || "Canine"}
      />

      {/* ── Protocol Summary Header ── */}
      <div style={{
        ...S.card, borderTop: `4px solid ${C.teal}`,
        background: `linear-gradient(135deg, ${C.surface} 0%, ${C.tealLight}15 100%)`,
        padding: "24px 28px",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: 4 }}>
              {tr(protocol.protocol_name || "Rehabilitation Protocol")} — {(protocol.protocol_type || "").toUpperCase()}
            </div>
            <h2 style={{ margin: "0 0 8px", color: C.text, fontSize: 24, fontWeight: 800 }}>
              {protocol.patient_name}
            </h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <span style={S.badge("blue")}>{protocol.condition}</span>
              <span style={S.badge("green")}>{protocol.affected_region}</span>
              <span style={S.badge("blue")}>{totalWeeks} {tr("Weeks")}</span>
              <span style={{ ...S.badge("green"), background: C.purpleBg, color: C.purple }}>{phaseGroups.length} {tr("Phases")}</span>
            </div>
            <p style={{ margin: 0, color: C.textLight, fontSize: 11 }}>
              {tr("Protocol ID:")} {protocol.patient_id} · {tr("Generated")} {new Date(protocol.generated_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} · {protocol.total_exercises} {tr("exercises in library")}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 36, fontWeight: 800, color: C.text }}>{totalWeeks}</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: C.textLight, textTransform: "uppercase", letterSpacing: "1px" }}>{tr("Week Program")}</div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <button style={{ ...S.btn("primary"), fontSize: 11, padding: "6px 16px" }}
                onClick={() => { setProtocol(null); setWizardStep(1); }}>
                <FiFileText size={12} /> {tr("New Protocol")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Phase Timeline Bar ── */}
      {phaseGroups.length > 1 && (
        <div style={{ ...S.card, padding: "20px 24px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>
            {tr("Phase Timeline — Gated Progression")}
          </div>
          <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", height: 38, background: C.bg, border: `1px solid ${C.border}` }}>
            {phaseGroups.map((phase, i) => {
              const widthPct = (phase.weeks.length / totalWeeks) * 100;
              return (
                <div key={i} style={{
                  width: `${widthPct}%`, background: `linear-gradient(135deg, ${phaseColors[i] || C.teal}, ${phaseColors[i] || C.teal}CC)`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 10, fontWeight: 700, color: "#fff", letterSpacing: "0.3px",
                  minWidth: 80, borderRight: i < phaseGroups.length - 1 ? "2px solid rgba(255,255,255,0.5)" : "none",
                }}>
                  P{phase.number}: {tr(phase.name)}
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", marginTop: 6 }}>
            {phaseGroups.map((phase, i) => (
              <div key={i} style={{
                flex: phase.weeks.length / totalWeeks,
                textAlign: "center", fontSize: 10, color: C.textLight, fontWeight: 500,
              }}>
                {tr("Wk")} {phase.startWeek}–{phase.endWeek}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Phase Sections with Exercises ── */}
      {phaseGroups.map((phase, phaseIdx) => (
        <div key={phaseIdx} style={{ marginBottom: 24 }}>

          {/* Phase Header Card */}
          <div style={{
            ...S.card, borderLeft: `5px solid ${phaseColors[phaseIdx] || C.teal}`,
            background: `linear-gradient(135deg, ${C.surface} 0%, ${phaseColors[phaseIdx] || C.teal}08 100%)`,
            marginBottom: 8,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{
                  fontSize: 10, fontWeight: 800, color: phaseColors[phaseIdx] || C.teal,
                  textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: 4,
                }}>
                  {tr("Phase")} {phase.number} | {tr("Weeks")} {phase.startWeek}–{phase.endWeek}
                </div>
                <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800, color: C.text }}>
                  {tr(phase.name)}
                </h3>
                {phase.goal && (
                  <p style={{ margin: "0 0 4px", fontSize: 12, color: C.text, lineHeight: 1.6 }}>
                    {tr(phase.goal)}
                  </p>
                )}
              </div>
              <div style={{
                fontSize: 11, fontWeight: 700, color: phaseColors[phaseIdx] || C.teal,
                background: (phaseColors[phaseIdx] || C.teal) + "14",
                padding: "4px 12px", borderRadius: 6,
              }}>
                {phase.weeks.length} {phase.weeks.length !== 1 ? tr("wks") : tr("wk")}
              </div>
            </div>

            {/* Contraindications */}
            {phase.contraindications && (
              <div style={{
                marginTop: 12, padding: "10px 14px", background: C.redBg,
                border: `1px solid ${C.red}22`, borderRadius: 6,
                display: "flex", gap: 8, alignItems: "flex-start",
              }}>
                <FiAlertTriangle size={13} style={{ color: C.red, flexShrink: 0, marginTop: 1 }} />
                <div style={{ fontSize: 11, color: C.text, lineHeight: 1.5 }}>
                  <strong style={{ color: C.red }}>{tr("Contraindications:")}</strong> {phase.contraindications}
                </div>
              </div>
            )}
          </div>

          {/* Weekly Cards within this phase */}
          {phase.weeks.map((week) => {
            const globalWeekIdx = (protocol.weeks || []).indexOf(week);
            return (
              <div key={week.week_number} style={{
                ...S.card, borderLeft: `3px solid ${(phaseColors[phaseIdx] || C.teal)}44`,
                marginLeft: 16, marginBottom: 8,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: C.text }}>
                    {tr("Week")} {week.week_number}
                  </h4>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 10, color: C.textLight }}>
                      {week.exercises.length} {week.exercises.length !== 1 ? tr("exercises") : tr("exercise")}
                    </span>
                    <button
                      onClick={() => { setAddingToWeek(globalWeekIdx); setShowAddModal(true); }}
                      style={{ ...S.btn("primary"), padding: "4px 12px", fontSize: 10 }}>
                      <FiPlus size={11} /> {tr("Add")}
                    </button>
                  </div>
                </div>
                <div style={S.grid(3)}>
                  {week.exercises.map((ex, exIdx) => (
                    <ProtocolExCard
                      key={exIdx}
                      entry={{ exercise: ex, sets: ex.sets, reps: ex.reps, frequency_per_day: ex.frequency, duration_seconds: ex.duration_minutes ? ex.duration_minutes * 60 : null, notes: ex.notes }}
                      onRemove={() => removeExercise(globalWeekIdx, exIdx)}
                      onOpenStoryboard={setShowStoryboard}
                      onAnatomyClick={(code) => { setActiveAnatomyExercise(code); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Progression Gate — between phases */}
          {phaseIdx < phaseGroups.length - 1 && phase.progressionCriteria && (
            <div style={{
              ...S.card, background: C.greenBg, border: `1px solid ${C.green}33`,
              borderLeft: `4px solid ${C.green}`, marginTop: 4,
            }}>
              <div style={{
                fontSize: 10, fontWeight: 800, color: C.green,
                textTransform: "uppercase", letterSpacing: "1px", marginBottom: 6,
                display: "flex", alignItems: "center", gap: 6,
              }}>
                <FiCheckCircle size={12} />
                {tr("Progression Gate — Advance to Phase")} {phaseGroups[phaseIdx + 1].number}: {tr(phaseGroups[phaseIdx + 1].name)}
              </div>
              <p style={{ margin: 0, fontSize: 12, color: C.text, lineHeight: 1.6 }}>
                <strong style={{ color: C.green }}>{tr("Patient must demonstrate:")}</strong> {phase.progressionCriteria}
              </p>
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <FiCalendar size={11} style={{ color: C.green }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: C.green }}>
                  {tr("Schedule re-evaluation at Week")} {phase.endWeek}
                </span>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* ── Home Exercise Program (HEP) — Client Take-Home ── */}
      {(() => {
        const hepByPhase = {};
        (protocol.weeks || []).forEach(week => {
          const phaseInfo = week.exercises?.[0]?._phaseInfo;
          const phaseName = phaseInfo?.name || "Phase 1";
          const phaseNum = phaseInfo?.number || 1;
          if (!hepByPhase[phaseNum]) hepByPhase[phaseNum] = { name: phaseName, exercises: new Map() };
          (week.exercises || []).forEach(ex => {
            if (!CLINIC_ONLY_CODES.has(ex.code)) {
              hepByPhase[phaseNum].exercises.set(ex.code, ex);
            }
          });
        });
        return (
          <div style={{
            ...S.card, borderTop: `3px solid ${C.green}`,
            background: `linear-gradient(135deg, ${C.surface} 0%, ${C.greenBg} 100%)`,
          }} className="hep-section">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FiHeart size={14} style={{ color: C.green }} />
                <span style={{ fontSize: 13, fontWeight: 800, color: C.text, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  {tr("Home Exercise Program (HEP)")}
                </span>
              </div>
              <span style={{ ...S.badge("green"), fontSize: 10 }}>{tr("Client Take-Home")}</span>
            </div>
            <p style={{ fontSize: 11, color: C.text, marginBottom: 14, lineHeight: 1.6, background: C.greenBg, padding: "10px 14px", borderRadius: 6 }}>
              {tr("These exercises are safe to perform at home under the guidance provided. Clinic-only interventions (laser, electrical stimulation, ultrasound, aquatic therapy) are excluded. Always follow your veterinarian's specific instructions and stop any exercise that causes pain or distress.")}
            </p>
            {Object.entries(hepByPhase).map(([phaseNum, phase]) => (
              <div key={phaseNum} style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.text, marginBottom: 8,
                  padding: "4px 10px", background: C.tealLight, borderRadius: 4, display: "inline-block" }}>
                  Phase {phaseNum}: {phase.name}
                </div>
                <div style={S.grid(2)}>
                  {[...phase.exercises.values()].slice(0, 10).map((ex, i) => {
                    const key = `${phaseNum}-${i}`;
                    const isOpen = !!hepOpen[key];
                    const hasDetails = ex.notes || (ex.steps || []).length > 0;
                    return (
                      <div key={i} style={{
                        padding: "10px 14px", background: C.surface,
                        border: `1px solid ${C.border}`, borderRadius: 8,
                      }}>
                        <div
                          onClick={hasDetails ? () => setHepOpen(prev => ({ ...prev, [key]: !prev[key] })) : undefined}
                          style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", cursor: hasDetails ? "pointer" : "default" }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: 12, color: C.text }}>{ex.name || ex.exercise?.name}</div>
                            <div style={{ fontSize: 11, color: C.textMid, marginTop: 4 }}>
                              {ex.sets && `${ex.sets}`}{ex.reps && ` × ${ex.reps}`}
                              {ex.duration_seconds && ` · ${ex.duration_seconds >= 60 ? `${ex.duration_seconds / 60} min` : `${ex.duration_seconds}s`}`}
                              {ex.frequency_per_day && ` · ${ex.frequency_per_day}×/day`}
                            </div>
                          </div>
                          {hasDetails && (
                            <FiChevronDown size={14} style={{
                              color: C.teal, flexShrink: 0, marginTop: 2,
                              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                              transition: "transform 0.2s ease",
                            }} />
                          )}
                        </div>
                        <ExerciseVideoLinks exercise={ex} />
                        {isOpen && (
                          <div style={{ marginTop: 8, borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
                            {ex.notes && <div style={{ fontSize: 10, color: C.textLight, marginBottom: 6, fontStyle: "italic" }}>{ex.notes}</div>}
                            {(ex.steps || []).length > 0 && (
                              <div>
                                <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, marginBottom: 3 }}>How to Perform:</div>
                                <ol style={{ margin: 0, paddingLeft: 16 }}>
                                  {ex.steps.map((s, si) => (
                                    <li key={si} style={{ fontSize: 10, color: C.text, lineHeight: 1.5 }}>{s}</li>
                                  ))}
                                </ol>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div style={{ padding: "8px 12px", background: C.amberBg, border: `1px solid ${C.amber}33`,
              borderRadius: 6, fontSize: 10, color: C.amber, fontWeight: 600, marginTop: 8 }}>
              If your pet shows signs of pain, limping, swelling, or reluctance during any exercise, stop immediately and contact your veterinarian.
            </div>
          </div>
        );
      })()}

      {/* ── Veterinary Sign-Off Section ── */}
      <div style={{
        ...S.card, borderTop: `3px solid ${C.teal}`,
        background: C.surface,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <FiAward size={14} style={{ color: C.text }} />
          <span style={{ fontSize: 13, fontWeight: 800, color: C.text, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            Veterinary Review & Approval
          </span>
        </div>
        <div style={S.grid(2)}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4, display: "block" }}>
              Reviewed By (Licensed Veterinarian)
            </label>
            <input style={{ ...S.input, borderColor: C.navy + "44" }} placeholder="DVM name, credentials, license #" />
          </div>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4, display: "block" }}>
              Date Reviewed
            </label>
            <input style={{ ...S.input, borderColor: C.navy + "44" }} type="date" defaultValue={new Date().toISOString().split("T")[0]} />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: 10, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4, display: "block" }}>
            Clinical Notes / Modifications
          </label>
          <textarea style={{ ...S.input, minHeight: 48, resize: "vertical" }} placeholder="Document any protocol modifications, patient-specific adjustments, or clinical rationale..." />
        </div>
        <div style={{
          marginTop: 12, padding: "8px 14px", background: C.amberBg,
          border: `1px solid ${C.amber}33`, borderRadius: 6,
          fontSize: 10, color: C.amber, fontWeight: 600,
        }}>
          This protocol must be reviewed and approved by a licensed veterinarian before being applied to a patient. Unsigned protocols are for reference only.
        </div>
      </div>

      {/* ── Legal Disclaimer & ACVSMR Standards Footer ── */}
      <div style={{
        ...S.card, background: C.navy, border: `1px solid ${C.navyMid}`,
        padding: "16px 20px",
      }}>
        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", lineHeight: 1.7 }}>
          <strong style={{ color: "rgba(255,255,255,0.7)" }}>DISCLAIMER:</strong> This document is generated by K9 Rehab Pro, a clinical decision-support system (CDSS). It does not establish a veterinarian-client-patient relationship (VCPR), provide a medical diagnosis, or replace in-person veterinary examination. All rehabilitation protocols must be reviewed, modified as clinically appropriate, and approved by a licensed veterinarian before implementation. The platform owner assumes no liability for clinical outcomes resulting from protocol application without proper veterinary oversight.
        </div>

        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 6 }}>
            Practice-Type Applicability
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", fontSize: 10, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
            <div><strong style={{ color: "rgba(255,255,255,0.6)" }}>General Practice:</strong> Protocols require oversight by attending DVM. Refer complex cases to CCRP/CCRT-certified clinicians.</div>
            <div><strong style={{ color: "rgba(255,255,255,0.6)" }}>Rehabilitation Centers:</strong> Intended for use by CCRP, CCRT, or ACVSMR-certified professionals with direct patient access.</div>
            <div><strong style={{ color: "rgba(255,255,255,0.6)" }}>Specialty Hospitals:</strong> Integrate with existing treatment plans. Coordinate with surgical, neurology, and oncology teams as indicated.</div>
            <div><strong style={{ color: "rgba(255,255,255,0.6)" }}>Universities:</strong> Suitable for clinical teaching under faculty supervision. Not for unsupervised student application.</div>
          </div>
        </div>

        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.1)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", letterSpacing: "0.5px" }}>
            Protocol generated per ACVSMR standards · Millis & Levine methodology · Evidence-based exercise selection
          </div>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>
            K9 Rehab Pro™ · Clinical Decision-Support System
          </div>
        </div>
      </div>
    </div>
  );
}
