# Clinical review checkpoint — work in progress

This branch is a development checkpoint, not a clinically validated release. Do not merge or deploy it as a treatment-ready system.

## Saved implementation

- Fifteen clinician-supplied demonstration links are matched by explicit exercise codes.
- Patient-bound immutable draft snapshots can be saved and retrieved for session context.
- Session viewing uses a manually selected planned week, not elapsed time as progression clearance.
- Hip dysplasia automatic generation is temporarily held because the active pathway falls through to generic OA and lacks validated condition/stage-specific readiness rules.
- Existing hip snapshots are retained but withheld from handout presentation pending review.
- Actual weight-bearing UI labels map to restrictive codes, and missing modality availability no longer enables modalities.
- Five citation records have corrected abstract-level summaries and specific PubMed links. This does not validate their exercise mappings or doses.
- Automatically inferred evidence grades are withheld; library evidence verification is pending.
- Handout and tracking dosage use the same formatter, preserving explicit sets/reps/duration and withholding pending library doses.

## Important unfinished work

The backend now returns generated exercises as **candidate_exercises**, with no preselected patient exercises. The frontend opt-in controls have **not yet been implemented**. A newly generated candidate-only plan therefore cannot yet complete the intended selection workflow. This checkpoint deliberately records that incomplete state.

Required behavior: show candidates separately; only an explicit clinician Add action places an exercise in the saved plan, patient video notes, handout, and tracking sheet. Selecting an exercise does not itself validate its dose or approve treatment. Do not invent manual-add defaults such as 3 sets, 10 reps, twice daily, or 10 minutes.

The current handout checkbox panel changes the printed handout and tracking sheet only; it does not update the saved patient plan.

## Clinical review findings

- A two-week document request selected OA phase 3 in week 1 through week/total-duration arithmetic. It was not evidence that the patient was two weeks into recovery or ready for advanced exercises.
- All 16 phase-readiness descriptions are text, not enforced transition predicates.
- The active generator covers 4 families, 16 phases, 182 prescription entries and 52 distinct exercise codes. Citation presence is not source or patient-applicability validation.
- Multiple exercise claims did not match the cited abstract, including sit-to-stand, cavaletti, CCL proprioception, water-immersion figures, and TPLO outcomes.
- Textbook passages and full papers still need review. Abstracts cannot establish a complete treatment prescription.
- Other dashboard/AI generation paths are outside the rules-based hip hold and remain unverified.
- Contradictory or unknown weight-bearing assessments need explicit validation; alias fixes do not establish full readiness safety.

## User requirements to preserve

- Match condition, assessed stage, strength, pain, technique, dose, contraindications and progression to verified evidence.
- Advanced exercises may be appropriate later for some stronger patients. Do not encode a universal ban from one initial scenario.
- Prevent unsuitable exercises from becoming defaults that a doctor must notice and remove.
- Use the same reviewed exercise selection and dosage for the patient materials and weekly tracking.
- Keep clinical treatment and daily home activities distinct.

Detailed case-specific corrections, source responses and private audit reports are preserved outside the public repository in the cloud checkpoint archive. They are review inputs, not a signed patient prescription.

## Other saved state

- Development PR: https://github.com/SalB111/k9-rehab-pro/pull/43 (draft; not merged).
- Duplicate analytics PR comparison: retain #40 as the better starting point; #42 omits splash/login coverage. Neither was merged or closed.
- Daily evidence briefing scheduled for 8 a.m. America/New_York in this conversation. Findings are proposed updates requiring clinical review.
- The user reported saving the video reference list as text on their E drive under Bo rebuild / Exercise Library. The cloud agent has not written to or verified that drive.
- Preview uses a separate fictitious-patient database. Browser-only checkbox state cannot be assumed to be durable; the user's verbal corrections were transcribed separately.
