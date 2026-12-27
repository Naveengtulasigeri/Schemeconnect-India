/**
 * SchemeConnect India - Eligibility Assessment Context
 * Manages multi-step questionnaire data, active assessment results, and guest assessment states.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, EligibilityAssessmentSummary, SchemeMatchResult } from '../types/index.ts';
import { runEligibilityAssessment } from '../utils/eligibilityEngine.ts';
import { useSchemes } from './SchemeContext.tsx';

interface EligibilityContextType {
  formData: Partial<UserProfile>;
  currentStep: number;
  totalSteps: number;
  assessmentResult: EligibilityAssessmentSummary | null;
  updateFormField: <K extends keyof UserProfile>(field: K, value: UserProfile[K]) => void;
  updateFormFields: (fields: Partial<UserProfile>) => void;
  goToStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  resetForm: () => void;
  runAssessment: (customProfile?: Partial<UserProfile>) => EligibilityAssessmentSummary;
  clearAssessment: () => void;
  getResultsByFilter: (filter: 'all' | 'likely' | 'potential' | 'not_eligible') => SchemeMatchResult[];
}

const EligibilityContext = createContext<EligibilityContextType | undefined>(undefined);

const ELIGIBILITY_STORAGE_KEYS = [
  'schemeconnect_assessment',
  'schemeconnect_eligibility_form',
  'schemeconnect_eligibility_draft',
  'eligibility_form_data',
];

const clearEligibilityClientStorage = () => {
  try {
    ELIGIBILITY_STORAGE_KEYS.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
  } catch {
    // Ignore storage access errors
  }
};

export const createEmptyEligibilityFormData = (): Partial<UserProfile> => ({
  fullName: '',
  age: undefined,
  gender: undefined,
  maritalStatus: undefined,
  state: '',
  district: '',
  residenceArea: undefined,
  category: undefined,
  annualFamilyIncome: undefined,
  bplCardHolder: false,
  isMinority: false,
  isPersonWithDisability: false,
  disabilityPercentage: undefined,
  educationLevel: undefined,
  currentCourse: '',
  institutionType: undefined,
  previousExamPercentage: undefined,
  yearOfStudy: '',
  occupation: undefined,
  isFarmer: false,
  landholdingAcres: undefined,
  hasKisanCreditCard: undefined,
  hasBankAccount: false,
  consentGiven: false,
});

export const EligibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { schemes } = useSchemes();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 6;

  const [formData, setFormData] = useState<Partial<UserProfile>>(() => createEmptyEligibilityFormData());

  const [assessmentResult, setAssessmentResult] = useState<EligibilityAssessmentSummary | null>(null);

  // Purge any previously persisted eligibility form or assessment values from client storage
  useEffect(() => {
    clearEligibilityClientStorage();
  }, []);

  const updateFormField = useCallback(<K extends keyof UserProfile>(field: K, value: UserProfile[K]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const updateFormFields = useCallback((fields: Partial<UserProfile>) => {
    setFormData((prev) => ({
      ...prev,
      ...fields,
    }));
  }, []);

  const goToStep = useCallback((step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setCurrentStep(step);
    }
  }, [totalSteps]);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => (prev < totalSteps ? prev + 1 : prev));
  }, [totalSteps]);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => (prev > 1 ? prev - 1 : prev));
  }, []);

  const resetForm = useCallback(() => {
    clearEligibilityClientStorage();
    setFormData(createEmptyEligibilityFormData());
    setCurrentStep(1);
  }, []);

  const runAssessment = useCallback((customProfile?: Partial<UserProfile>): EligibilityAssessmentSummary => {
    const profileToEvaluate = { ...(customProfile || formData) };
    const summary = runEligibilityAssessment(schemes, profileToEvaluate);
    setAssessmentResult(summary);
    return summary;
  }, [formData, schemes]);

  const clearAssessment = useCallback(() => {
    setAssessmentResult(null);
    clearEligibilityClientStorage();
  }, []);

  const getResultsByFilter = (filter: 'all' | 'likely' | 'potential' | 'not_eligible'): SchemeMatchResult[] => {
    if (!assessmentResult) return [];
    switch (filter) {
      case 'likely':
        return assessmentResult.results.filter((r) => r.matchStatus === 'likely_eligible');
      case 'potential':
        return assessmentResult.results.filter((r) => r.matchStatus === 'potentially_eligible');
      case 'not_eligible':
        return assessmentResult.results.filter((r) => r.matchStatus === 'not_eligible');
      default:
        return assessmentResult.results;
    }
  };

  return (
    <EligibilityContext.Provider
      value={{
        formData,
        currentStep,
        totalSteps,
        assessmentResult,
        updateFormField,
        updateFormFields,
        goToStep,
        nextStep,
        prevStep,
        resetForm,
        runAssessment,
        clearAssessment,
        getResultsByFilter,
      }}
    >
      {children}
    </EligibilityContext.Provider>
  );
};

export const useEligibility = () => {
  const context = useContext(EligibilityContext);
  if (!context) {
    throw new Error('useEligibility must be used within an EligibilityProvider');
  }
  return context;
};
