import { apiClient } from './client';
import { Provider } from '../types';

export interface SecondOpinionBiomarkerInput {
  test_name: string;
  observed_value: string;
  unit?: string;
  reference_interval?: string;
  status?: string;
}

export interface SecondOpinionMedicationInput {
  drug_name: string;
  dosage?: string;
  frequency?: string;
  instructions?: string;
}

export interface SecondOpinionRequest {
  doctorDiagnosis: string;
  labBiomarkers: SecondOpinionBiomarkerInput[];
  prescribedMedications: SecondOpinionMedicationInput[];
  patientSymptoms?: string[];
  patientAge?: string;
  patientGender?: string;
  userLatitude?: number;
  userLongitude?: number;
}

export interface MedicationEvaluation {
  drug_name: string;
  suitability: 'SAFE_APPROPRIATE' | 'CAUTION_BORDERLINE' | 'CONTRAINDICATED' | 'POTENTIALLY_UNNECESSARY';
  clinical_rationale: string;
  patient_guidance_hinglish: string;
}

export interface DiagnosisAnalysis {
  stated_diagnosis: string;
  is_supported: boolean;
  supporting_evidence?: string[];
  contradictory_evidence?: string[];
  differential_diagnoses_to_consider?: string[];
}

export interface SecondOpinionResponse {
  concordanceScore: number;
  status: 'MATCH' | 'PARTIAL_MATCH' | 'DISCREPANCY';
  verdictHeadline: string;
  verdictHeadlineHi: string;
  explanationHinglish: string;
  explanationEnglish: string;
  diagnosisAnalysis: DiagnosisAnalysis;
  medicationEvaluations: MedicationEvaluation[];
  recommendedSpecialty: string;
  urgencyLevel: 'ROUTINE' | 'URGENT' | 'EMERGENCY';
  questionsForDoctor: string[];
  recommendedSpecialists: Provider[];
  visionExtractedData?: Record<string, any>;
  disclaimer: string;
}

export const secondOpinionApi = {
  analyzeImage: async (
    file: File,
    diagnosis?: string,
    latitude?: number,
    longitude?: number
  ): Promise<SecondOpinionResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    if (diagnosis) formData.append('diagnosis', diagnosis);
    if (latitude) formData.append('latitude', latitude.toString());
    if (longitude) formData.append('longitude', longitude.toString());

    const res = await apiClient.post<SecondOpinionResponse>(
      '/second-opinion/analyze-image',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return res.data;
  },

  evaluateConcordance: async (request: SecondOpinionRequest): Promise<SecondOpinionResponse> => {
    const res = await apiClient.post<SecondOpinionResponse>('/second-opinion/evaluate', request);
    return res.data;
  },
};
