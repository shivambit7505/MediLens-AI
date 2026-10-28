import React, { useState } from 'react';
import {
  Stethoscope,
  Upload,
  CheckCircle,
  HelpCircle,
  Pill,
  MapPin,
  Phone,
  ExternalLink,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  FileText,
  RefreshCw,
  Plus,
  Trash2,
  Copy,
  Check
} from 'lucide-react';
import {
  secondOpinionApi,
  SecondOpinionResponse,
  SecondOpinionBiomarkerInput,
  SecondOpinionMedicationInput
} from '../api/secondOpinionApi';

export const SecondOpinionPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upload' | 'manual'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadDiagnosis, setUploadDiagnosis] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [result, setResult] = useState<SecondOpinionResponse | null>(null);
  const [copiedQuestionIndex, setCopiedQuestionIndex] = useState<number | null>(null);

  // Manual Form State
  const [manualDiagnosis, setManualDiagnosis] = useState('');
  const [patientSymptoms, setPatientSymptoms] = useState('');
  const [biomarkers, setBiomarkers] = useState<SecondOpinionBiomarkerInput[]>([
    { test_name: 'HbA1c', observed_value: '5.2', unit: '%', reference_interval: '4.0 - 5.6', status: 'NORMAL' },
    { test_name: 'Fasting Blood Glucose', observed_value: '88', unit: 'mg/dL', reference_interval: '70 - 99', status: 'NORMAL' }
  ]);
  const [medications, setMedications] = useState<SecondOpinionMedicationInput[]>([
    { drug_name: 'Metformin', dosage: '1000 mg', frequency: 'Twice daily', instructions: 'After meals' },
    { drug_name: 'Glimepiride', dosage: '2 mg', frequency: 'Once daily', instructions: 'Before breakfast' }
  ]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        setFilePreview(URL.createObjectURL(file));
      } else {
        setFilePreview(null);
      }
    }
  };

  const loadPreset = (type: 'dengue_typhoid' | 'diabetes_normal') => {
    if (type === 'dengue_typhoid') {
      setActiveTab('manual');
      setManualDiagnosis('Typhoid / Enteric Fever');
      setPatientSymptoms('Tez bukhar (103°F), sharir me tez dard, thand lagna 3 din se');
      setBiomarkers([
        { test_name: 'Widal Test (S. Typhi O)', observed_value: 'Negative (< 1:20)', unit: 'titer', reference_interval: '< 1:80', status: 'NORMAL' },
        { test_name: 'Platelet Count', observed_value: '45000', unit: '/cumm', reference_interval: '150000 - 450000', status: 'CRITICAL' },
        { test_name: 'Dengue NS1 Antigen', observed_value: 'POSITIVE', unit: '', reference_interval: 'Negative', status: 'HIGH' }
      ]);
      setMedications([
        { drug_name: 'Cefixime', dosage: '200 mg', frequency: 'Twice daily', instructions: 'Antibiotic' },
        { drug_name: 'Ibuprofen', dosage: '400 mg', frequency: 'Thrice daily', instructions: 'Pain / Fever' }
      ]);
    } else {
      setActiveTab('manual');
      setManualDiagnosis('Type 2 Diabetes Mellitus');
      setPatientSymptoms('Halki thakan aur susti mehsus hona');
      setBiomarkers([
        { test_name: 'HbA1c', observed_value: '5.2', unit: '%', reference_interval: '4.0 - 5.6', status: 'NORMAL' },
        { test_name: 'Fasting Blood Glucose', observed_value: '88', unit: 'mg/dL', reference_interval: '70 - 99', status: 'NORMAL' }
      ]);
      setMedications([
        { drug_name: 'Metformin', dosage: '1000 mg', frequency: 'Twice daily', instructions: 'After meals' },
        { drug_name: 'Glimepiride', dosage: '2 mg', frequency: 'Once daily', instructions: 'Before breakfast' }
      ]);
    }
    setResult(null);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Kripya doctor ka parcha ya lab report ki photo/PDF select karein.');
      return;
    }

    setLoading(true);
    setLoadingStep('Gemini Vision se parcha padha ja raha hai...');
    try {
      setTimeout(() => setLoadingStep('Medical guidelines ke mutabiq cross-check ho raha hai...'), 1800);
      const res = await secondOpinionApi.analyzeImage(selectedFile, uploadDiagnosis);
      setResult(res);
    } catch (err: any) {
      console.error(err);
      alert('Report analysis me samasya aayi. Kripya manual form try karein.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualDiagnosis.trim()) {
      alert('Doctor ne jo bimari batayi hai, uska naam likhein.');
      return;
    }

    setLoading(true);
    setLoadingStep('Diagnostic concordance engine jaanch kar raha hai...');
    try {
      const res = await secondOpinionApi.evaluateConcordance({
        doctorDiagnosis: manualDiagnosis,
        labBiomarkers: biomarkers,
        prescribedMedications: medications,
        patientSymptoms: patientSymptoms ? patientSymptoms.split(',').map(s => s.trim()) : []
      });
      setResult(res);
    } catch (err: any) {
      console.error(err);
      alert('Analysis me error aaya: ' + (err.message || 'Server error'));
    } finally {
      setLoading(false);
    }
  };

  const addBiomarkerRow = () => {
    setBiomarkers([...biomarkers, { test_name: '', observed_value: '', unit: '', reference_interval: '', status: 'NORMAL' }]);
  };

  const removeBiomarkerRow = (idx: number) => {
    setBiomarkers(biomarkers.filter((_, i) => i !== idx));
  };

  const addMedicationRow = () => {
    setMedications([...medications, { drug_name: '', dosage: '', frequency: '', instructions: '' }]);
  };

  const removeMedicationRow = (idx: number) => {
    setMedications(medications.filter((_, i) => i !== idx));
  };

  const copyQuestion = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedQuestionIndex(idx);
    setTimeout(() => setCopiedQuestionIndex(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-teal-900 via-emerald-800 to-slate-900 text-white rounded-2xl p-8 mb-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-xs font-semibold px-3 py-1 rounded-full mb-3 border border-emerald-400/30">
            <Sparkles className="w-3.5 h-3.5" />
            AI 2nd Doctor Consultant & Treatment Verifier
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3">
            Doctor ki Bimari aur Dawaaiyon ki Independent Jaanch
          </h1>
          <p className="text-emerald-100 text-base md:text-lg max-w-3xl leading-relaxed">
            Doctor ne jo bimari batayi aur dawaaiyan likhi hain, kya aapki <b>asli lab reports</b> sach me uski pushti karti hain? 
            Yeh tool galat ilaaj, faltu kharche aur khatarnak side-effects se bachata hai.
          </p>

          {/* Quick Presets */}
          <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-emerald-700/50">
            <span className="text-xs font-medium text-emerald-200">1-Click Live Test Cases:</span>
            <button
              onClick={() => loadPreset('dengue_typhoid')}
              className="text-xs bg-emerald-700/40 hover:bg-emerald-600/60 border border-emerald-400/40 text-white px-3 py-1.5 rounded-lg transition"
            >
              🚨 Case 1: Typhoid Claim vs Dengue Reality
            </button>
            <button
              onClick={() => loadPreset('diabetes_normal')}
              className="text-xs bg-emerald-700/40 hover:bg-emerald-600/60 border border-emerald-400/40 text-white px-3 py-1.5 rounded-lg transition"
            >
              ⚠️ Case 2: Normal Sugar par Diabetes Ki Dawaai
            </button>
          </div>
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
        {/* Tab Headers */}
        <div className="flex border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex items-center gap-2 py-3 px-6 font-semibold text-sm border-b-2 transition ${
              activeTab === 'upload'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Upload className="w-4 h-4" />
            1. Parcha / Report Photo Upload (Gemini Vision)
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`flex items-center gap-2 py-3 px-6 font-semibold text-sm border-b-2 transition ${
              activeTab === 'manual'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileText className="w-4 h-4" />
            2. Direct Bimari & Lab Values Form
          </button>
        </div>

        {/* Tab 1: Upload */}
        {activeTab === 'upload' && (
          <form onSubmit={handleUploadSubmit} className="space-y-6">
            <div className="border-2 border-dashed border-emerald-300 rounded-xl p-8 text-center bg-emerald-50/20 hover:bg-emerald-50/40 transition">
              <input
                type="file"
                id="prescription-file"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="prescription-file" className="cursor-pointer flex flex-col items-center">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mb-3 shadow-inner">
                  <Upload className="w-7 h-7" />
                </div>
                <span className="font-bold text-slate-800 text-base">
                  {selectedFile ? selectedFile.name : "Doctor ke haath se likhe parche ya lab report ki photo chunein"}
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Mobile camera photo (PNG, JPG) ya digital PDF upload karein
                </span>
              </label>

              {filePreview && (
                <div className="mt-4 inline-block relative border border-slate-300 rounded-lg overflow-hidden shadow-sm max-h-48">
                  <img src={filePreview} alt="Prescription preview" className="h-44 object-contain" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Doctor ne kya bimari batayi? (Optional - khali chhodenge to parcha se auto-detect hoga)
              </label>
              <input
                type="text"
                value={uploadDiagnosis}
                onChange={(e) => setUploadDiagnosis(e.target.value)}
                placeholder="Jaise: Typhoid, Sugar, Kidney infection, Jaundice..."
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold py-3.5 px-6 rounded-xl shadow-md transition flex items-center justify-center gap-2 text-base"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  {loadingStep}
                </>
              ) : (
                <>
                  <Stethoscope className="w-5 h-5" />
                  Abhi 2nd Doctor Opinion Jaanch Karein
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 2: Manual Form */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Doctor ne kya bimari batayi? <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={manualDiagnosis}
                  onChange={(e) => setManualDiagnosis(e.target.value)}
                  placeholder="Jaise: Type 2 Diabetes, Typhoid, Anemia..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aapko kya lakshan (symptoms) hain?
                </label>
                <input
                  type="text"
                  value={patientSymptoms}
                  onChange={(e) => setPatientSymptoms(e.target.value)}
                  placeholder="Jaise: Bukhar, pet dard, thakan..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                />
              </div>
            </div>

            {/* Biomarkers Table */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Lab Test Reports (Biomarkers)
                </span>
                <button
                  type="button"
                  onClick={addBiomarkerRow}
                  className="text-xs text-emerald-700 font-semibold flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Naya Test Jodein
                </button>
              </div>
              <div className="space-y-2">
                {biomarkers.map((b, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Test Name (e.g. HbA1c)"
                      value={b.test_name}
                      onChange={(e) => {
                        const copy = [...biomarkers];
                        copy[idx].test_name = e.target.value;
                        setBiomarkers(copy);
                      }}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. 5.2)"
                      value={b.observed_value}
                      onChange={(e) => {
                        const copy = [...biomarkers];
                        copy[idx].observed_value = e.target.value;
                        setBiomarkers(copy);
                      }}
                      className="w-24 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Unit (e.g. %)"
                      value={b.unit || ''}
                      onChange={(e) => {
                        const copy = [...biomarkers];
                        copy[idx].unit = e.target.value;
                        setBiomarkers(copy);
                      }}
                      className="w-20 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <select
                      value={b.status || 'NORMAL'}
                      onChange={(e) => {
                        const copy = [...biomarkers];
                        copy[idx].status = e.target.value;
                        setBiomarkers(copy);
                      }}
                      className="w-28 px-2 py-2 text-xs border border-slate-300 rounded-lg"
                    >
                      <option value="NORMAL">NORMAL</option>
                      <option value="HIGH">HIGH</option>
                      <option value="LOW">LOW</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                    {biomarkers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBiomarkerRow(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Prescribed Medications */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Doctor dwara likhi gayi Dawaaiyan (Prescribed Medicines)
                </span>
                <button
                  type="button"
                  onClick={addMedicationRow}
                  className="text-xs text-emerald-700 font-semibold flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Dawaai Jodein
                </button>
              </div>
              <div className="space-y-2">
                {medications.map((m, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Medicine Name (e.g. Metformin)"
                      value={m.drug_name}
                      onChange={(e) => {
                        const copy = [...medications];
                        copy[idx].drug_name = e.target.value;
                        setMedications(copy);
                      }}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Dose (e.g. 500 mg)"
                      value={m.dosage || ''}
                      onChange={(e) => {
                        const copy = [...medications];
                        copy[idx].dosage = e.target.value;
                        setMedications(copy);
                      }}
                      className="w-24 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Frequency (OD, BD)"
                      value={m.frequency || ''}
                      onChange={(e) => {
                        const copy = [...medications];
                        copy[idx].frequency = e.target.value;
                        setMedications(copy);
                      }}
                      className="w-28 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    {medications.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMedicationRow(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold py-3.5 px-6 rounded-xl shadow-md transition flex items-center justify-center gap-2 text-base"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  {loadingStep}
                </>
              ) : (
                <>
                  <Stethoscope className="w-5 h-5" />
                  Concordance & Dawaaiyon Ki Jaanch Karein
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* RESULTS PRESENTATION */}
      {result && (
        <div className="space-y-8 animate-fadeIn">
          {/* Main Verdict Card */}
          <div
            className={`rounded-2xl p-6 md:p-8 text-white shadow-xl border ${
              result.status === 'MATCH'
                ? 'bg-gradient-to-r from-emerald-800 to-teal-900 border-emerald-600'
                : result.status === 'PARTIAL_MATCH'
                ? 'bg-gradient-to-r from-amber-700 to-orange-900 border-amber-600'
                : 'bg-gradient-to-r from-rose-900 via-red-950 to-slate-900 border-rose-600'
            }`}
          >
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                {result.status === 'MATCH' ? (
                  <CheckCircle className="w-10 h-10 text-emerald-300 flex-shrink-0" />
                ) : result.status === 'PARTIAL_MATCH' ? (
                  <HelpCircle className="w-10 h-10 text-amber-300 flex-shrink-0" />
                ) : (
                  <ShieldAlert className="w-10 h-10 text-rose-300 flex-shrink-0" />
                )}
                <div>
                  <div className="inline-block px-2.5 py-0.5 rounded text-xs font-bold tracking-wider uppercase mb-1 bg-white/20">
                    {result.status === 'MATCH'
                      ? 'CONCORDANT (Reports Match)'
                      : result.status === 'PARTIAL_MATCH'
                      ? 'PARTIAL CONCORDANCE (Questions Advised)'
                      : 'DISCREPANCY ALERT (Second Opinion Recommended)'}
                  </div>
                  <h2 className="text-xl md:text-2xl font-black">
                    {result.verdictHeadlineHi || result.verdictHeadline}
                  </h2>
                </div>
              </div>

              <div className="bg-black/30 backdrop-blur-md px-5 py-3 rounded-xl border border-white/20 text-center flex-shrink-0">
                <div className="text-xs uppercase tracking-wider text-slate-300 font-semibold">Match Score</div>
                <div className="text-3xl font-black">{result.concordanceScore}%</div>
              </div>
            </div>

            <p className="text-sm md:text-base text-slate-100 leading-relaxed mt-2 p-4 bg-black/20 rounded-xl border border-white/10">
              {result.explanationHinglish}
            </p>
          </div>

          {/* Section 1: Diagnosis vs Biological Reality */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-emerald-600" />
              1. Bimari vs Lab Report Ka Sach (Diagnostic Analysis)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-500 uppercase">Doctor A dwara batayi bimari:</span>
                <p className="text-base font-bold text-slate-900 mt-1">
                  {result.diagnosisAnalysis?.stated_diagnosis || 'Stated Diagnosis'}
                </p>
                <div className="mt-2">
                  <span
                    className={`inline-block text-xs font-bold px-2 py-0.5 rounded ${
                      result.diagnosisAnalysis?.is_supported
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {result.diagnosisAnalysis?.is_supported
                      ? '✓ Lab Reports Me Pushti Hui'
                      : '✗ Lab Reports Me Iska Koi Saboot Nahi Mila'}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-500 uppercase">Dusri Sambhavit Bimariyan (Differential):</span>
                <ul className="mt-1 space-y-1">
                  {result.diagnosisAnalysis?.differential_diagnoses_to_consider &&
                  result.diagnosisAnalysis.differential_diagnoses_to_consider.length > 0 ? (
                    result.diagnosisAnalysis.differential_diagnoses_to_consider.map((diff, i) => (
                      <li key={i} className="text-xs font-medium text-slate-800 flex items-center gap-1.5">
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-600" /> {diff}
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-slate-500">Normal healthy parameters or specific specialist needed.</li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Section 2: Medication Appropriateness */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Pill className="w-5 h-5 text-emerald-600" />
              2. Dawaaiyon Ki Suraksha Ki Jaanch (Medication Audit)
            </h3>

            {result.medicationEvaluations && result.medicationEvaluations.length > 0 ? (
              <div className="space-y-3">
                {result.medicationEvaluations.map((med, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border ${
                      med.suitability === 'CONTRAINDICATED'
                        ? 'bg-rose-50 border-rose-300'
                        : med.suitability === 'POTENTIALLY_UNNECESSARY'
                        ? 'bg-orange-50 border-orange-300'
                        : med.suitability === 'CAUTION_BORDERLINE'
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-emerald-50 border-emerald-300'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                      <span className="font-extrabold text-slate-900 text-sm">{med.drug_name}</span>
                      <span
                        className={`text-xs font-black uppercase px-2.5 py-0.5 rounded w-fit ${
                          med.suitability === 'CONTRAINDICATED'
                            ? 'bg-rose-600 text-white'
                            : med.suitability === 'POTENTIALLY_UNNECESSARY'
                            ? 'bg-orange-600 text-white'
                            : med.suitability === 'CAUTION_BORDERLINE'
                            ? 'bg-amber-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {med.suitability === 'CONTRAINDICATED'
                          ? 'KHATARNAK (CONTRAINDICATED)'
                          : med.suitability === 'POTENTIALLY_UNNECESSARY'
                          ? 'FALTU (UNNECESSARY)'
                          : med.suitability === 'CAUTION_BORDERLINE'
                          ? 'SAVDHANI (CAUTION)'
                          : 'SURAKSHIT (SAFE)'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 mb-1">
                      👉 <b>Patient ke liye salaah:</b> {med.patient_guidance_hinglish}
                    </p>
                    <p className="text-xs text-slate-600">
                      <b>Medical Rationale:</b> {med.clinical_rationale}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Koi dawaai add nahi ki gayi thi.</p>
            )}
          </div>

          {/* Section 3: Recommended Agra Specialists */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  3. Is Bimari Ke Best Specialists & Hospitals (Agra)
                </h3>
                <p className="text-xs text-slate-500">
                  Recommended Specialty: <b className="text-emerald-700">{result.recommendedSpecialty}</b>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.recommendedSpecialists && result.recommendedSpecialists.length > 0 ? (
                result.recommendedSpecialists.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition bg-slate-50 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-slate-900 text-sm">{doc.name}</span>
                        <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                          ★ {doc.rating}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium mb-1">
                        {doc.title} • {doc.specialty}
                      </p>
                      <p className="text-xs text-slate-500 mb-2">
                        🏥 <b>{doc.clinicName}</b> — {doc.address}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                      <a
                        href={`tel:${doc.phone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600" /> {doc.phone}
                      </a>
                      {doc.googleMapsUrl && (
                        <a
                          href={doc.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                        >
                          Google Maps Nav <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Direct directory search available in Care Navigator.</p>
              )}
            </div>
          </div>

          {/* Section 4: Questions to Ask Doctor */}
          <div className="bg-emerald-50/50 rounded-2xl border border-emerald-200 p-6">
            <h3 className="text-base font-bold text-emerald-950 mb-3 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-emerald-700" />
              4. Doctor Se Poochne Layak Sawal (Questions for Doctor)
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Aap jab doosre doctor ya apne maujooda doctor ke paas jayein, toh yeh sawal zaroor puchein:
            </p>

            <div className="space-y-2">
              {result.questionsForDoctor &&
                result.questionsForDoctor.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white rounded-xl border border-emerald-200 flex items-center justify-between gap-3 text-xs text-slate-800"
                  >
                    <span>
                      <b>Q{idx + 1}:</b> {q}
                    </span>
                    <button
                      onClick={() => copyQuestion(q, idx)}
                      className="text-slate-400 hover:text-emerald-700 p-1 flex-shrink-0"
                      title="Copy Question"
                    >
                      {copiedQuestionIndex === idx ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Legal Disclaimer */}
          <div className="p-4 bg-slate-100 rounded-xl text-slate-500 text-[11px] leading-relaxed border border-slate-200">
            {result.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
};
