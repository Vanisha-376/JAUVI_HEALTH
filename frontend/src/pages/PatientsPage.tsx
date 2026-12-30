import React, { useState } from 'react';
import { Plus, Baby, User, Smile, Trash2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { NavKey, PatientGroup, PatientProfile } from '../types';
import { Modal } from '../components/Modal';
import { EmptyState, StatusBadge } from '../components/StateViews';

interface PatientsPageProps {
  patients: PatientProfile[];
  onRefresh: () => Promise<void>;
  onSelectPatient: (id: number) => void;
  onNavigate: (nav: NavKey) => void;
}

const ADULT_SYMPTOMS = [
  'Yellowing of eyes',
  'Yellowing of skin',
  'Dark urine',
  'Pale stools',
  'Fatigue',
  'Loss of appetite',
  'Itching',
  'Abdominal pain',
  'Fever',
  'Nausea / Vomiting',
  'Confusion / Drowsiness',
];

const NEWBORN_RISK_OPTIONS = [
  'Late preterm (35–37 weeks)',
  'Blood group incompatibility (ABO/Rh)',
  'G6PD deficiency risk / family history',
  'Previous sibling needed phototherapy',
  'Exclusive breastfeeding with poor weight gain',
  'Significant bruising / cephalohematoma',
];

export const PatientsPage: React.FC<PatientsPageProps> = ({
  patients,
  onRefresh,
  onSelectPatient,
  onNavigate,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [group, setGroup] = useState<PatientGroup>('adult');
  const [displayName, setDisplayName] = useState('');
  const [sex, setSex] = useState('prefer_not_to_say');
  const [ageYears, setAgeYears] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [knownConditions, setKnownConditions] = useState('');
  const [medications, setMedications] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverContact, setCaregiverContact] = useState('');

  // Newborn fields
  const [ageHours, setAgeHours] = useState('');
  const [gestationalAge, setGestationalAge] = useState('');
  const [birthWeight, setBirthWeight] = useState('');
  const [currentWeight, setCurrentWeight] = useState('');
  const [feedingType, setFeedingType] = useState('breastfeeding');
  const [prevBili, setPrevBili] = useState('');
  const [phototherapy, setPhototherapy] = useState(false);
  const [newbornRisks, setNewbornRisks] = useState<string[]>([]);
  const [skinToneGroup, setSkinToneGroup] = useState('not_specified');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = (newGroup: PatientGroup) => {
    setGroup(newGroup);
    setDisplayName('');
    setSex('prefer_not_to_say');
    setAgeYears('');
    setMedicalHistory('');
    setKnownConditions('');
    setMedications('');
    setSymptoms([]);
    setCaregiverName('');
    setCaregiverContact('');
    setAgeHours('');
    setGestationalAge('');
    setBirthWeight('');
    setCurrentWeight('');
    setFeedingType('breastfeeding');
    setPrevBili('');
    setPhototherapy(false);
    setNewbornRisks([]);
    setSkinToneGroup('not_specified');
    setError(null);
  };

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        display_name: displayName,
        patient_group: group,
        sex,
        current_symptoms: symptoms,
        skin_tone_group: skinToneGroup,
      };
      if (group === 'adult') {
        payload.age_years = ageYears ? Number(ageYears) : null;
        payload.medical_history = medicalHistory;
        payload.known_conditions = knownConditions ? knownConditions.split(',').map((s) => s.trim()).filter(Boolean) : [];
        payload.medications = medications;
      } else if (group === 'child') {
        payload.age_years = ageYears ? Number(ageYears) : null;
        payload.medical_history = medicalHistory;
        payload.caregiver_name = caregiverName;
        payload.caregiver_contact = caregiverContact;
      } else {
        payload.age_hours = ageHours ? Number(ageHours) : null;
        payload.gestational_age_weeks = gestationalAge ? Number(gestationalAge) : null;
        payload.birth_weight_grams = birthWeight ? Number(birthWeight) : null;
        payload.current_weight_grams = currentWeight ? Number(currentWeight) : null;
        payload.feeding_type = feedingType;
        payload.previous_bilirubin_mg_dl = prevBili ? Number(prevBili) : null;
        payload.phototherapy_history = phototherapy;
        payload.newborn_risk_factors = newbornRisks;
        payload.caregiver_name = caregiverName;
        payload.caregiver_contact = caregiverContact;
      }

      const res = await apiFetch<{ patient: PatientProfile }>('/api/patients', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await onRefresh();
      onSelectPatient(res.patient.id);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save patient profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete profile '${name}' and all its reports, observations, and assessments?`)) return;
    await apiFetch(`/api/patients/${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">Patient & Family Profiles</h2>
          <p className="text-sm text-[#52677C] mt-1">
            Dedicated, age-appropriate forms for <strong>Adults</strong>, <strong>Children</strong>, and <strong>Newborns</strong> — never one generic form.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {([
            { g: 'adult' as PatientGroup, label: 'Add Adult', icon: User },
            { g: 'child' as PatientGroup, label: 'Add Child', icon: Smile },
            { g: 'newborn' as PatientGroup, label: 'Add Newborn', icon: Baby },
          ]).map((btn) => (
            <button
              key={btn.g}
              type="button"
              onClick={() => {
                resetForm(btn.g);
                setModalOpen(true);
              }}
              className={btn.g === 'newborn' ? 'jauvi-btn-primary px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5' : 'jauvi-btn-secondary px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5'}
            >
              <Plus className="w-4 h-4" /> <btn.icon className="w-4 h-4" /> {btn.label}
            </button>
          ))}
        </div>
      </div>

      {patients.length === 0 ? (
        <EmptyState
          title="No profiles yet"
          description="Create an Adult, Child, or Newborn profile to unlock camera screening, medical report uploads, and age-specific AI assessment."
          action={
            <button
              type="button"
              onClick={() => {
                resetForm('adult');
                setModalOpen(true);
              }}
              className="jauvi-btn-primary px-5 py-2.5 text-sm"
            >
              Create First Profile
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {patients.map((p) => (
            <div key={p.id} className="jauvi-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E6F4F5] text-[#087F8C] flex items-center justify-center shrink-0">
                      {p.patient_group === 'newborn' ? <Baby className="w-5 h-5" /> : p.patient_group === 'child' ? <Smile className="w-5 h-5" /> : <User className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-bold text-[#142B45] text-sm">{p.display_name}</h3>
                      <div className="text-xs text-[#52677C] capitalize">{p.patient_group} workflow</div>
                    </div>
                  </div>
                  <StatusBadge label={p.is_demo ? 'DEMO' : `${Math.round(p.completeness * 100)}% complete`} tone={p.is_demo ? 'gold' : 'teal'} />
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#334E68]">
                  {p.patient_group === 'newborn' ? (
                    <>
                      <div>Age: <strong>{p.age_hours !== null ? `${p.age_hours} hours` : 'Not set'}</strong> · GA: <strong>{p.gestational_age_weeks ?? '—'} wks</strong></div>
                      <div>Birth Weight: <strong>{p.birth_weight_grams ?? '—'} g</strong> · Feeding: <strong className="capitalize">{p.feeding_type || '—'}</strong></div>
                      <div>Prior Bilirubin: <strong>{p.previous_bilirubin_mg_dl !== null ? `${p.previous_bilirubin_mg_dl} mg/dL` : 'None'}</strong> · Phototherapy: <strong>{p.phototherapy_history ? 'Yes' : 'No'}</strong></div>
                    </>
                  ) : (
                    <>
                      <div>Age: <strong>{p.age_years !== null ? `${p.age_years} years` : 'Not set'}</strong></div>
                      <div>Symptoms: <strong>{p.current_symptoms.length > 0 ? p.current_symptoms.join(', ') : 'None logged'}</strong></div>
                      {p.known_conditions.length > 0 && <div>Conditions: <strong>{p.known_conditions.join(', ')}</strong></div>}
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#EDF2F6] gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPatient(p.id);
                    onNavigate('assessment');
                  }}
                  className="text-xs font-semibold text-[#087F8C] hover:underline flex items-center gap-1"
                >
                  Run Assessment <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id, p.display_name)}
                  aria-label={`Delete ${p.display_name}`}
                  className="p-1.5 rounded-lg text-[#627D98] hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Age-Specific Profile Creation Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`New ${group.charAt(0).toUpperCase() + group.slice(1)} Profile`}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">{error}</div>}

          {group === 'newborn' && (
            <div className="p-3 rounded-xl bg-[#FDF5DF] border border-[#E9B949] text-xs text-[#5C4A00]">
              <strong>Newborn Safety Reminder:</strong> Always record exact age in hours and gestational age. Camera checks never rule out newborn jaundice or replace serum TSB/TcB measurement.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Display Name *</label>
              <input className="jauvi-input" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={group === 'newborn' ? 'e.g. Baby Arjun' : 'e.g. Ananya R.'} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Sex (optional)</label>
              <select className="jauvi-input" value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {group === 'newborn' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Age in Hours *</label>
                  <input type="number" step="0.5" min="0" max="1000" className="jauvi-input" value={ageHours} onChange={(e) => setAgeHours(e.target.value)} placeholder="e.g. 48" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Gestational Age (weeks) *</label>
                  <input type="number" step="0.5" min="22" max="44" className="jauvi-input" value={gestationalAge} onChange={(e) => setGestationalAge(e.target.value)} placeholder="e.g. 38.5" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Birth Weight (grams)</label>
                  <input type="number" min="300" max="7000" className="jauvi-input" value={birthWeight} onChange={(e) => setBirthWeight(e.target.value)} placeholder="e.g. 3050" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Current Weight (grams)</label>
                  <input type="number" min="300" max="15000" className="jauvi-input" value={currentWeight} onChange={(e) => setCurrentWeight(e.target.value)} placeholder="e.g. 2980" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Feeding Status</label>
                  <select className="jauvi-input" value={feedingType} onChange={(e) => setFeedingType(e.target.value)}>
                    <option value="breastfeeding">Breastfeeding well</option>
                    <option value="formula">Formula feeding</option>
                    <option value="mixed">Mixed feeding</option>
                    <option value="poor_feeding">Poor feeding / sleepy (urgent sign)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Previous Bilirubin (mg/dL)</label>
                  <input type="number" step="0.1" min="0" max="60" className="jauvi-input" value={prevBili} onChange={(e) => setPrevBili(e.target.value)} placeholder="Optional" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-[#142B45]">
                <input type="checkbox" checked={phototherapy} onChange={(e) => setPhototherapy(e.target.checked)} className="accent-[#087F8C]" />
                Previous phototherapy history
              </label>
              <div>
                <div className="text-xs font-semibold text-[#142B45] mb-2">Newborn Risk Factors (check if applicable)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {NEWBORN_RISK_OPTIONS.map((rf) => (
                    <label key={rf} className="flex items-start gap-2 text-xs text-[#334E68] cursor-pointer">
                      <input type="checkbox" checked={newbornRisks.includes(rf)} onChange={() => toggleItem(newbornRisks, rf, setNewbornRisks)} className="mt-0.5 accent-[#087F8C]" />
                      <span>{rf}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Age (years)</label>
                  <input type="number" step="1" min="0" max={group === 'child' ? 17 : 120} className="jauvi-input" value={ageYears} onChange={(e) => setAgeYears(e.target.value)} placeholder={group === 'child' ? 'e.g. 7' : 'e.g. 34'} />
                </div>
                {group === 'adult' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#142B45] mb-1">Known Conditions (comma-separated)</label>
                    <input className="jauvi-input" value={knownConditions} onChange={(e) => setKnownConditions(e.target.value)} placeholder="e.g. Gallstones, Hepatitis B" />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[#142B45] mb-1">Caregiver Name</label>
                    <input className="jauvi-input" value={caregiverName} onChange={(e) => setCaregiverName(e.target.value)} placeholder="Parent / guardian name" />
                  </div>
                )}
              </div>

              {group === 'adult' && (
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1">Medications / Supplements (voluntary)</label>
                  <input className="jauvi-input" value={medications} onChange={(e) => setMedications(e.target.value)} placeholder="Optional" />
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-[#142B45] mb-2">Current Symptoms</div>
                <div className="flex flex-wrap gap-1.5">
                  {ADULT_SYMPTOMS.map((s) => {
                    const selected = symptoms.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleItem(symptoms, s, setSymptoms)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                          selected
                            ? 'bg-[#087F8C] text-white border-[#087F8C]'
                            : 'bg-white text-[#334E68] border-[#DDE6EC] hover:border-[#087F8C]'
                        }`}
                      >
                        {selected && <CheckCircle2 className="inline w-3 h-3 mr-1" />}
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#142B45] mb-1">Relevant Medical History</label>
                <textarea rows={2} className="jauvi-input" value={medicalHistory} onChange={(e) => setMedicalHistory(e.target.value)} placeholder="Optional background notes" />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">
              Optional Voluntary Fairness Audit Group (never used to diagnose)
            </label>
            <select className="jauvi-input" value={skinToneGroup} onChange={(e) => setSkinToneGroup(e.target.value)}>
              <option value="not_specified">Prefer not to specify</option>
              <option value="fitzpatrick_I_II">Fitzpatrick I–II (lighter tone)</option>
              <option value="fitzpatrick_III_IV">Fitzpatrick III–IV (medium/olive/brown tone)</option>
              <option value="fitzpatrick_V_VI">Fitzpatrick V–VI (deeper brown/dark tone)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EDF2F6]">
            <button type="button" onClick={() => setModalOpen(false)} className="jauvi-btn-secondary px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="jauvi-btn-primary px-5 py-2 text-sm">
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
